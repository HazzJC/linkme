// Small persistence helpers + shared constants.
import { CHAR_IDS } from './characters.js';

const NS = 'linkme:';

function safe(fn, fallback) {
  try { return fn(); } catch { return fallback; }
}

export const store = {
  get(key, fallback = null) {
    return safe(() => {
      const raw = localStorage.getItem(NS + key);
      return raw == null ? fallback : JSON.parse(raw);
    }, fallback);
  },
  set(key, value) {
    safe(() => localStorage.setItem(NS + key, JSON.stringify(value)));
  },
  del(key) {
    safe(() => localStorage.removeItem(NS + key));
  },
  sget(key, fallback = null) {
    return safe(() => {
      const raw = sessionStorage.getItem(NS + key);
      return raw == null ? fallback : JSON.parse(raw);
    }, fallback);
  },
  sset(key, value) {
    safe(() => sessionStorage.setItem(NS + key, JSON.stringify(value)));
  },
  sdel(key) {
    safe(() => sessionStorage.removeItem(NS + key));
  },
};

export function uid(len = 12) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(bytes, (b) => abc[b % abc.length]).join('');
}

export const AVATARS = [
  '🦊', '🐸', '🐙', '🦄', '🐼', '🐯', '🦖', '👽', '🤖', '🐧',
  '🦉', '🐝', '🍕', '🌵', '👾', '🐵', '🦩', '🐳', '🍩', '🎃',
  '🐨', '🦁', '🐲', '🍄', '🧀', '🥑', '🦦', '🐌', '🦀', '🧙',
];

// 16 player colours — one per seat.
export const COLORS = [
  '#ff4f8b', '#ffc93c', '#19d3c5', '#8f6bff', '#b5f23d', '#ff8a3d', '#4cc3ff', '#ff6bd6',
  '#7cf2b0', '#ffe066', '#ff7a7a', '#a0a4ff', '#5ee0ff', '#f5a3ff', '#c3ff6b', '#ffb07a',
];

export const LETTERS = ['L', 'I', 'N', 'K', 'M', 'E'];
export const MAX_PLAYERS = 16;

export function getProfile() {
  let p = store.get('profile');
  if (!p || !p.id) {
    p = {
      id: uid(10),
      name: '',
      avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
    };
  }
  if (!p.char || !CHAR_IDS.includes(p.char)) p.char = CHAR_IDS[Math.floor(Math.random() * CHAR_IDS.length)];
  store.set('profile', p);
  return p;
}

export function saveProfile(p) {
  store.set('profile', p);
}

// Stable anonymous id used only for card votes (one vote per card per device).
export function voterId() {
  let v = store.get('voter');
  if (!v) {
    v = 'v-' + uid(16);
    store.set('voter', v);
  }
  return v;
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
