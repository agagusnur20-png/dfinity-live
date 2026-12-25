const path = require('path');
const fs = require('fs');
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const store = require('./store');
const { TIKTOK_GIFTS, getGiftMeta } = require('./gifts');
const { searchTrack } = require('./musicService');
const TikTokManager = require('./tiktokManager');
const TunnelManager = require('./tunnelManager');

const PORT = Number(process.env.PORT) || 3001;

const app = express();
app.use(cors());
app.use(express.json({ limit: '8mb' }));
// Serve uploaded custom overlay wallpapers & Gacha/Quiz images
const BASE_DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');
const WALLPAPER_DIR = path.join(BASE_DATA_DIR, 'wallpapers');
if (!fs.existsSync(WALLPAPER_DIR)) {
  fs.mkdirSync(WALLPAPER_DIR, { recursive: true });
}
app.use('/uploads', express.static(WALLPAPER_DIR));
// Allow embedding inside TikTok LIVE Studio & OBS browser sources without framing restrictions
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.removeHeader('X-Frame-Options');
  next();
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const tiktokManager = new TikTokManager(io, store);
const tunnelManager = new TunnelManager(io, PORT);

// REST API
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'Dfinity Server',
    tunnel: tunnelManager.getState(),
    timestamp: Date.now()
  });
});

// Public HTTPS Tunnel API (for TikTok LIVE Studio Link Source)
app.get('/api/tunnel', (_req, res) => {
  res.json(tunnelManager.getState());
});

app.post('/api/tunnel/start', async (_req, res) => {
  const state = await tunnelManager.start();
  res.json(state);
});

app.post('/api/tunnel/stop', (_req, res) => {
  const state = tunnelManager.stop();
  res.json(state);
});

app.get('/api/gifts', (_req, res) => {
  res.json({ gifts: TIKTOK_GIFTS });
});

app.get('/api/rooms/:roomKey', (req, res) => {
  const { roomKey } = req.params;
  res.json(tiktokManager.serializeRoom(roomKey));
});

app.put('/api/rooms/:roomKey/overlays/:section', (req, res) => {
  const { roomKey, section } = req.params;
  const allowed = ['chat', 'goal', 'leaderboard', 'alert', 'tiktokStudio'];
  if (!allowed.includes(section)) {
    return res.status(400).json({ error: 'Section overlay tidak valid.' });
  }
  store.updateOverlayConfig(roomKey, section, req.body || {});
  const state = tiktokManager.serializeRoom(roomKey);
  io.to(state.roomKey).emit('room:state', state);
  return res.json(state);
});

