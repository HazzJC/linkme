import { RAW_A } from './cards-a.js';
import { RAW_B } from './cards-b.js';
import { RAW_C } from './cards-c.js';
import { RAW_D } from './cards-d.js';
import { RAW_E } from './cards-e.js';
import { RAW_F } from './cards-f.js';
import { CLUES } from './clues.js';

export const CATEGORIES = [
  { id: 'classic', name: 'Linkee Classics', emoji: '🔗', color: '#ffd166' },
  { id: 'pop', name: 'Pop Culture', emoji: '🌟', color: '#ff4f8b' },
  { id: 'memes', name: 'Memes & Internet', emoji: '🐸', color: '#b5f23d' },
  { id: 'gaming', name: 'Video Games', emoji: '🎮', color: '#a58bff' },
  { id: 'lol', name: 'League of Legends', emoji: '⚔️', color: '#c89b3c' },
  { id: 'anime', name: 'Anime & Manga', emoji: '🍥', color: '#ff9ecb' },
  { id: 'movies', name: 'Movies', emoji: '🍿', color: '#ffb347' },
  { id: 'football', name: 'Football', emoji: '🥅', color: '#5dd39e' },
  { id: 'nostalgia', name: 'Nostalgia (90s & 00s)', emoji: '📼', color: '#c3a6ff' },
  { id: 'bio', name: 'Biology & Nature', emoji: '🧬', color: '#2ee27a' },
  { id: 'music', name: 'Music', emoji: '🎵', color: '#ffc93c' },
  { id: 'screen', name: 'Film & TV', emoji: '🎬', color: '#ff8a3d' },
  { id: 'science', name: 'Science & Space', emoji: '🔭', color: '#4cc3ff' },
  { id: 'geo', name: 'Geography', emoji: '🌍', color: '#19d3c5' },
  { id: 'history', name: 'History', emoji: '🏛️', color: '#e8b87a' },
  { id: 'food', name: 'Food & Drink', emoji: '🍕', color: '#ff7a7a' },
  { id: 'sport', name: 'Sport', emoji: '⚽', color: '#7cf2b0' },
  { id: 'words', name: 'Words & Wordplay', emoji: '🔤', color: '#f5a3ff' },
];

export const CUSTOM_COLOR = '#ffb07a';

const CAT_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));

export function catInfo(id) {
  return CAT_MAP.get(id) || { id, name: 'Custom', emoji: '✨', color: CUSTOM_COLOR };
}

export function slug(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, 'and')
    .replace(/_+/g, 'blank')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'card';
}

// The "further clue" shown after question 4 when a card has no written hint:
// the shape of the link, e.g. "Taylor Swift albums" → "T_____ S____ a_____".
export function autoHint(link) {
  return String(link).replace(/[\p{L}\p{N}]+/gu, (w) => w[0] + '_'.repeat(w.length - 1));
}

function build() {
  const raw = {};
  for (const src of [RAW_A, RAW_B, RAW_C, RAW_D, RAW_E, RAW_F]) {
    for (const [cat, rows] of Object.entries(src)) raw[cat] = [...(raw[cat] || []), ...rows];
  }
  const cards = [];
  const seen = new Set();
  for (const cat of CATEGORIES) {
    for (const row of raw[cat.id] || []) {
      const [link, alts, ...qa] = row;
      const clue = qa[8];
      let id = `${cat.id}-${slug(link)}`;
      while (seen.has(id)) id += '-2';
      seen.add(id);
      const clues = [];
      for (let i = 0; i < 8; i += 2) clues.push({ q: qa[i], a: qa[i + 1] });
      cards.push({
        id,
        cat: cat.id,
        link,
        hint: CLUES[id] || clue || '',
        alts: alts ? alts.split('|').map((s) => s.trim()).filter(Boolean) : [],
        clues,
      });
    }
  }
  return cards;
}

export const CARDS = build();
export const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));

export function countByCat() {
  const out = {};
  for (const c of CARDS) out[c.cat] = (out[c.cat] || 0) + 1;
  return out;
}
