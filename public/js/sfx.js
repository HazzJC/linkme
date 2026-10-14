// Tiny WebAudio synth — every sound is generated, no audio files needed.
import { store } from './store.js';

let ctx = null;
let master = null;
let muted = store.get('muted', false);

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Browsers only allow audio after a user gesture.
export function unlockAudio() {
  const once = () => { ac(); window.removeEventListener('pointerdown', once); window.removeEventListener('keydown', once); };
  window.addEventListener('pointerdown', once);
  window.addEventListener('keydown', once);
}

export function isMuted() { return muted; }
export function setMuted(m) { muted = m; store.set('muted', m); }

function tone({ f = 440, f2 = null, type = 'sine', t = 0, d = 0.15, v = 0.6, attack = 0.005 }) {
  const c = ac();
  if (!c || muted) return;
  const start = c.currentTime + t;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, start);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, start + d);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(v, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + d);
  o.connect(g).connect(master);
  o.start(start);
  o.stop(start + d + 0.05);
}

// Filtered white noise. `sweep` glides the filter frequency to create whooshes.
function noise({ t = 0, d = 0.2, v = 0.3, type = 'highpass', f = 1000, sweep = null, q = 1 }) {
  const c = ac();
  if (!c || muted) return;
  const start = c.currentTime + t;
  const len = Math.max(1, Math.floor(c.sampleRate * d));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = type;
  filt.Q.value = q;
  filt.frequency.setValueAtTime(f, start);
  if (sweep) filt.frequency.exponentialRampToValueAtTime(sweep, start + d);
  const g = c.createGain();
  g.gain.value = v;
  src.connect(filt).connect(g).connect(master);
  src.start(start);
}