app.post('/api/rooms/:roomKey/wallpaper/upload', (req, res) => {
  const { roomKey } = req.params;
  const { dataUrl } = req.body || {};
  const match = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ ok: false, error: 'Format gambar harus PNG, JPG, WEBP, atau GIF.' });
  }
  try {
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ ok: false, error: 'Ukuran gambar maksimal 5 MB.' });
    }
    const room = store.getRoom(roomKey);
    const filename = `${room.roomKey}-wp-${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(WALLPAPER_DIR, filename), buffer);
    const wallpaperUrl = `/uploads/${filename}`;
    store.updateOverlayConfig(room.roomKey, 'tiktokStudio', {
      wallpaperPreset: 'custom',
      wallpaperUrl
    });
    const state = tiktokManager.serializeRoom(room.roomKey);
    io.to(room.roomKey).emit('room:state', state);
    return res.json({ ok: true, wallpaperUrl, state });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/rooms/:roomKey/connect', async (req, res) => {
  const { roomKey } = req.params;
  const { username } = req.body || {};
  const room = store.getRoom(roomKey);
  try {
    const status = await tiktokManager.connect(room.roomKey, username);
    return res.json({ ok: true, connection: status, state: tiktokManager.serializeRoom(room.roomKey) });
  } catch (err) {
    return res.status(400).json({ ok: false, error: err.message, connection: tiktokManager.getStatus(room.roomKey) });
  }
});

app.post('/api/rooms/:roomKey/disconnect', async (req, res) => {
  const { roomKey } = req.params;
  const room = store.getRoom(roomKey);
  const status = await tiktokManager.disconnect(room.roomKey);
  return res.json({ ok: true, connection: status });
});

app.post('/api/rooms/:roomKey/simulate', (req, res) => {
  const { roomKey } = req.params;
  const room = store.getRoom(roomKey);
  const payload = req.body || {};
  const type = payload.type || 'chat';
  const nickname = String(payload.nickname || 'PenontonKeren').trim();
  const uniqueId = String(
    payload.uniqueId || nickname.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'viewer'
  );

  let event;
  if (type === 'gift') {
    const meta = getGiftMeta(payload.giftName || payload.giftId || 'Rose', Number(payload.coins) || 1);
    const repeatCount = Math.max(1, Number(payload.repeatCount) || 1);
    const totalCoins = (Number(payload.coins) || meta.coins) * repeatCount;
    event = {
      id: `sim-gift-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'gift',
      source: 'simulator',
      uniqueId,
      nickname,
      avatar: '',
      giftName: meta.name,
      giftIcon: meta.icon,
      giftTier: meta.tier,
      giftColor: meta.color,
      repeatCount,
      coins: totalCoins,
      targetParticipantId: payload.targetParticipantId || undefined,
      timestamp: Date.now()
    };
  } else if (type === 'follow' || type === 'share') {
    event = {
      id: `sim-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      source: 'simulator',
      uniqueId,
      nickname,
      avatar: '',
      timestamp: Date.now()
    };
  } else if (type === 'like') {
    event = {
      id: `sim-like-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'like',
      source: 'simulator',
      uniqueId,
      nickname,
      avatar: '',
      likeCount: Math.max(1, Number(payload.likeCount) || 15),
      timestamp: Date.now()
    };
  } else {
    event = {
      id: `sim-chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'chat',
      source: 'simulator',
      uniqueId,
      nickname,
      avatar: '',
      comment: String(payload.comment || 'Semangat live-nya bang! 🔥'),
      isModerator: Boolean(payload.isModerator),
      isSubscriber: Boolean(payload.isSubscriber),
      timestamp: Date.now()
    };
  }

  tiktokManager.emitRoomEvent(room.roomKey, event);
  return res.json({ ok: true, event, state: tiktokManager.serializeRoom(room.roomKey) });
});

app.post('/api/rooms/:roomKey/reset/:target', (req, res) => {
  const { roomKey, target } = req.params;
  const room = store.getRoom(roomKey);
  if (target === 'leaderboard') store.resetLeaderboard(room.roomKey);
  else if (target === 'goal') store.resetGoal(room.roomKey);
  else if (target === 'events') store.clearEvents(room.roomKey);
  else if (target === 'auction') store.resetAuction(room.roomKey);
  else if (target === 'stats') store.resetStats(room.roomKey);
  else return res.status(400).json({ error: 'Target reset tidak dikenal.' });

  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

// Auction (Lelang Koin TikTok) API
app.put('/api/rooms/:roomKey/auction/config', (req, res) => {
  const { roomKey } = req.params;
  const room = store.updateAuctionConfig(roomKey, req.body || {});
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

app.post('/api/rooms/:roomKey/auction/wallpaper/upload', (req, res) => {
  const { roomKey } = req.params;
  const { dataUrl } = req.body || {};
  const match = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ ok: false, error: 'Format gambar harus PNG, JPG, WEBP, atau GIF.' });
  }
  try {
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ ok: false, error: 'Ukuran gambar maksimal 5 MB.' });
    }
    const room = store.getRoom(roomKey);
    const filename = `${room.roomKey}-auction-${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(WALLPAPER_DIR, filename), buffer);
    const wallpaperUrl = `/uploads/${filename}`;
    store.updateAuctionConfig(room.roomKey, {
      wallpaperPreset: 'custom',
      wallpaperUrl
    });
    const state = tiktokManager.serializeRoom(room.roomKey);
    io.to(room.roomKey).emit('room:state', state);
    return res.json({ ok: true, wallpaperUrl, state });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/rooms/:roomKey/auction/:action', (req, res) => {
  const { roomKey, action } = req.params;
  const room = store.getRoom(roomKey);

  if (action === 'start') {
    store.startAuction(room.roomKey);
  } else if (action === 'pause') {
    store.pauseAuction(room.roomKey);
  } else if (action === 'extend') {
    store.extendAuction(
      room.roomKey,
      Number(req.body?.seconds) || 30,
      Boolean(req.body?.asExtraTime)
    );
  } else if (action === 'extratime') {
    const defaultExtra = Math.max(1, Number(room.auction?.extraTimeSeconds) || 15);
    store.extendAuction(room.roomKey, Number(req.body?.seconds) || defaultExtra, true);
  } else if (action === 'end') {
    store.endAuction(room.roomKey);
  } else if (action === 'reset') {
    store.resetAuction(room.roomKey);
  } else {
    return res.status(400).json({ error: 'Aksi lelang tidak valid.' });
  }

  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  if (action === 'end') {
    io.to(room.roomKey).emit('auction:ended', state.auction);
  }
  return res.json({ ok: true, state });
});

