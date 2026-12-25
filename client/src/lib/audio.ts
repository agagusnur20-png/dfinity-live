// Clean studio-style Web Audio API countdown sound effects (no robotic TTS voice)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Clean broadcast countdown tick for final 15 seconds (15 -> 1)
 * - 15..6: crisp rhythmic studio clock tick
 * - 5..4: elevated tension pulse
 * - 3..1: sharp bright final countdown ping
 */
export function playCountdownBeep(sec: number) {
  if (sec < 1 || sec > 15) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  if (sec <= 3) {
    // Bright final 3-2-1 ping
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1046.5, now);
    osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } else if (sec <= 5) {
    // Elevated 5-4 beep
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  } else {
    // Crisp 15..6 clock tick
    osc.type = 'sine';
    osc.frequency.setValueAtTime(sec % 2 === 0 ? 680 : 620, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.13, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

/**
 * Clean triumphant finish chime when countdown hits 00:00
 */
export function playCountdownFinish() {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const chord = [
    { freq: 523.25, delay: 0, dur: 0.45 },
    { freq: 659.25, delay: 0.06, dur: 0.48 },
    { freq: 783.99, delay: 0.12, dur: 0.52 },
    { freq: 1046.5, delay: 0.18, dur: 0.65 }
  ];

  chord.forEach((n) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.freq, now + n.delay);
    gain.gain.setValueAtTime(0.001, now + n.delay);
    gain.gain.exponentialRampToValueAtTime(0.16, now + n.delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + n.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + n.delay);
    osc.stop(now + n.delay + n.dur + 0.03);
  });
}