export const sfx = {
  // UI
  click() { tone({ f: 660, type: 'triangle', d: 0.05, v: 0.18 }); },
  vote() { tone({ f: 880, f2: 1320, type: 'sine', d: 0.12, v: 0.3 }); },
  pop() { tone({ f: 900, f2: 1400, type: 'sine', d: 0.08, v: 0.25 }); },
  join() { tone({ f: 520, type: 'triangle', d: 0.1 }); tone({ f: 780, type: 'triangle', t: 0.08, d: 0.14 }); },

  // Game flow
  start() {
    [392, 523, 659, 784].forEach((f, i) => tone({ f, type: 'square', t: i * 0.11, d: 0.16, v: 0.18 }));
    [523, 659, 784].forEach((f) => tone({ f, type: 'triangle', t: 0.46, d: 0.7, v: 0.3 }));
    noise({ t: 0.46, d: 0.6, v: 0.08, f: 5000 });
  },
  drumroll() {
    for (let i = 0; i < 18; i++) noise({ t: i * 0.055, d: 0.05, v: 0.06 + i * 0.006, type: 'bandpass', f: 1800, q: 0.8 });
    tone({ f: 110, f2: 80, type: 'sine', t: 1.0, d: 0.35, v: 0.5 });
    noise({ t: 1.0, d: 0.9, v: 0.12, f: 6000 });
  },
  clue() { tone({ f: 880, type: 'sine', d: 0.25, v: 0.4 }); tone({ f: 1320, type: 'sine', t: 0.06, d: 0.3, v: 0.25 }); noise({ d: 0.12, v: 0.05, type: 'bandpass', f: 3000, sweep: 6000 }); },
  clueReveal() {
    // Mysterious rising shimmer for the final clue.
    [440, 554, 659, 880, 1109, 1319].forEach((f, i) => tone({ f, type: 'sine', t: i * 0.07, d: 0.6, v: 0.18 }));
    tone({ f: 220, f2: 330, type: 'triangle', d: 0.9, v: 0.25 });
    noise({ t: 0.1, d: 0.8, v: 0.05, type: 'bandpass', f: 2000, sweep: 9000, q: 3 });
  },
  answer() { tone({ f: 523, type: 'triangle', d: 0.1, v: 0.4 }); tone({ f: 784, type: 'triangle', t: 0.07, d: 0.18, v: 0.35 }); },
  tick() { tone({ f: 1200, type: 'square', d: 0.03, v: 0.12 }); },
  otherLock() { tone({ f: 420, type: 'triangle', d: 0.05, v: 0.18 }); tone({ f: 630, type: 'triangle', t: 0.04, d: 0.06, v: 0.14 }); },
  lock() {
    // Two latch clicks and a satisfying clunk.
    tone({ f: 1800, type: 'square', d: 0.02, v: 0.12 });
    tone({ f: 1400, type: 'square', t: 0.05, d: 0.02, v: 0.12 });
    tone({ f: 180, f2: 90, type: 'sine', t: 0.07, d: 0.18, v: 0.55 });
    tone({ f: 660, type: 'triangle', t: 0.1, d: 0.15, v: 0.2 });
  },
  unlock() {
    tone({ f: 90, f2: 180, type: 'sine', d: 0.12, v: 0.4 });
    tone({ f: 1400, type: 'square', t: 0.1, d: 0.02, v: 0.1 });
  },
  speedup() { noise({ d: 0.45, v: 0.14, type: 'bandpass', f: 400, sweep: 4000, q: 2 }); tone({ f: 300, f2: 900, type: 'sawtooth', d: 0.35, v: 0.06 }); },
  countdown(n) {
    const f = { 3: 587, 2: 698, 1: 880 }[n] || 700;
    tone({ f, type: 'square', d: 0.14, v: 0.22 });
    tone({ f: f * 2, type: 'sine', d: 0.2, v: 0.12 });
  },
  timeUp() { tone({ f: 196, type: 'sine', d: 1.1, v: 0.35 }); tone({ f: 294, type: 'sine', d: 0.9, v: 0.18 }); tone({ f: 392, type: 'triangle', d: 0.6, v: 0.1 }); },
  buzz() { tone({ f: 180, f2: 150, type: 'sawtooth', d: 0.45, v: 0.5 }); tone({ f: 184, f2: 152, type: 'square', d: 0.45, v: 0.25 }); },
  right() { [523, 659, 784, 1047].forEach((f, i) => tone({ f, type: 'triangle', t: i * 0.08, d: 0.25, v: 0.45 })); noise({ t: 0.3, d: 0.4, v: 0.08, f: 4000 }); },
  wrong() { tone({ f: 220, f2: 110, type: 'sawtooth', d: 0.5, v: 0.4 }); tone({ f: 233, f2: 116, type: 'square', t: 0.02, d: 0.5, v: 0.15 }); },
  reveal() { [392, 523, 659].forEach((f, i) => tone({ f, type: 'sine', t: i * 0.1, d: 0.5, v: 0.35 })); },
  letter() { [1319, 1568, 1976, 2637].forEach((f, i) => tone({ f, type: 'sine', t: i * 0.06, d: 0.35, v: 0.2 })); noise({ t: 0.05, d: 0.5, v: 0.05, f: 7000 }); },
  deal() { noise({ d: 0.12, v: 0.14, type: 'bandpass', f: 1800, sweep: 5000, q: 1.2 }); tone({ f: 260, f2: 180, type: 'sine', t: 0.08, d: 0.08, v: 0.25 }); },
  tear() {
    // Envelope ripping open: a burst of crackly band-passed noise.
    for (let i = 0; i < 5; i++) noise({ t: i * 0.03, d: 0.06, v: 0.16, type: 'bandpass', f: 2200 + i * 500, q: 1.5 });
    noise({ t: 0.12, d: 0.25, v: 0.1, type: 'highpass', f: 3000 });
  },
  type() { tone({ f: 1500 + Math.random() * 400, type: 'square', d: 0.018, v: 0.07 }); noise({ d: 0.02, v: 0.05, type: 'highpass', f: 5000 }); },
  sheet() { noise({ d: 0.18, v: 0.12, type: 'bandpass', f: 2500, q: 0.7 }); noise({ t: 0.16, d: 0.22, v: 0.1, type: 'bandpass', f: 3500, q: 0.7 }); },
  whoosh() { noise({ d: 0.35, v: 0.15, f: 1500 }); },
  win() {
    const seq = [523, 659, 784, 1047, 784, 1047, 1319];
    seq.forEach((f, i) => tone({ f, type: 'triangle', t: i * 0.12, d: 0.3, v: 0.45 }));
    noise({ t: 0.85, d: 0.8, v: 0.1, f: 3000 });
  },
};
