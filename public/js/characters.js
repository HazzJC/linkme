// The LinkMe cast: hand-drawn SVG characters with live moods.
// Every character shares one face system (eyes + mouth per mood) so a single
// set of CSS animations brings them all to life.

const INK = '#160d2e';
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
const S2 = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"`;

export const MOODS = ['idle', 'thinking', 'locked', 'shout', 'happy', 'wrong', 'out', 'winner', 'wave'];

/* ------------------------------------------------------------------ face */

function eyePair(mood, { dx = 12, r = 6, style = 'round' }) {
  const L = -dx;
  const R = dx;
  const glow = style === 'screen' ? '#5ef2ff' : INK;
  const line = (d) => `<path d="${d}" fill="none" stroke="${glow}" stroke-width="3.2" stroke-linecap="round"/>`;
  if (mood === 'happy' || mood === 'winner' || mood === 'wave') {
    return line(`M${L - 5} -3q5 -7 10 0`) + line(`M${R - 5} -3q5 -7 10 0`);
  }
  if (mood === 'wrong') {
    return [L, R].map((x) => line(`M${x - 4} -8l8 8M${x + 4} -8l-8 8`)).join('');
  }
  if (mood === 'out') {
    return line(`M${L - 5} -4q5 4 10 0`) + line(`M${R - 5} -4q5 4 10 0`)
      + `<path class="chr-tear" d="M${R + 1} 0q-3 5 0 7q3 -2 0 -7z" fill="#5ab0ff"/>`;
  }
  const big = mood === 'shout' ? 1.2 : 1;
  const [px, py] = mood === 'thinking' ? [2, -3] : [0.5, 0.5];
  const pr = mood === 'shout' ? 2.2 : 3;
  if (style === 'screen') {
    return [L, R].map((x) => `<rect class="chr-eye" x="${x - 4}" y="-9" width="8" height="${12 * big}" rx="3" fill="${glow}"/>`).join('');
  }
  if (style === 'alien') {
    return [L, R].map((x) => `<g class="chr-eye"><ellipse cx="${x}" cy="-4" rx="${8 * big}" ry="${10 * big}" fill="${INK}"/><circle cx="${x + 2 + px}" cy="${-8 + py}" r="2.6" fill="#fff"/></g>`).join('');
  }
  return [L, R].map((x) => `<g class="chr-eye"><ellipse cx="${x}" cy="-4" rx="${r * big}" ry="${(r + 1) * big}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + px}" cy="${-3 + py}" r="${pr}" fill="${INK}"/></g>`).join('');
}

