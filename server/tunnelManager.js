const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

function findCloudflaredBin() {
  const candidates = [
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
    'C:\\Program Files\\cloudflared\\cloudflared.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Links', 'cloudflared.exe')
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return 'cloudflared';
}

class TunnelManager {
  constructor(io, port = 3001) {
    this.io = io;
    this.port = port;
    this.proc = null;
    this.status = 'stopped'; // stopped | starting | running | error
    this.publicUrl = null;
    this.error = null;
    this.startedAt = null;
    this.manualStop = false;
    this.reconnectTimer = null;
  }

  getState() {
    return {
      status: this.status,
      publicUrl: this.publicUrl,
      error: this.error,
      startedAt: this.startedAt
    };
  }

  broadcast() {
    this.io.emit('tunnel:status', this.getState());
  }

  start() {
    this.manualStop = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.proc && (this.status === 'running' || this.status === 'starting')) {
      return Promise.resolve(this.getState());
    }

    return new Promise((resolve) => {
      const bin = findCloudflaredBin();
      const namedToken = (process.env.CLOUDFLARE_TUNNEL_TOKEN || '').trim();
      const namedPublicUrl = (process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
      this.status = 'starting';
      this.publicUrl = null;
      this.error = null;
      this.broadcast();

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve(this.getState());
      };

      const scheduleReconnect = () => {
        if (this.manualStop || this.reconnectTimer) return;
        this.reconnectTimer = setTimeout(() => {
          this.reconnectTimer = null;
          if (!this.manualStop) {
            console.log('[Dfinity Tunnel] Mencoba menyambung ulang Cloudflare Tunnel...');
            this.start().catch(() => {});
          }
        }, 5000);
      };

      const timeout = setTimeout(() => {
        if (this.status === 'starting') {
          this.error = 'Timeout menunggu URL HTTPS publik dari Cloudflare Tunnel.';
          this.status = 'error';
          this.broadcast();
          done();
          scheduleReconnect();
        }
      }, 25000);

      try {
        const args = namedToken
          ? ['tunnel', '--no-autoupdate', 'run', '--token', namedToken]
          : ['tunnel', '--url', `http://127.0.0.1:${this.port}`, '--no-autoupdate'];

        const proc = spawn(bin, args, {
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'pipe']
        });
        this.proc = proc;

        if (namedToken && namedPublicUrl) {
          this.publicUrl = namedPublicUrl;
          this.status = 'running';
          this.error = null;
          this.startedAt = Date.now();
          clearTimeout(timeout);
          console.log(`[Dfinity Tunnel] Named Tunnel aktif: ${this.publicUrl}`);
          this.broadcast();
          done();
        }

        const handleOutput = (chunk) => {
          const text = chunk.toString('utf8');
          const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
          if (match && !this.publicUrl) {
            this.publicUrl = match[0];
            this.status = 'running';
            this.error = null;
            this.startedAt = Date.now();
            clearTimeout(timeout);
            console.log(`[Dfinity Tunnel] URL Publik HTTPS aktif: ${this.publicUrl}`);
            this.broadcast();
            done();
          }
        };

        proc.stdout.on('data', handleOutput);
        proc.stderr.on('data', handleOutput);

        proc.on('error', (err) => {
          clearTimeout(timeout);
          this.proc = null;
          this.status = 'error';
          this.publicUrl = null;
          this.error =
            err.code === 'ENOENT'
              ? 'cloudflared belum terpasang di sistem.'
              : err.message;
          this.broadcast();
          done();
        });

        proc.on('exit', () => {
          clearTimeout(timeout);
          const wasRunning = this.status === 'running' || this.status === 'starting';
          this.proc = null;
          this.publicUrl = null;
          if (wasRunning) {
            this.status = 'stopped';
            this.broadcast();
          }
          done();
          if (!this.manualStop) {
            scheduleReconnect();
          }
        });
      } catch (err) {
        clearTimeout(timeout);
        this.status = 'error';
        this.error = err.message;
        this.broadcast();
        done();
      }
    });
  }

  stop() {
    this.manualStop = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.proc) {
      try {
        this.proc.kill();
      } catch (_) {
        // ignore
      }
      this.proc = null;
    }
    this.status = 'stopped';
    this.publicUrl = null;
    this.error = null;
    this.startedAt = null;
    this.broadcast();
    return this.getState();
  }
}

module.exports = TunnelManager;
