// Tiny WebAudio synth — no audio files needed.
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

function noise({ t = 0, d = 0.2, v = 0.3, hp = 1000 }) {
  const c = ac();
  if (!c || muted) return;
  const len = Math.floor(c.sampleRate * d);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = 'highpass';
  filt.frequency.value = hp;
  const g = c.createGain();
  g.gain.value = v;
  src.connect(filt).connect(g).connect(master);
  src.start(c.currentTime + t);
}

export const sfx = {
  click() { tone({ f: 660, type: 'triangle', d: 0.06, v: 0.3 }); },
  join() { tone({ f: 520, type: 'triangle', d: 0.1 }); tone({ f: 780, type: 'triangle', t: 0.08, d: 0.14 }); },
  clue() { tone({ f: 880, type: 'sine', d: 0.25, v: 0.4 }); tone({ f: 1320, type: 'sine', t: 0.06, d: 0.3, v: 0.25 }); },
  answer() { tone({ f: 523, type: 'triangle', d: 0.1, v: 0.4 }); tone({ f: 784, type: 'triangle', t: 0.07, d: 0.18, v: 0.35 }); },
  tick() { tone({ f: 1200, type: 'square', d: 0.03, v: 0.12 }); },
  buzz() { tone({ f: 180, f2: 150, type: 'sawtooth', d: 0.45, v: 0.5 }); tone({ f: 184, f2: 152, type: 'square', d: 0.45, v: 0.25 }); },
  right() { [523, 659, 784, 1047].forEach((f, i) => tone({ f, type: 'triangle', t: i * 0.08, d: 0.25, v: 0.45 })); noise({ t: 0.3, d: 0.4, v: 0.08, hp: 4000 }); },
  wrong() { tone({ f: 220, f2: 110, type: 'sawtooth', d: 0.5, v: 0.4 }); },
  reveal() { [392, 523, 659].forEach((f, i) => tone({ f, type: 'sine', t: i * 0.1, d: 0.5, v: 0.35 })); },
  whoosh() { noise({ d: 0.35, v: 0.15, hp: 1500 }); },
  win() {
    const seq = [523, 659, 784, 1047, 784, 1047, 1319];
    seq.forEach((f, i) => tone({ f, type: 'triangle', t: i * 0.12, d: 0.3, v: 0.45 }));
    noise({ t: 0.85, d: 0.8, v: 0.1, hp: 3000 });
  },
  pop() { tone({ f: 900, f2: 1400, type: 'sine', d: 0.08, v: 0.25 }); },
};