function mouth(mood, { my = 10, style = 'round' }) {
  const col = style === 'screen' ? '#5ef2ff' : INK;
  const st = `fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
  const y = my;
  switch (mood) {
    case 'happy': case 'winner': case 'wave':
      return `<path d="M-9 ${y - 3}q9 13 18 0z" fill="${col}" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`
        + (style === 'screen' ? '' : `<path d="M-4 ${y + 2}q4 3 8 0" fill="#ff8fab"/>`);
    case 'shout':
      return `<ellipse cx="0" cy="${y}" rx="5" ry="6.5" fill="${col}"/>`;
    case 'thinking':
      return `<path d="M-6 ${y}q3 -2 6 0q3 2 6 0" ${st}/>`;
    case 'locked':
      return `<path d="M-7 ${y - 1}q8 6 14 -3" ${st}/>`;
    case 'wrong':
      return `<path d="M-9 ${y}l4.5 -3l4.5 3l4.5 -3l4.5 3" ${st}/>`;
    case 'out':
      return `<path d="M-7 ${y + 3}q7 -7 14 0" ${st}/>`;
    default:
      return `<path d="M-7 ${y - 2}q7 7 14 0" ${st}/>`;
  }
}

export function face(mood, { x = 60, y = 60, s = 1, dx, r, style, my, cheeks = true } = {}) {
  const blush = cheeks && !['wrong', 'out'].includes(mood) && style !== 'screen'
    ? `<ellipse cx="${-(dx || 12) - 8}" cy="6" rx="5" ry="3" fill="#ff6b9a" opacity=".45"/><ellipse cx="${(dx || 12) + 8}" cy="6" rx="5" ry="3" fill="#ff6b9a" opacity=".45"/>`
    : '';
  return `<g class="chr-face" transform="translate(${x} ${y}) scale(${s})">${blush}${eyePair(mood, { dx, r, style })}${mouth(mood, { my, style })}</g>`;
}

/* ------------------------------------------------------------------ cast */

export const CHARACTERS = [
  {
    id: 'spud', name: 'Spud', colour: '#d9a066', top: 10,
    tagline: 'Down-to-earth. Surprisingly well-read.', catchphrase: 'Mash it out!',
    body: () => `<path d="M62 22c-2-8 4-14 12-14-1 8-6 13-12 14z" fill="#7bd389" ${S2}/>
      <path d="M34 62C32 38 44 22 62 22s32 18 30 42-14 40-34 40-26-18-28-42z" fill="#d9a066" ${S}/>
      <circle cx="44" cy="46" r="2.6" fill="#a8743f"/><circle cx="46" cy="86" r="3" fill="#a8743f"/><circle cx="82" cy="42" r="2.2" fill="#a8743f"/><circle cx="80" cy="88" r="2.6" fill="#a8743f"/>`,
    face: { x: 62, y: 64 },
  },
  {
    id: 'hoot', name: 'Professor Hoot', colour: '#8d6cf0', top: 16,
    tagline: 'Knows a bit about everything. Won\'t shut up about it.', catchphrase: 'Hoo knew?',
    body: () => `<path d="M34 36l-6-18 18 10z" fill="#8d6cf0" ${S2}/><path d="M86 36l6-18-18 10z" fill="#8d6cf0" ${S2}/>
      <path d="M26 66c0-26 14-42 34-42s34 16 34 42-14 40-34 40-34-14-34-40z" fill="#8d6cf0" ${S}/>
      <ellipse cx="60" cy="86" rx="20" ry="15" fill="#d7c8ff"/><path d="M50 84q5 4 10 0q5 4 10 0" stroke="#8d6cf0" stroke-width="2" fill="none"/>
      <path d="M56 57h8l-4 6z" fill="#ffc93c" ${S2}/>`,
    front: () => `<circle cx="48" cy="48" r="10" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="72" cy="48" r="10" fill="none" stroke="${INK}" stroke-width="3"/><path d="M58 47h4" stroke="${INK}" stroke-width="3"/>`,
    face: { x: 60, y: 52, my: 16, r: 5.5 },
  },
  {
    id: 'pinch', name: 'Captain Pinch', colour: '#ff6b4a', top: 38,
    tagline: 'Salty sea dog. Walks sideways into every argument.', catchphrase: 'Shiver me timbers!',
    body: () => `<path d="M22 60c-12-4-16-18-8-26 4 6 10 6 12 2 6 6 6 18-4 24z" fill="#ff6b4a" ${S}/>
      <path d="M98 60c12-4 16-18 8-26-4 6-10 6-12 2-6 6-6 18 4 24z" fill="#ff6b4a" ${S}/>
      <path d="M30 86l-12 8M32 94l-10 10M90 86l12 8M88 94l10 10" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="60" cy="78" rx="34" ry="26" fill="#ff6b4a" ${S}/>`,
    front: () => `<path d="M44 52h32l-4-12H48z" fill="#16213e" ${S2}/><rect x="38" y="50" width="44" height="7" rx="3.5" fill="#16213e" ${S2}/><circle cx="60" cy="45" r="2.5" fill="#ffc93c"/>`,
    face: { x: 60, y: 76 },
  },
  {
    id: 'byte', name: 'Byte', colour: '#9ad1ff', top: 4,
    tagline: 'Runs on caffeine and cached trivia.', catchphrase: 'Beep boop, correct!',
    body: () => `<path d="M60 22v-10" stroke="${INK}" stroke-width="3"/><circle class="chr-bulb" cx="60" cy="10" r="5" fill="#ff4f8b" ${S2}/>
      <rect x="40" y="80" width="40" height="22" rx="8" fill="#7fb8e6" ${S}/><circle cx="52" cy="91" r="3" fill="#ffc93c"/><circle cx="62" cy="91" r="3" fill="#7bd389"/><circle cx="72" cy="91" r="3" fill="#ff4f8b"/>
      <circle cx="26" cy="50" r="5" fill="#c0c7d6" ${S2}/><circle cx="94" cy="50" r="5" fill="#c0c7d6" ${S2}/>
      <rect x="28" y="22" width="64" height="58" rx="16" fill="#9ad1ff" ${S}/><rect x="36" y="31" width="48" height="38" rx="10" fill="#16213e"/>`,
    face: { x: 60, y: 50, s: 0.85, style: 'screen', my: 11, cheeks: false },
  },
  {
    id: 'boo', name: 'Boo', colour: '#f4f1ff', top: 20,
    tagline: 'Spooky? Only at quiz night.', catchphrase: 'Boo-yah!',
    body: () => `<path d="M30 70c-8 2-10 8-8 12M90 70c8 2 10 8 8 12" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <path d="M28 102V58c0-22 14-36 32-36s32 14 32 36v44l-8-8-8 8-8-8-8 8-8-8-8 8-8-8z" fill="#f4f1ff" ${S}/>`,
    face: { x: 60, y: 58 },
  },
  {
    id: 'mochi', name: 'Mochi', colour: '#ffd1dc', top: 16,
    tagline: 'Sweet, squishy, secretly ruthless.', catchphrase: 'Purr-fect.',
    body: () => `<path d="M32 46l4-28 18 15z" fill="#ffe3ea" ${S2}/><path d="M88 46l-4-28-18 15z" fill="#ffe3ea" ${S2}/>
      <path d="M37 40l2-14 9 8z" fill="#ff9eb5"/><path d="M83 40l-2-14-9 8z" fill="#ff9eb5"/>
      <ellipse cx="60" cy="68" rx="36" ry="34" fill="#ffe3ea" ${S}/>
      <path d="M57 67h6l-3 3z" fill="#ff8fab"/>`,
    front: () => `<path d="M28 66h-12M29 73l-11 3M92 66h12M91 73l11 3" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
    face: { x: 60, y: 60, my: 14 },
  },
  {
    id: 'toastie', name: 'Toastie', colour: '#e8b86d', top: 20,
    tagline: 'Warm, golden and always on a roll.', catchphrase: 'Toast of the town!',
    body: () => `<path d="M30 52c-8-2-10-14-2-22 8-8 20-8 32-8s24 0 32 8c8 8 6 20-2 22v46c0 4-3 6-6 6H36c-3 0-6-2-6-6z" fill="#c98a3d" ${S}/>
      <path d="M36 54c-6-2-6-10 0-16 6-6 14-6 24-6s18 0 24 6c6 6 6 14 0 16v42H36z" fill="#f3d7a1"/>
      <rect x="50" y="38" width="20" height="12" rx="3" fill="#fff3a3" ${S2} transform="rotate(-6 60 44)"/>`,
    face: { x: 60, y: 72 },
  },
  {
    id: 'cosmo', name: 'Cosmo', colour: '#9be15d', top: 6,
    tagline: 'Came in peace. Stayed for the quiz.', catchphrase: 'Out of this world!',
    body: () => `<path d="M46 30l-8-16M74 30l8-16" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <circle class="chr-bulb" cx="37" cy="12" r="5" fill="#ff4f8b" ${S2}/><circle class="chr-bulb" cx="83" cy="12" r="5" fill="#ffc93c" ${S2}/>
      <path d="M24 56c0-22 16-32 36-32s36 10 36 32-16 46-36 46-36-24-36-46z" fill="#9be15d" ${S}/>`,
    face: { x: 60, y: 58, s: 1.1, style: 'alien', dx: 14, my: 16 },
  },
  {
    id: 'pip', name: 'Pip', colour: '#2b3a67', top: 20,
    tagline: 'Cool under pressure. Literally.', catchphrase: 'Ice one!',
    body: () => `<path d="M30 66c-8 6-10 18-6 22 4-2 6-8 8-12M90 66c8 6 10 18 6 22-4-2-6-8-8-12" fill="#2b3a67" ${S2}/>
      <path d="M48 104h10l-4 4h-8zM62 104h10l-2 4h-8z" fill="#ffa94d" ${S2}/>
      <path d="M30 70c0-30 12-48 30-48s30 18 30 48-12 34-30 34-30-6-30-34z" fill="#2b3a67" ${S}/>
      <path d="M40 72c0-20 9-30 20-30s20 10 20 30-9 28-20 28-20-8-20-28z" fill="#fff"/>
      <path d="M54 58h12l-6 6z" fill="#ffa94d" ${S2}/>`,
    face: { x: 60, y: 50, my: 18 },
  },
  {
    id: 'duke', name: 'Duke', colour: '#f4a259', top: 16,
    tagline: 'Royal blood. Tiny legs. Big brain.', catchphrase: 'Good boy points!',
    body: () => `<path d="M30 46l-6-28 22 16z" fill="#f4a259" ${S2}/><path d="M90 46l6-28-22 16z" fill="#f4a259" ${S2}/>
      <ellipse cx="60" cy="66" rx="36" ry="32" fill="#f4a259" ${S}/>
      <path d="M44 70c0-10 7-16 16-16s16 6 16 16-7 18-16 18-16-8-16-18z" fill="#fff4e6"/>
      <path d="M56 36c2 8 2 14 4 18 2-4 2-10 4-18z" fill="#fff4e6"/>
      <ellipse cx="60" cy="67" rx="5" ry="3.5" fill="${INK}"/>`,
    face: { x: 60, y: 58, my: 18 },
  },
  {
    id: 'fizz', name: 'Fizz', colour: '#ff4f8b', top: 12,
    tagline: 'Bubbly. Possibly over-caffeinated.', catchphrase: 'Pop off!',
    body: () => `<rect x="34" y="20" width="52" height="84" rx="10" fill="#ff4f8b" ${S}/>
      <path d="M34 40c18 8 34-8 52 0v10c-18-8-34 8-52 0z" fill="#ffc93c"/>
      <rect x="34" y="20" width="52" height="12" rx="6" fill="#d9dde8" ${S2}/><rect x="34" y="92" width="52" height="12" rx="6" fill="#d9dde8" ${S2}/>
      <path d="M56 14h10v7H56z" fill="#c0c7d6" ${S2}/>`,
    front: () => `<circle class="chr-fizz" cx="44" cy="76" r="2.5" fill="#fff" opacity=".7"/><circle class="chr-fizz" cx="76" cy="82" r="2" fill="#fff" opacity=".7" style="animation-delay:-.6s"/><circle class="chr-fizz" cx="70" cy="70" r="1.6" fill="#fff" opacity=".7" style="animation-delay:-1.1s"/>`,
    face: { x: 60, y: 66 },
  },
  {
    id: 'moo', name: 'Moo', colour: '#ffffff', top: 14,
    tagline: 'Chews over every question. Twice.', catchphrase: 'Udderly brilliant!',
    body: () => `<path d="M36 34c-8-4-10-14-4-18 0 8 6 12 10 12zM84 34c8-4 10-14 4-18 0 8-6 12-10 12z" fill="#fff3c4" ${S2}/>
      <ellipse cx="26" cy="48" rx="10" ry="6" fill="#fff" ${S2} transform="rotate(-20 26 48)"/><ellipse cx="94" cy="48" rx="10" ry="6" fill="#fff" ${S2} transform="rotate(20 94 48)"/>
      <path d="M30 56c0-20 12-30 30-30s30 10 30 30-10 48-30 48-30-28-30-48z" fill="#fff" ${S}/>
      <path d="M36 40c6-6 14-4 14 4s-10 10-14 6z" fill="${INK}"/><path d="M76 34c8 0 10 10 4 14s-10-6-4-14z" fill="${INK}"/>
      <ellipse cx="60" cy="86" rx="20" ry="13" fill="#ffb3c6" ${S2}/><ellipse cx="53" cy="84" rx="2.5" ry="3.5" fill="${INK}"/><ellipse cx="67" cy="84" rx="2.5" ry="3.5" fill="${INK}"/>`,
    face: { x: 60, y: 58, my: 36 },
  },
  {
    id: 'rexy', name: 'Rexy', colour: '#43c59e', top: 18,
    tagline: 'Tiny arms, enormous ambition.', catchphrase: 'RAWR means yes!',
    body: () => `<path d="M86 88c14 2 24-6 28-14-8 2-16 2-24 0z" fill="#43c59e" ${S}/>
      <path d="M40 30l6-10 6 8 6-10 6 8 6-8 4 10" fill="#2a9d8f" ${S2}/>
      <path d="M30 60c0-22 14-34 32-34s28 12 28 30v16c0 18-12 32-30 32S30 90 30 74z" fill="#43c59e" ${S}/>
      <path d="M44 82c0-8 8-12 16-12s16 4 16 12-6 20-16 20-16-10-16-20z" fill="#bff0d8"/>`,
    front: () => `<path d="M40 76c-6 0-8 4-6 6M80 76c6 0 8 4 6 6" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    face: { x: 60, y: 52 },
  },
  {
    id: 'ziggy', name: 'Ziggy', colour: '#7bd389', top: 22,
    tagline: 'Leaps to conclusions. Usually right.', catchphrase: 'Ribbit-ing stuff!',
    body: () => `<circle cx="42" cy="42" r="14" fill="#7bd389" ${S}/><circle cx="78" cy="42" r="14" fill="#7bd389" ${S}/>
      <ellipse cx="60" cy="74" rx="40" ry="30" fill="#7bd389" ${S}/>
      <ellipse cx="60" cy="84" rx="24" ry="16" fill="#c9f2cf"/>`,
    face: { x: 60, y: 44, dx: 18, r: 7, my: 26 },
  },
  {
    id: 'pebble', name: 'Pebble', colour: '#a5a9b4', top: 26,
    tagline: 'Solid. Dependable. Hard to crack.', catchphrase: 'Rock on!',
    body: () => `<path d="M22 94c-4-18 6-36 18-46 10-8 22-20 36-14 14 6 22 20 24 36 2 14-2 26-14 28H32c-6 0-9-2-10-4z" fill="#a5a9b4" ${S}/>
      <path d="M78 42l-4 8 6 4" stroke="#7b808c" stroke-width="2" fill="none"/>
      <path d="M50 34c4-6 12-6 16-2" stroke="#7bd389" stroke-width="5" stroke-linecap="round" fill="none"/>`,
    face: { x: 60, y: 70 },
  },
  {
    id: 'waffles', name: 'Waffles', colour: '#a47148', top: 22,
    tagline: 'Big hugs, bigger guesses.', catchphrase: 'Bear with me!',
    body: () => `<circle cx="34" cy="38" r="11" fill="#a47148" ${S}/><circle cx="34" cy="38" r="5" fill="#e6b98a"/>
      <circle cx="86" cy="38" r="11" fill="#a47148" ${S}/><circle cx="86" cy="38" r="5" fill="#e6b98a"/>
      <ellipse cx="60" cy="68" rx="36" ry="34" fill="#a47148" ${S}/>
      <ellipse cx="60" cy="78" rx="16" ry="12" fill="#e6b98a"/><ellipse cx="60" cy="72" rx="5" ry="3.5" fill="${INK}"/>`,
    face: { x: 60, y: 60, my: 20 },
  },
  {
    id: 'nova', name: 'Nova', colour: '#e0b3ff', top: 2,
    tagline: 'Magical, sparkly and fiercely competitive.', catchphrase: 'Hold my horn!',
    body: () => `<path d="M32 46c-8-12-2-28 14-32 4 10 2 20-4 26z" fill="#ff8fd1" ${S2}/>
      <path d="M30 60c-12-2-18-12-14-24 9 2 15 9 15 18z" fill="#8f6bff" ${S2}/>
      <path d="M54 28l6-24 6 24z" fill="#ffd166" ${S2}/><path d="M56 22l8-3M57 15l6-2" stroke="${INK}" stroke-width="1.6"/>
      <path d="M80 36l8-13 2 17z" fill="#f3e8ff" ${S2}/>
      <ellipse cx="62" cy="66" rx="34" ry="34" fill="#f3e8ff" ${S}/>`,
    face: { x: 62, y: 64 },
  },
  {
    id: 'sprout', name: 'Sprout', colour: '#e07a5f', top: 16,
    tagline: 'Small but growing on you.', catchphrase: 'Leaf it to me!',
    body: () => `<path d="M60 58V36" stroke="#2a9d8f" stroke-width="4" stroke-linecap="round"/>
      <path d="M60 42c-4-12-16-16-24-12 4 10 14 14 24 12z" fill="#7bd389" ${S2}/>
      <path d="M60 36c4-12 16-18 26-14-4 10-16 16-26 14z" fill="#7bd389" ${S2}/>
      <path d="M32 62h56l-6 40c0 3-3 5-6 5H44c-3 0-6-2-6-5z" fill="#e07a5f" ${S}/>
      <rect x="28" y="56" width="64" height="12" rx="4" fill="#f29479" ${S}/>`,
    face: { x: 60, y: 84, s: 0.9 },
  },
  {
    id: 'nugget', name: 'Nugget', colour: '#f6b93b', top: 28,
    tagline: 'Golden, crispy, top of the class.', catchphrase: 'Nugget of wisdom!',
    body: () => `<path d="M28 70c-4-18 8-34 22-36 8-8 22-6 30 2 12 2 18 14 16 26 6 10 0 26-12 30-8 10-24 10-34 4-14 0-22-12-22-26z" fill="#f6b93b" ${S}/>
      <circle cx="38" cy="58" r="2" fill="#d68910"/><circle cx="84" cy="52" r="2.4" fill="#d68910"/><circle cx="42" cy="90" r="2.2" fill="#d68910"/><circle cx="82" cy="88" r="2" fill="#d68910"/>`,
    front: () => `<rect x="39" y="54" width="18" height="15" rx="3" fill="none" stroke="${INK}" stroke-width="3"/><rect x="63" y="54" width="18" height="15" rx="3" fill="none" stroke="${INK}" stroke-width="3"/><path d="M57 60h6" stroke="${INK}" stroke-width="3"/>`,
    face: { x: 60, y: 66, r: 5 },
  },
  {
    id: 'sushi', name: 'Sushi', colour: '#ff8c69', top: 36,
    tagline: 'Raw talent. Rolls with the punches.', catchphrase: 'Fresh catch!',
    body: () => `<rect x="22" y="58" width="76" height="40" rx="18" fill="#fffaf0" ${S}/>
      <path d="M18 62c4-16 22-24 42-24s40 6 44 22c-10 6-26 8-44 8s-34 0-42-6z" fill="#ff8c69" ${S}/>
      <path d="M40 44l6 16M58 40l4 20M76 42l2 18" stroke="#ffd3c2" stroke-width="3" stroke-linecap="round"/>
      <rect x="82" y="44" width="12" height="54" fill="#1b4332" ${S2}/>`,
    face: { x: 54, y: 80, s: 0.85 },
  },
];

export const CHAR_BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));
export const CHAR_IDS = CHARACTERS.map((c) => c.id);

export function charFor(id, fallbackSeed = '') {
  if (CHAR_BY_ID.has(id)) return CHAR_BY_ID.get(id);
  let h = 0;
  for (const ch of String(fallbackSeed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return CHARACTERS[h % CHARACTERS.length];
}

/* ------------------------------------------------------------ mood extras */

function extras(mood, top) {
  const t = Math.max(4, top);
  switch (mood) {
    case 'happy':
      return `<g class="chr-sparkles">${[[18, t + 10], [100, t + 4], [12, 70], [108, 66]].map(([x, y], i) => `<path class="chr-spark" style="animation-delay:${i * 0.15}s" d="M${x} ${y - 6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#ffd166" stroke="${INK}" stroke-width="1.2"/>`).join('')}</g>`;
    case 'winner':
      return `<g class="chr-crown"><path d="M44 ${t - 2}l4-14 7 8 5-12 5 12 7-8 4 14z" fill="#ffd166" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="60" cy="${t - 8}" r="2" fill="#ff4f8b"/></g>`
        + extras('happy', top);
    case 'out':
      return `<g class="chr-cloud"><path d="M40 ${t - 2}c-8 0-10-10-2-12 0-8 12-10 16-4 4-6 16-4 16 4 8 2 6 12-2 12z" fill="#b9bfd0" stroke="${INK}" stroke-width="2.5"/>
        <path class="chr-drop" d="M48 ${t + 4}v6M60 ${t + 4}v6M72 ${t + 4}v6" stroke="#5ab0ff" stroke-width="3" stroke-linecap="round"/></g>`;
    case 'wrong':
      return `<g class="chr-dizzy" style="transform-origin:60px ${t + 4}px">${[0, 120, 240].map((a) => `<path transform="rotate(${a} 60 ${t + 4}) translate(0 -14)" d="M60 ${t - 2}l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z" fill="#ffd166" stroke="${INK}" stroke-width="1"/>`).join('')}</g>`;
    case 'thinking':
      return `<g class="chr-think"><circle cx="96" cy="${t + 6}" r="3" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="104" cy="${t - 4}" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="104" y="${t - 1}" text-anchor="middle" font-size="7" font-weight="800" fill="${INK}">?</text></g>`;
    case 'locked':
      return `<g class="chr-lockbadge"><circle cx="98" cy="94" r="11" fill="#2ee27a" stroke="${INK}" stroke-width="2.5"/><path d="M93 94l4 4 7-8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    case 'shout':
      return `<g class="chr-burst"><path d="M14 40l10 6M10 60h12M14 80l10-6M106 40l-10 6M110 60H98M106 80l-10-6" stroke="#ff4f8b" stroke-width="4" stroke-linecap="round"/></g>`;
    default:
      return '';
  }
}

/* ------------------------------------------------------------------ render */

export function charSvg(id, mood = 'idle', { seed = '', title = true } = {}) {
  const c = charFor(id, seed);
  const m = MOODS.includes(mood) ? mood : 'idle';
  const label = title ? `<title>${c.name}</title>` : '';
  // Deterministic per player so re-renders produce identical markup (no DOM churn)
  // while different players still bob out of sync.
  let h = 7;
  for (const ch of `${seed}${c.id}`) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  const delay = `${(-(h % 300) / 100).toFixed(2)}s`;
  return `<svg class="chr chr-${c.id} mood-${m}" viewBox="0 0 120 120" role="img" aria-label="${c.name}" style="--d:${delay}">${label}
    <ellipse class="chr-shadow" cx="60" cy="110" rx="30" ry="5" fill="${INK}" opacity=".22"/>
    <g class="chr-rig"><g class="chr-body">${c.body(m)}${face(m, c.face)}${c.front ? c.front(m) : ''}</g></g>
    ${extras(m, c.top)}
  </svg>`;
}
