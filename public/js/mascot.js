// Linky — LinkMe's host. A chain link with opinions.
import { face, ensureCharDefs } from './characters.js';
import { esc } from './ui.js';

const INK = '#160d2e';

// Linky's moods map onto the shared face moods.
const FACE = { idle: 'idle', excited: 'happy', thinking: 'thinking', shocked: 'shout', cheering: 'winner', sad: 'out', wink: 'locked' };

export function linkySvg(mood = 'idle') {
  ensureCharDefs();
  const m = FACE[mood] ? mood : 'idle';
  const armsUp = m === 'cheering' || m === 'excited';
  const leftArm = armsUp
    ? `<path d="M44 78c-12-6-18-18-18-30" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M44 78c-12-6-18-18-18-30" fill="none" stroke="#ff4f8b" stroke-width="4.5" stroke-linecap="round"/><circle cx="26" cy="46" r="7.5" fill="#fff" stroke="${INK}" stroke-width="3"/>`
    : `<path d="M44 84c-14 4-22 12-24 22" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M44 84c-14 4-22 12-24 22" fill="none" stroke="#ff4f8b" stroke-width="4.5" stroke-linecap="round"/><circle cx="20" cy="108" r="7.5" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
  return `<svg class="linky linky-${m}" viewBox="0 0 160 140" role="img" aria-label="Linky the LinkMe host">
    <ellipse cx="80" cy="134" rx="34" ry="5" fill="${INK}" opacity=".22"/>
    <g class="lk-rig">
      <g class="lk-hook">
        <rect x="62" y="2" width="36" height="50" rx="18" fill="none" stroke="${INK}" stroke-width="13"/>
        <rect x="62" y="2" width="36" height="50" rx="18" fill="none" stroke="#ffc93c" stroke-width="6"/>
        <path d="M66 22c0-9 4-15 12-16" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
      </g>
      <g class="lk-arm-l">${leftArm}</g>
      <g class="lk-arm-r" style="transform-origin:116px 80px">
        <path d="M116 80c14-6 20-18 22-30" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M116 80c14-6 20-18 22-30" fill="none" stroke="#ff4f8b" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="138" cy="48" r="7.5" fill="#fff" stroke="${INK}" stroke-width="3"/>
      </g>
      <ellipse cx="66" cy="128" rx="12" ry="6" fill="#d63a73"/><ellipse cx="66" cy="128" rx="12" ry="6" fill="url(#chr-shade)" stroke="${INK}" stroke-width="3"/><ellipse cx="94" cy="128" rx="12" ry="6" fill="#d63a73"/><ellipse cx="94" cy="128" rx="12" ry="6" fill="url(#chr-shade)" stroke="${INK}" stroke-width="3"/>
      <rect x="40" y="30" width="80" height="94" rx="40" fill="#ff4f8b"/>
      <path d="M52 112q28 14 56 0" fill="none" stroke="#d63a73" stroke-width="5" stroke-linecap="round" opacity=".6"/>
      <rect x="40" y="30" width="80" height="94" rx="40" fill="url(#chr-shade)" stroke="${INK}" stroke-width="4"/>
      <rect x="56" y="48" width="48" height="58" rx="24" fill="none" stroke="#ff8fb5" stroke-width="3" opacity=".7"/>
      <path d="M52 52c0-9 6-14 13-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>
      <path class="lk-hook-front" d="M68 36v-10" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
      <path d="M68 37v-11" stroke="#ffc93c" stroke-width="6" stroke-linecap="round"/>
      ${face(FACE[m], { x: 80, y: 76, s: 1.35, dx: 12 })}
      <g class="lk-bow"><path d="M80 110l-15-8v16z" fill="#19d3c5"/><path d="M80 110l-15-8v16z" fill="url(#chr-shade)" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M80 110l15-8v16z" fill="#19d3c5"/><path d="M80 110l15-8v16z" fill="url(#chr-shade)" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="80" cy="110" r="4.2" fill="#19d3c5" stroke="${INK}" stroke-width="2.5"/><path d="M69 107l4 2M91 107l-4 2" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".6"/></g>
      ${m === 'thinking' ? `<path d="M100 54q8-6 14 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` : ''}
    </g>
  </svg>`;
}

// Speech-bubble + Linky combo. `side` puts the bubble left or right of Linky.
export function linkyHtml(mood, text, { cls = '', side = 'right' } = {}) {
  return `<div class="linky-wrap ${cls} side-${side}">
    <div class="linky-body">${linkySvg(mood)}</div>
    ${text ? `<div class="linky-bubble">${esc(text)}</div>` : ''}
  </div>`;
}

// Pick a quip deterministically from a seed so re-renders don't flicker.
export function quip(kind, seed = 0, vars = {}) {
  const list = QUIPS[kind] || [''];
  const q = list[Math.abs(Math.floor(seed)) % list.length];
  return q.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

export const QUIPS = {
  home: [
    'Oi oi! Pick a character and let\'s get linking.',
    'Four questions. One link. Zero mercy.',
    'I\'m Linky. I connect things. It\'s literally my whole personality.',
  ],
  lobby: [
    'Waiting for the gang… grab a snack.',
    'The more the merrier — share that QR code!',
    'Ooh, a full house is forming.',
    'Warm up those brain cells, people.',
    'Somebody\'s going to lose friendships tonight.',
  ],
  joined: [
    '{name} has entered the chat!',
    'Everyone say hi to {name}!',
    'Look who it is — {name}!',
    '{name} is here. Things just got serious.',
  ],
  cardIntro: [
    'Card {n}! Let\'s see what you\'ve got.',
    'Card {n} — {cat}. Ooh, spicy.',
    'Here comes card {n}. No pressure.',
    'Card {n}. Write your answers down, they\'re your clues!',
    'Ready? Card {n} is a corker.',
  ],
  clue: [
    'Psst… here\'s a little nudge.',
    'Ooh, this one\'s a cracker.',
    'Stuck? Let me help you out.',
    'Final clue incoming!',
    'Don\'t say I never give you anything.',
  ],
  correct: [
    '{name} nailed it!',
    'Get in, {name}!',
    'Big brain energy from {name}.',
    '{name} links it like a legend.',
  ],
  nobody: [
    'Nobody? Not one of you? Wow.',
    'That one stumped the lot of you!',
    'Tricky one, that. Next!',
    'Collective brain freeze, I see.',
  ],
  win: [
    '{name} is the Link Lord!',
    'All hail {name}, champion of connections!',
    '{name} wins! Somebody get them a trophy.',
  ],
};