// IndoFinity-style Elimination Game API
app.put('/api/rooms/:roomKey/elimination/config', (req, res) => {
  const { roomKey } = req.params;
  const room = store.updateEliminationConfig(roomKey, req.body || {});
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

app.post('/api/rooms/:roomKey/elimination/:action', (req, res) => {
  const { roomKey, action } = req.params;
  const room = store.getRoom(roomKey);
  let eliminatedBox = null;
  let winner = null;

  if (action === 'open-registration') {
    store.openEliminationRegistration(room.roomKey);
  } else if (action === 'start') {
    const out = store.startElimination(room.roomKey);
    if (!out.ok) {
      return res.status(400).json({ ok: false, error: out.error });
    }
  } else if (action === 'stop') {
    store.stopElimination(room.roomKey);
  } else if (action === 'toggle-visibility') {
    store.toggleEliminationVisibility(room.roomKey);
  } else if (action === 'reset') {
    store.resetElimination(room.roomKey);
  } else if (action === 'demo-fill') {
    const count = Number(req.body?.count) || 8;
    const comboViewer = req.body?.comboViewer || null;
    store.addEliminationDemoBoxes(room.roomKey, count, comboViewer);
  } else if (action === 'eliminate-now') {
    const out = store.eliminateRandomBox(room.roomKey);
    eliminatedBox = out.eliminatedBox;
    winner = out.winner;
  } else {
    return res.status(400).json({ error: 'Aksi eliminasi tidak valid.' });
  }

  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  if (eliminatedBox) {
    io.to(room.roomKey).emit('elimination:knockout', {
      box: eliminatedBox,
      elimination: state.elimination
    });
  }
  if (winner) {
    io.to(room.roomKey).emit('elimination:ended', state.elimination);
  }
  return res.json({ ok: true, state, eliminatedBox, winner });
});

// Mode Gacha (Prize & Zonk Spin) API
app.put('/api/rooms/:roomKey/gacha/config', (req, res) => {
  const { roomKey } = req.params;
  const room = store.updateGachaConfig(roomKey, req.body || {});
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

app.post('/api/rooms/:roomKey/gacha/item-image/upload', (req, res) => {
  const { roomKey } = req.params;
  const { dataUrl, itemId } = req.body || {};
  const match = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ ok: false, error: 'Format gambar harus PNG, JPG, WEBP, atau GIF.' });
  }
  try {
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ ok: false, error: 'Ukuran gambar maksimal 5 MB.' });
    }
    const room = store.getRoom(roomKey);
    const filename = `${room.roomKey}-gacha-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
    fs.writeFileSync(path.join(WALLPAPER_DIR, filename), buffer);
    const imageUrl = `/uploads/${filename}`;
    if (itemId && Array.isArray(room.gacha?.items)) {
      const updatedItems = room.gacha.items.map((it) =>
        it.id === itemId ? { ...it, imageUrl } : it
      );
      store.updateGachaConfig(room.roomKey, { items: updatedItems });
    }
    const state = tiktokManager.serializeRoom(room.roomKey);
    io.to(room.roomKey).emit('room:state', state);
    return res.json({ ok: true, imageUrl, state });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/rooms/:roomKey/gacha/:action', (req, res) => {
  const { roomKey, action } = req.params;
  const room = store.getRoom(roomKey);

  if (action === 'spin') {
    const out = store.triggerManualGachaSpin(room.roomKey, req.body || {});
    if (!out.ok) {
      return res.status(400).json({ ok: false, error: out.error });
    }
  } else if (action === 'start-round') {
    store.startGachaRound(room.roomKey);
  } else if (action === 'pause-round') {
    store.pauseGachaRound(room.roomKey);
  } else if (action === 'extend-round') {
    store.extendGachaRound(room.roomKey, Number(req.body?.seconds) || 15);
  } else if (action === 'finish-round') {
    store.finishGachaRoundAndSpin(room.roomKey);
  } else if (action === 'toggle-enabled') {
    store.toggleGachaEnabled(room.roomKey);
  } else if (action === 'toggle-visibility') {
    store.toggleGachaVisibility(room.roomKey);
  } else if (action === 'clear-queue') {
    store.clearGachaQueue(room.roomKey);
  } else if (action === 'clear-history') {
    store.clearGachaHistory(room.roomKey);
  } else if (action === 'reset') {
    store.resetGacha(room.roomKey);
  } else {
    return res.status(400).json({ ok: false, error: 'Aksi gacha tidak valid.' });
  }

  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

// Tebak-Tebakan Live (Quiz) API
app.put('/api/rooms/:roomKey/quiz/config', (req, res) => {
  const { roomKey } = req.params;
  const room = store.updateQuizConfig(roomKey, req.body || {});
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

app.post('/api/rooms/:roomKey/quiz/image/upload', (req, res) => {
  const { roomKey } = req.params;
  const { dataUrl } = req.body || {};
  const match = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ ok: false, error: 'Format gambar harus PNG, JPG, WEBP, atau GIF.' });
  }
  try {
    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ ok: false, error: 'Ukuran gambar maksimal 5 MB.' });
    }
    const room = store.getRoom(roomKey);
    const filename = `${room.roomKey}-quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
    fs.writeFileSync(path.join(WALLPAPER_DIR, filename), buffer);
    const imageUrl = `/uploads/${filename}`;
    store.updateQuizConfig(room.roomKey, { imageUrl });
    const state = tiktokManager.serializeRoom(room.roomKey);
    io.to(room.roomKey).emit('room:state', state);
    return res.json({ ok: true, imageUrl, state });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/rooms/:roomKey/quiz/:action', (req, res) => {
  const { roomKey, action } = req.params;
  const room = store.getRoom(roomKey);

  if (action === 'start') {
    const out = store.startQuiz(room.roomKey, req.body || {});
    if (!out.ok) {
      return res.status(400).json({ ok: false, error: out.error });
    }
  } else if (action === 'next-random') {
    const autoStart = req.body?.autoStart !== false;
    const out = store.loadRandomQuizQuestion(room.roomKey, autoStart);
    if (!out.ok) {
      return res.status(400).json({ ok: false, error: out.error });
    }
  } else if (action === 'reveal') {
    store.revealQuizAnswer(room.roomKey);
  } else if (action === 'toggle-hint') {
    store.toggleQuizHint(room.roomKey);
  } else if (action === 'toggle-visibility') {
    store.toggleQuizVisibility(room.roomKey);
  } else if (action === 'reset') {
    store.resetQuizRound(room.roomKey);
  } else if (action === 'reset-leaderboard') {
    store.resetQuizLeaderboard(room.roomKey);
  } else {
    return res.status(400).json({ ok: false, error: 'Aksi tebak-tebakan tidak valid.' });
  }

  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

// YouTube Music Song Request (!play) API
app.put('/api/rooms/:roomKey/music/config', (req, res) => {
  const { roomKey } = req.params;
  const room = store.updateMusicConfig(roomKey, req.body || {});
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

app.post('/api/rooms/:roomKey/music/request', async (req, res) => {
  const { roomKey } = req.params;
  const { query, nickname, uniqueId } = req.body || {};
  const room = store.getRoom(roomKey);
  try {
    const trackInfo = await searchTrack(query);
    const out = store.enqueueTrack(room.roomKey, trackInfo, {
      nickname: nickname || 'Host',
      uniqueId: uniqueId || 'host'
    });
    if (!out.ok) {
      return res.status(400).json({ ok: false, error: out.error });
    }
    const state = tiktokManager.serializeRoom(room.roomKey);
    io.to(room.roomKey).emit('room:state', state);
    io.to(room.roomKey).emit('music:queued', {
      track: out.track,
      startedImmediately: out.startedImmediately
    });
    return res.json({ ok: true, track: out.track, state });
  } catch (err) {
    return res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/rooms/:roomKey/music/next', (req, res) => {
  const { roomKey } = req.params;
  const room = store.nextTrack(roomKey);
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

app.post('/api/rooms/:roomKey/music/toggle-play', (req, res) => {
  const { roomKey } = req.params;
  const room = store.toggleMusicPlay(roomKey);
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

app.post('/api/rooms/:roomKey/music/clear', (req, res) => {
  const { roomKey } = req.params;
  const room = store.clearMusicQueue(roomKey);
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

app.delete('/api/rooms/:roomKey/music/queue/:trackId', (req, res) => {
  const { roomKey, trackId } = req.params;
  const room = store.removeQueuedTrack(roomKey, trackId);
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

app.post('/api/rooms/:roomKey/music/promote/:trackId', (req, res) => {
  const { roomKey, trackId } = req.params;
  const room = store.promoteQueuedTrack(roomKey, trackId);
  const state = tiktokManager.serializeRoom(room.roomKey);
  io.to(room.roomKey).emit('room:state', state);
  return res.json({ ok: true, state });
});

// Socket.IO Real-Time Sync
io.on('connection', (socket) => {
  socket.emit('tunnel:status', tunnelManager.getState());

  socket.on('room:join', (roomKey) => {
    const room = store.getRoom(roomKey);
    for (const joined of socket.rooms) {
      if (joined !== socket.id) socket.leave(joined);
    }
    socket.join(room.roomKey);
    socket.emit('room:state', tiktokManager.serializeRoom(room.roomKey));
  });

  socket.on('overlay:update', ({ roomKey, section, patch }) => {
    const room = store.getRoom(roomKey);
    store.updateOverlayConfig(room.roomKey, section, patch || {});
    io.to(room.roomKey).emit('room:state', tiktokManager.serializeRoom(room.roomKey));
  });

  socket.on('auction:config', ({ roomKey, patch }) => {
    const room = store.getRoom(roomKey);
    store.updateAuctionConfig(room.roomKey, patch || {});
    io.to(room.roomKey).emit('room:state', tiktokManager.serializeRoom(room.roomKey));
  });

  socket.on('elimination:config', ({ roomKey, patch }) => {
    const room = store.getRoom(roomKey);
    store.updateEliminationConfig(room.roomKey, patch || {});
    io.to(room.roomKey).emit('room:state', tiktokManager.serializeRoom(room.roomKey));
  });

  socket.on('gacha:config', ({ roomKey, patch }) => {
    const room = store.getRoom(roomKey);
    store.updateGachaConfig(room.roomKey, patch || {});
    io.to(room.roomKey).emit('room:state', tiktokManager.serializeRoom(room.roomKey));
  });

  socket.on('quiz:config', ({ roomKey, patch }) => {
    const room = store.getRoom(roomKey);
    store.updateQuizConfig(room.roomKey, patch || {});
    io.to(room.roomKey).emit('room:state', tiktokManager.serializeRoom(room.roomKey));
  });

  socket.on('music:config', ({ roomKey, patch }) => {
    const room = store.getRoom(roomKey);
    store.updateMusicConfig(room.roomKey, patch || {});
    io.to(room.roomKey).emit('room:state', tiktokManager.serializeRoom(room.roomKey));
  });

  socket.on('music:track-ended', ({ roomKey, trackId }) => {
    const room = store.getRoom(roomKey);
    if (room.music?.currentTrack?.id === trackId) {
      store.nextTrack(room.roomKey);
      io.to(room.roomKey).emit('room:state', tiktokManager.serializeRoom(room.roomKey));
    }
  });
});

// Background 1-second timer tick for active auctions & auto-eliminations
setInterval(() => {
  const now = Date.now();
  for (const [roomKey, room] of store.rooms.entries()) {
    // 1. Auction countdown (auto-enter Extra Time at 00:00, then Draw Time if tied for #1!)
    const a = room.auction;
    if (a && a.status === 'running' && a.endsAt) {
      const rem = Math.max(0, Math.ceil((a.endsAt - now) / 1000));
      if (rem <= 0) {
        const enteredExtraTime = store.triggerAuctionExtraTimeIfAvailable(roomKey);
        if (enteredExtraTime) {
          const state = tiktokManager.serializeRoom(roomKey);
          io.to(roomKey).emit('room:state', state);
        } else {
          const extendedForDraw = store.triggerAuctionDrawIfTied(roomKey);
          if (extendedForDraw) {
            const state = tiktokManager.serializeRoom(roomKey);
            io.to(roomKey).emit('room:state', state);
          } else {
            store.endAuction(roomKey);
            const state = tiktokManager.serializeRoom(roomKey);
            io.to(roomKey).emit('room:state', state);
            io.to(roomKey).emit('auction:ended', state.auction);
          }
        }
      } else if (rem !== a.remainingSeconds) {
        a.remainingSeconds = rem;
      }
    }

    // 2. IndoFinity-style Elimination Game periodic auto-elimination
    const e = room.elimination;
    if (e && e.status === 'running' && e.nextEliminationAt && now >= e.nextEliminationAt) {
      const out = store.eliminateRandomBox(roomKey);
      const state = tiktokManager.serializeRoom(roomKey);
      io.to(roomKey).emit('room:state', state);
      if (out.eliminatedBox) {
        io.to(roomKey).emit('elimination:knockout', {
          box: out.eliminatedBox,
          elimination: state.elimination
        });
      }
      if (out.winner) {
        io.to(roomKey).emit('elimination:ended', state.elimination);
      }
    }

    // 3. Mode Gacha spin completion & auto-queue progression
    const gOut = store.tickGacha(roomKey, now);
    if (gOut.changed) {
      const state = tiktokManager.serializeRoom(roomKey);
      io.to(roomKey).emit('room:state', state);
      if (gOut.finishedSpin) {
        io.to(roomKey).emit('gacha:result', {
          spin: gOut.finishedSpin,
          gacha: state.gacha
        });
      }
    }

    // 4. Tebak-Tebakan Live countdown timer expiration
    const qOut = store.tickQuiz(roomKey, now);
    if (qOut.changed) {
      const state = tiktokManager.serializeRoom(roomKey);
      io.to(roomKey).emit('room:state', state);
    }
  }
}, 500);

// Express JSON / payload error middleware (always return clean JSON)
app.use((err, _req, res, next) => {
  if (!err) return next();
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, error: 'Ukuran file terlalu besar (maksimal 5 MB).' });
  }
  console.error('[Express Error]', err.message);
  return res.status(err.status || 500).json({ ok: false, error: err.message || 'Server error.' });
});

// Serve built frontend in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`[Dfinity] Server berjalan di http://localhost:${PORT}`);
  // Auto-start public HTTPS tunnel so overlay URLs immediately work in TikTok LIVE Studio
  if (process.env.DISABLE_AUTO_TUNNEL !== '1') {
    tunnelManager.start().catch(() => {});
  }
});

function gracefulShutdown() {
  store.saveNow();
  tunnelManager.stop();
  process.exit(0);
}

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
process.on('unhandledRejection', (reason) => {
  console.error('[Dfinity] Unhandled Rejection:', reason?.message || reason);
});
process.on('uncaughtException', (err) => {
  console.error('[Dfinity] Uncaught Exception:', err?.message || err);
});
