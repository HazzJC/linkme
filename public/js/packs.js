// Custom card packs — stored locally, shareable as JSON files.
import { store, uid } from './store.js';
import { CUSTOM_COLOR, autoHint } from './cards.js';
import { PACK_ICONS } from './icons.js';

export const PACK_FORMAT = 'linkme-pack';

export function loadPacks() {
  const packs = store.get('packs', []);
  return Array.isArray(packs) ? packs : [];
}

export function savePacks(packs) {
  store.set('packs', packs);
}

export function newPack(name = 'My pack') {
  return { id: uid(8), name, icon: 'sparkle', cards: [], updated: Date.now() };
}

const str = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function cleanCard(c) {
  const alts = Array.isArray(c.alts)
    ? c.alts
    : String(c.alts || '').split(/[|,]/);
  return {
    link: str(c.link, 80),
    hint: str(c.hint, 120),
    alts: alts.map((a) => str(a, 60)).filter(Boolean).slice(0, 12),
    clues: (Array.isArray(c.clues) ? c.clues : []).slice(0, 4).map((cl) => ({
      q: str(Array.isArray(cl) ? cl[0] : cl?.q, 240),
      a: str(Array.isArray(cl) ? cl[1] : cl?.a, 60),
    })),
  };
}

export function cardErrors(c) {
  const errs = [];
  if (!c.link) errs.push('The link (the answer players guess) is required.');
  if (c.clues.length !== 4) errs.push('Each card needs exactly 4 clues.');
  c.clues.forEach((cl, i) => {
    if (!cl.q) errs.push(`Clue ${i + 1} needs a question.`);
    if (!cl.a) errs.push(`Clue ${i + 1} needs an answer.`);
  });
  return errs;
}

// Accepts our export format, a bare array of cards, or the compact
// [link, alts, q1, a1, …] row format used by the built-in deck.
export function parsePack(input) {
  let data = input;
  if (typeof input === 'string') {
    try { data = JSON.parse(input); } catch { return { error: 'That isn\'t valid JSON.' }; }
  }
  let name = 'Imported pack';
  let icon = 'sparkle';
  let rawCards = null;
  if (Array.isArray(data)) rawCards = data;
  else if (data && typeof data === 'object') {
    name = str(data.name, 40) || name;
    if (PACK_ICONS.includes(data.icon)) icon = data.icon;
    rawCards = data.cards;
  }
  if (!Array.isArray(rawCards)) return { error: 'No "cards" array found.' };

  const cards = [];
  let skipped = 0;
  for (const rc of rawCards.slice(0, 500)) {
    let c;
    if (Array.isArray(rc)) {
      const [link, alts, ...qa] = rc;
      const clues = [];
      for (let i = 0; i < 8; i += 2) clues.push({ q: qa[i], a: qa[i + 1] });
      c = cleanCard({ link, alts: String(alts || '').split('|'), clues });
    } else {
      c = cleanCard(rc || {});
    }
    if (cardErrors(c).length) skipped++;
    else cards.push(c);
  }
  if (!cards.length) return { error: 'No valid cards found (each needs a link and 4 question/answer clues).' };
  return { pack: { id: uid(8), name, icon, cards, updated: Date.now() }, skipped };
}

export function exportPack(pack) {
  return {
    format: PACK_FORMAT,
    version: 1,
    name: pack.name,
    icon: pack.icon || 'sparkle',
    cards: pack.cards.map((c) => ({ link: c.link, ...(c.hint ? { hint: c.hint } : {}), alts: c.alts, clues: c.clues })),
  };
}

export const TEMPLATE = {
  format: PACK_FORMAT,
  version: 1,
  name: 'Example pack',
  icon: 'star',
  cards: [
    {
      link: 'Things that are yellow',
      alts: ['yellow', 'yellow things'],
      clues: [
        { q: 'What fruit do monkeys famously love?', a: 'Banana' },
        { q: 'What is the centre of an egg called?', a: 'Yolk' },
        { q: 'Which cartoon family lives at 742 Evergreen Terrace?', a: 'The Simpsons' },
        { q: 'What do bees make?', a: 'Honey' },
      ],
    },
  ],
};

// Converts selected packs into game-ready cards.
export function packCards(packIds) {
  const wanted = new Set(packIds);
  const out = [];
  for (const p of loadPacks()) {
    if (!wanted.has(p.id)) continue;
    p.cards.forEach((c, i) => {
      out.push({
        id: `x-${p.id}-${i}`,
        custom: true,
        cat: 'custom',
        catName: p.name,
        catIcon: PACK_ICONS.includes(p.icon) ? p.icon : 'sparkle',
        catColor: CUSTOM_COLOR,
        link: c.link,
        hint: c.hint || autoHint(c.link),
        hintAuto: !c.hint,
        alts: c.alts || [],
        clues: c.clues,
      });
    });
  }
  return out;
}

export function download(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
