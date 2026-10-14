// The LinkMe cast: hand-drawn SVG characters with live moods.
// Every character shares one face system (eyes + mouth per mood) so a single
// set of CSS animations brings them all to life. Body parts are drawn with
// `part()`, which layers a flat fill, soft top-left lighting and an ink outline.

const INK = '#160d2e';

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
    return [L, R].map((x) => `<g class="chr-eye"><ellipse cx="${x}" cy="-4" rx="${8 * big}" ry="${10 * big}" fill="${INK}"/><circle cx="${x + 2 + px}" cy="${-8 + py}" r="2.6" fill="#fff"/><circle cx="${x - 3}" cy="${1}" r="1.2" fill="#fff" opacity=".7"/></g>`).join('');
  }
  return [L, R].map((x) => `<g class="chr-eye"><ellipse cx="${x}" cy="-4" rx="${r * big}" ry="${(r + 1) * big}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + px}" cy="${-3 + py}" r="${pr}" fill="${INK}"/><circle cx="${x + px + 1.1}" cy="${-4.4 + py}" r="1" fill="#fff"/></g>`).join('');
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

/* --------------------------------------------------------------- drawing kit */

// Shared paint servers, injected once into the page. Gradients use
// objectBoundingBox units so one definition shades any shape: a highlight
// up and to the left, deepening towards the lower-right edge.
const DEFS = `<svg id="chr-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>
  <radialGradient id="chr-shade" cx=".38" cy=".3" r=".8" fx=".33" fy=".22">
    <stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".6" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".36"/>
  </radialGradient>
  <radialGradient id="chr-shade-soft" cx=".38" cy=".3" r=".8" fx=".33" fy=".22">
    <stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".65" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".24"/>
  </radialGradient>
</defs></svg>`;

export function ensureCharDefs() {
  if (typeof document === 'undefined' || !document.body || document.getElementById('chr-defs')) return;
  document.body.insertAdjacentHTML('afterbegin', DEFS);
}
ensureCharDefs();

const E = (cx, cy, rx, ry = rx) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
const R = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const STAR = (cx, cy, o, i = o * 0.45) => {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = (Math.PI / 5) * k - Math.PI / 2;
    const rr = k % 2 ? i : o;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${pts.join('L')}z`;
};

// A shaded body part: flat fill → interior details → lighting → ink outline.
function part(d, fill, { sw = 3, soft = false, inner = '', line = true } = {}) {
  return `<path d="${d}" fill="${fill}"/>${inner}<path d="${d}" fill="url(#chr-shade${soft ? '-soft' : ''})"/>`
    + (line ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>` : '');
}
const flat = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
const ln = (d, col = INK, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const gloss = (d, w = 3.5) => `<path class="chr-gloss" d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity=".55"/>`;
// A chunky limb: ink outline with a coloured core.
const limb = (d, col, w = 6) => ln(d, INK, w + 5) + ln(d, col, w);
const dots = (list, fill) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
const pair = (fn, xs) => xs.map(fn).join('');

/* ------------------------------------------------------------------ cast */

export const CHARACTERS = [
  {
    id: 'spud', name: 'Spud', colour: '#d9a066', top: 10,
    tagline: 'Down-to-earth. Surprisingly well-read.', catchphrase: 'Mash it out!',
    body: () => pair((x) => part(E(x, 104, 9, 4.5), '#b9824a', { sw: 2.5, soft: true }), [48, 75])
      + limb('M37 72c-8 2-12 8-12 14', '#d9a066') + limb('M89 70c8 1 12 7 12 13', '#d9a066')
      + part('M60 23c-6-7-15-7-19-2 6 4 13 5 19 2z', '#5dbb6c', { sw: 2.5, soft: true })
      + part('M62 22c-2-8 4-14 12-14-1 8-6 13-12 14z', '#7bd389', { sw: 2.5, soft: true })
      + part('M34 62C32 38 44 22 62 22s32 18 30 42-14 40-34 40-26-18-28-42z', '#d9a066', {
        inner: dots([[44, 46, 2.6], [47, 87, 3], [83, 42, 2.2], [80, 89, 2.6], [88, 66, 1.8]], '#a8743f')
          + ln('M40 43q4-3 8 0M43 84q4-3 8 0M77 86q3-3 6 0', '#a8743f', 1.8)
          + flat(E(77, 74, 6, 3.5), '#c48a50', ' opacity=".7"') + flat(E(42, 72, 4, 2.5), '#c48a50', ' opacity=".7"'),
      })
      + gloss('M43 40q5-10 15-13'),
    face: { x: 62, y: 64 },
  },
  {
    id: 'hoot', name: 'Professor Hoot', colour: '#8d6cf0', top: 16,
    tagline: 'Knows a bit about everything. Won\'t shut up about it.', catchphrase: 'Hoo knew?',
    body: () => part('M31 58c-12 6-14 28-2 40 4-12 4-28 2-40z', '#6f4fd6', { sw: 2.5, soft: true })
      + part('M89 58c12 6 14 28 2 40-4-12-4-28-2-40z', '#6f4fd6', { sw: 2.5, soft: true })
      + pair((x) => part(`M${x - 6} 104c0-3 3-4 6-4s6 1 6 4l-2 4-2-3-2 3-2-3-2 3z`, '#ffc93c', { sw: 2.2, soft: true }), [51, 69])
      + part('M26 66c0-26 14-42 34-42s34 16 34 42-14 40-34 40-34-14-34-40z', '#8d6cf0', {
        inner: flat(E(48, 49, 13, 12), '#a991ff') + flat(E(72, 49, 13, 12), '#a991ff')
          + part(E(60, 87, 20, 15), '#d7c8ff', { soft: true, line: false })
          + ln('M45 81q3.75 4 7.5 0q3.75 4 7.5 0q3.75 4 7.5 0q3.75 4 7.5 0M49 89q3.7 4 7.3 0q3.7 4 7.3 0q3.7 4 7.3 0M53 96.5q3.5 3.5 7 0q3.5 3.5 7 0', '#a48cf5', 1.8)
          + ln('M30 70q4 8 3 16M90 70q-4 8-3 16', '#7a5ae0', 2),
      })
      + part('M56 57h8l-4 7z', '#ffc93c', { sw: 2.5, soft: true })
      + part('M44 22v8q16 6 32 0v-8z', '#2a1f4a', { sw: 2.5 })
      + part('M28 18l32-11 32 11-32 11z', '#2a1f4a', { sw: 2.5 })
      + ln('M60 18l19 3v11', '#ffc93c', 2.4) + part(E(79, 34, 2.8), '#ffc93c', { sw: 1.8, soft: true })
      + gloss('M34 52q3-12 13-18'),
    front: () => `<circle cx="48" cy="48" r="10" fill="#fff" fill-opacity=".12" stroke="${INK}" stroke-width="3"/><circle cx="72" cy="48" r="10" fill="#fff" fill-opacity=".12" stroke="${INK}" stroke-width="3"/>`
      + ln('M58 47h4') + ln('M42 43q3-3 7-3M66 43q3-3 7-3', '#fff', 1.8, ' opacity=".8"'),
    face: { x: 60, y: 52, my: 16, r: 5.5 },
  },
  {
    id: 'pinch', name: 'Captain Pinch', colour: '#ff6b4a', top: 38,
    tagline: 'Salty sea dog. Walks sideways into every argument.', catchphrase: 'Shiver me timbers!',
    body: () => limb('M31 86l-13 7M33 95l-11 10M89 86l13 7M87 95l11 10', '#ff6b4a', 4)
      + limb('M32 70l-10-8M88 70l10-8', '#ff6b4a', 5)
      + part('M22 60c-12-4-16-18-8-26 4 6 10 6 12 2 6 6 6 18-4 24z', '#ff6b4a', { inner: ln('M14 46q4 6 10 6', '#ff9a7d', 2) })
      + part('M98 60c12-4 16-18 8-26-4 6-10 6-12 2-6 6-6 18 4 24z', '#ff6b4a', { inner: ln('M106 46q-4 6-10 6', '#ff9a7d', 2) })
      + part(E(60, 78, 34, 26), '#ff6b4a', {
        inner: flat('M34 88q26 14 52 0q-6 13-26 14t-26-14z', '#ff9a7d')
          + dots([[38, 70, 3], [82, 66, 2.5], [88, 79, 2], [33, 80, 1.8]], '#ff9a7d'),
      })
      + gloss('M36 66q6-10 18-12'),
    front: () => part('M44 52h32l-4-12H48z', '#16213e', { sw: 2.5 })
      + part(R(38, 50, 44, 7, 3.5), '#16213e', { sw: 2.5 })
      + part('M75 42c5-8 13-9 18-7-6 2-10 6-13 10z', '#ffc93c', { sw: 2 })
      + `<circle cx="60" cy="45" r="3" fill="#fff"/>` + dots([[58.9, 44.6, 0.8], [61.1, 44.6, 0.8]], '#16213e'),
    face: { x: 60, y: 76 },
  },
  {
    id: 'byte', name: 'Byte', colour: '#9ad1ff', top: 4,
    tagline: 'Runs on caffeine and cached trivia.', catchphrase: 'Beep boop, correct!',
    body: () => ln('M60 22v-10', INK, 3) + `<circle class="chr-bulb" cx="60" cy="10" r="5" fill="#ff4f8b" stroke="${INK}" stroke-width="2.5"/>`
      + limb('M31 58c-8 6-10 16-6 24M89 58c8 6 10 16 6 24', '#c0c7d6', 4)
      + pair((x) => part(E(x, 84, 5.5), '#9ad1ff', { sw: 2.5, soft: true }), [25, 95])
      + pair((x) => part(R(x, 100, 14, 7, 3.5), '#c0c7d6', { sw: 2.5, soft: true }), [43, 63])
      + part(R(40, 78, 40, 24, 8), '#7fb8e6', {
        inner: dots([[51, 87, 3], [60, 87, 3], [69, 87, 3]], '#16213e') + dots([[51, 87, 2.2]], '#ffc93c') + dots([[60, 87, 2.2]], '#7bd389') + dots([[69, 87, 2.2]], '#ff4f8b')
          + ln('M47 95h26', '#5b93c4', 2),
      })
      + pair((x) => part(E(x, 50, 5), '#c0c7d6', { sw: 2.5, soft: true }), [26, 94])
      + part(R(28, 22, 64, 58, 16), '#9ad1ff', {
        inner: dots([[35, 28, 1.8], [85, 28, 1.8], [35, 74, 1.8], [85, 74, 1.8]], '#5b93c4')
          + flat(R(36, 31, 48, 38, 10), '#16213e') + flat('M42 35h11l-9 14h-5z', '#fff', ' opacity=".1"'),
      })
      + gloss('M33 42q0-10 9-13'),
    face: { x: 60, y: 50, s: 0.85, style: 'screen', my: 11, cheeks: false },
  },
  {
    id: 'boo', name: 'Boo', colour: '#f4f1ff', top: 20,
    tagline: 'Spooky? Only at quiz night.', catchphrase: 'Boo-yah!',
    body: () => limb('M30 70c-8 2-10 8-8 12M90 70c8 2 10 8 8 12', '#f4f1ff', 5)
      + part('M28 102V58c0-22 14-36 32-36s32 14 32 36v44l-8-8-8 8-8-8-8 8-8-8-8 8-8-8z', '#f4f1ff', {
        inner: flat('M28 88q16 7 32 0t32 0v14l-8-8-8 8-8-8-8 8-8-8-8 8-8-8-8 8z', '#e0d9ff'),
      })
      + part('M76 26l-10-7v14z', '#ff4f8b', { sw: 2 }) + part('M76 26l10-7v14z', '#ff4f8b', { sw: 2 }) + part(E(76, 26, 3.2), '#ff4f8b', { sw: 2 })
      + gloss('M36 52q2-15 14-21'),
    face: { x: 60, y: 58 },
  },
  {
    id: 'mochi', name: 'Mochi', colour: '#ffd1dc', top: 16,
    tagline: 'Sweet, squishy, secretly ruthless.', catchphrase: 'Purr-fect.',
    body: () => part('M86 94c16 0 24-12 18-26-1 9-8 16-17 16z', '#ffe3ea', { sw: 2.5, inner: flat('M104 70c2 4 2 8 0 11-2-2-3-5-2-9z', '#ffb3c6') })
      + part('M32 46l4-28 18 15z', '#ffe3ea', { sw: 2.5, inner: flat('M37 40l2-14 9 8z', '#ff9eb5') })
      + part('M88 46l-4-28-18 15z', '#ffe3ea', { sw: 2.5, inner: flat('M83 40l-2-14-9 8z', '#ff9eb5') })
      + part(E(60, 68, 36, 34), '#ffe3ea', {
        inner: ln('M54 37l2 7M60 35v8M66 37l-2 7', '#ffb3c6', 3)
          + flat('M57 67h6l-3 3z', '#ff8fab')
          + ln('M34 86q26 12 52 0', '#ff4f8b', 6),
      })
      + gloss('M33 56q3-14 17-19'),
    front: () => ln('M28 66h-12M29 73l-11 3M92 66h12M91 73l11 3', INK, 2)
      + part(E(60, 95, 4.5), '#ffc93c', { sw: 2 }) + ln('M57.5 96.5h5', INK, 1.4)
      + pair((x) => part(E(x, 102, 9, 6), '#ffe3ea', { sw: 2.5, soft: true, inner: ln(`M${x - 3} 100v3M${x + 3} 100v3`, '#e8a5b5', 1.6) }), [42, 78]),
    face: { x: 60, y: 60, my: 14 },
  },
  {
    id: 'toastie', name: 'Toastie', colour: '#e8b86d', top: 20,
    tagline: 'Warm, golden and always on a roll.', catchphrase: 'Toast of the town!',
    body: () => pair((x) => part(E(x, 105, 8, 4), '#9c6a2c', { sw: 2.5, soft: true }), [46, 74])
      + limb('M31 72c-8 2-12 8-12 14M89 72c8 2 12 8 12 14', '#c98a3d', 5)
      + part('M30 52c-8-2-10-14-2-22 8-8 20-8 32-8s24 0 32 8c8 8 6 20-2 22v46c0 4-3 6-6 6H36c-3 0-6-2-6-6z', '#c98a3d', {
        inner: flat('M36 54c-6-2-6-10 0-16 6-6 14-6 24-6s18 0 24 6c6 6 6 14 0 16v42H36z', '#f3d7a1')
          + dots([[44, 62, 2], [79, 58, 1.6], [45, 92, 2.2], [77, 90, 1.8], [67, 97, 1.5], [41, 78, 1.3]], '#ddb370')
          + ln('M44 70l6-6M70 64l6-6M66 92l6-6', '#e6c089', 2, ' opacity=".7"'),
      })
      + flat('M58 47c0 6 2 10 4 10s3-5 3-10z', '#fff3a3', ` stroke="${INK}" stroke-width="2"`)
      + `<g transform="rotate(-6 60 44)">${part(R(50, 38, 20, 12, 3), '#fff3a3', { sw: 2.5, soft: true })}</g>`
      + gloss('M36 34q8-8 20-9')
      + dots([[29, 107, 1.7], [93, 106, 1.5], [97, 108, 1]], '#c98a3d'),
    face: { x: 60, y: 72 },
  },
  {
    id: 'cosmo', name: 'Cosmo', colour: '#9be15d', top: 6,
    tagline: 'Came in peace. Stayed for the quiz.', catchphrase: 'Out of this world!',
    body: () => ln('M46 30l-8-16M74 30l8-16', INK, 3)
      + `<circle class="chr-bulb" cx="37" cy="12" r="5" fill="#ff4f8b" stroke="${INK}" stroke-width="2.5"/><circle class="chr-bulb" cx="83" cy="12" r="5" fill="#ffc93c" stroke="${INK}" stroke-width="2.5"/>`
      + limb('M30 76c-8 4-11 12-9 18M90 76c8 4 11 12 9 18', '#9be15d', 5)
      + part('M24 56c0-22 16-32 36-32s36 10 36 32-16 46-36 46-36-24-36-46z', '#9be15d', {
        inner: dots([[31, 50, 3.5], [89, 48, 4], [76, 31, 3], [45, 30, 2.4], [84, 62, 2]], '#c3f08f')
          + flat('M38 86q22 8 44 0v6q-22 8-44 0z', '#8f6bff')
          + part(STAR(60, 92, 5.5), '#ffd166', { sw: 1.6, soft: true }),
      })
      + gloss('M31 46q4-14 18-18'),
    face: { x: 60, y: 58, s: 1.1, style: 'alien', dx: 14, my: 16 },
  },
  {
    id: 'pip', name: 'Pip', colour: '#2b3a67', top: 20,
    tagline: 'Cool under pressure. Literally.', catchphrase: 'Ice one!',
    body: () => part('M31 66c-8 6-10 18-6 22 4-2 6-8 8-12z', '#2b3a67', { sw: 2.5 })
      + part('M89 66c8 6 10 18 6 22-4-2-6-8-8-12z', '#2b3a67', { sw: 2.5 })
      + part('M47 103h11l-4 5h-9zM62 103h11l-2 5h-9z', '#ffa94d', { sw: 2.5, soft: true })
      + part('M30 70c0-30 12-48 30-48s30 18 30 48-12 34-30 34-30-6-30-34z', '#2b3a67', {
        inner: flat('M40 72c0-20 9-30 20-30s20 10 20 30-9 28-20 28-20-8-20-28z', '#fff'),
      })
      + part('M54 58h12l-6 6z', '#ffa94d', { sw: 2.5, soft: true })
      + part('M69 80l4 19 9-3-5-15z', '#ff4f8b', { sw: 2.5, inner: ln('M73 88l6-2', '#ffd1e0', 2.5) })
      + part('M35 74q25 10 50 0l1 9q-26 11-52 0z', '#ff4f8b', { sw: 2.5, inner: ln('M46 79v7M60 81v7M74 79v7', '#ffd1e0', 3) })
      + gloss('M38 52q2-16 14-23'),
    face: { x: 60, y: 50, my: 18 },
  },
  {
    id: 'duke', name: 'Duke', colour: '#f4a259', top: 16,
    tagline: 'Royal blood. Tiny legs. Big brain.', catchphrase: 'Good boy points!',
    body: () => part('M30 46l-6-28 22 16z', '#f4a259', { sw: 2.5, inner: flat('M32 41l-3-16 12 10z', '#ffb3a1') })
      + part('M90 46l6-28-22 16z', '#f4a259', { sw: 2.5, inner: flat('M88 41l3-16-12 10z', '#ffb3a1') })
      + part(E(60, 66, 36, 32), '#f4a259', {
        inner: ln('M38 87q22 10 44 0', '#4cc3ff', 5)
          + flat('M44 70c0-10 7-16 16-16s16 6 16 16-7 18-16 18-16-8-16-18z', '#fff4e6')
          + flat('M56 36c2 8 2 14 4 18 2-4 2-10 4-18z', '#fff4e6')
          + flat(E(60, 67, 5, 3.5), INK) + dots([[58.4, 65.8, 1.2]], '#fff'),
      })
      + gloss('M31 56q4-14 16-18'),
    front: () => part(E(60, 96, 4.5), '#ffc93c', { sw: 2 }) + part(STAR(60, 96, 2.4), '#fff3a3', { line: false })
      + pair((x) => part(E(x, 100, 9, 6), '#fff4e6', { sw: 2.5, soft: true, inner: ln(`M${x - 3} 98v3M${x + 3} 98v3`, '#e4cfb4', 1.6) }), [40, 80]),
    face: { x: 60, y: 58, my: 18 },
  },
  {
    id: 'fizz', name: 'Fizz', colour: '#ff4f8b', top: 12,
    tagline: 'Bubbly. Possibly over-caffeinated.', catchphrase: 'Pop off!',
    body: () => pair((x) => part(E(x, 107, 8, 4), '#4cc3ff', { sw: 2.5, soft: true }), [47, 73])
      + limb('M35 64c-8 2-12 8-12 14M85 64c8 2 12 8 12 14', '#ff4f8b', 5)
      + part(R(54, 12, 12, 9, 3), '#c0c7d6', { sw: 2.5, soft: true, inner: flat(E(60, 16, 2.6, 1.8), INK) })
      + part(R(34, 20, 52, 84, 10), '#ff4f8b', {
        inner: flat('M34 40c18 8 34-8 52 0v10c-18-8-34 8-52 0z', '#ffc93c')
          + flat(R(40, 34, 6, 54, 3), '#fff', ' opacity=".28"')
          + dots([[78, 58, 1.6], [74, 64, 1.1], [80, 86, 1.4]], '#fff'),
      })
      + part(R(34, 20, 52, 12, 6), '#d9dde8', { sw: 2.5, soft: true, inner: ln('M41 26h38', '#b7bccb', 1.5) })
      + part(R(34, 92, 52, 12, 6), '#d9dde8', { sw: 2.5, soft: true, inner: ln('M41 98h38', '#b7bccb', 1.5) }),
    front: () => `<circle class="chr-fizz" cx="44" cy="76" r="2.5" fill="#fff" opacity=".7"/><circle class="chr-fizz" cx="76" cy="82" r="2" fill="#fff" opacity=".7" style="animation-delay:-.6s"/><circle class="chr-fizz" cx="70" cy="70" r="1.6" fill="#fff" opacity=".7" style="animation-delay:-1.1s"/>`,
    face: { x: 60, y: 66 },
  },
  {
    id: 'moo', name: 'Moo', colour: '#ffffff', top: 14,
    tagline: 'Chews over every question. Twice.', catchphrase: 'Udderly brilliant!',
    body: () => part('M36 34c-8-4-10-14-4-18 0 8 6 12 10 12z', '#fff3c4', { sw: 2.5, soft: true })
      + part('M84 34c8-4 10-14 4-18 0 8-6 12-10 12z', '#fff3c4', { sw: 2.5, soft: true })
      + `<g transform="rotate(-20 26 48)">${part(E(26, 48, 10, 6), '#fff', { sw: 2.5, soft: true, inner: flat(E(27, 48, 6, 3), '#ffc2d1') })}</g>`
      + `<g transform="rotate(20 94 48)">${part(E(94, 48, 10, 6), '#fff', { sw: 2.5, soft: true, inner: flat(E(93, 48, 6, 3), '#ffc2d1') })}</g>`
      + part('M30 56c0-20 12-30 30-30s30 10 30 30-10 48-30 48-30-28-30-48z', '#fff', {
        inner: flat('M36 40c6-6 14-4 14 4s-10 10-14 6z', INK) + flat('M76 34c8 0 10 10 4 14s-10-6-4-14z', INK)
          + flat('M84 66c4-2 6 4 3 8-3 2-6-4-3-8z', INK),
      })
      + part('M52 30c0-7 5-10 9-6 2-4 8-4 10 1-6-1-13 1-19 5z', '#5b4636', { sw: 2 })
      + part(E(60, 86, 20, 13), '#ffb3c6', { sw: 2.5, soft: true, inner: flat(E(53, 84, 2.5, 3.5), INK) + flat(E(67, 84, 2.5, 3.5), INK) })
      + part(E(60, 104, 5.5), '#ffc93c', { sw: 2.5 }) + ln('M56 105.5h8', INK, 1.5)
      + gloss('M36 50q2-14 14-20'),
    face: { x: 60, y: 58, my: 36 },
  },
  {
    id: 'rexy', name: 'Rexy', colour: '#43c59e', top: 18,
    tagline: 'Tiny arms, enormous ambition.', catchphrase: 'RAWR means yes!',
    body: () => part('M86 88c14 2 24-6 28-14-8 2-16 2-24 0z', '#43c59e', { inner: dots([[100, 84, 1.8], [108, 80, 1.4]], '#2a9d8f') })
      + part('M40 30l6-10 6 8 6-10 6 8 6-8 4 10z', '#2a9d8f', { sw: 2.5, soft: true })
      + pair((x) => part(E(x, 104, 10, 5), '#43c59e', { sw: 2.5, soft: true, inner: dots([[x - 5, 107, 1.5], [x, 108, 1.5], [x + 5, 107, 1.5]], '#fff') }), [47, 74])
      + part('M30 60c0-22 14-34 32-34s28 12 28 30v16c0 18-12 32-30 32S30 90 30 74z', '#43c59e', {
        inner: flat('M44 82c0-8 8-12 16-12s16 4 16 12-6 20-16 20-16-10-16-20z', '#bff0d8')
          + ln('M47 80h26M46 88h28M49 96h22', '#9ddfc0', 2)
          + dots([[36, 56, 2.6], [84, 50, 2.2], [86, 63, 2.6], [34, 70, 1.8]], '#2a9d8f'),
      })
      + gloss('M36 50q4-14 16-18'),
    front: () => limb('M40 76c-6 0-8 4-6 6M80 76c6 0 8 4 6 6', '#43c59e', 3.5),
    face: { x: 60, y: 52 },
  },
  {
    id: 'ziggy', name: 'Ziggy', colour: '#7bd389', top: 22,
    tagline: 'Leaps to conclusions. Usually right.', catchphrase: 'Ribbit-ing stuff!',
    body: () => pair((x) => part(E(x, 104, 13, 5), '#5dbb6c', { sw: 2.5, soft: true, inner: ln(`M${x - 6} 102v4M${x} 101v5M${x + 6} 102v4`, '#3f9a52', 1.6) }), [40, 80])
      + part(E(42, 42, 14), '#7bd389') + part(E(78, 42, 14), '#7bd389')
      + part(E(60, 74, 40, 30), '#7bd389', {
        inner: part(E(60, 85, 24, 16), '#c9f2cf', { soft: true, line: false })
          + dots([[30, 70, 3.5], [90, 66, 4], [87, 80, 2.5], [28, 84, 2.5], [76, 52, 2]], '#5dbb6c'),
      })
      + gloss('M27 66q6-12 20-17') + gloss('M33 36q3-5 8-6', 2.5),
    front: () => pair((x) => part(E(x, 93, 7, 5), '#7bd389', { sw: 2.5, soft: true }), [42, 78]),
    face: { x: 60, y: 44, dx: 18, r: 7, my: 26 },
  },
  {
    id: 'pebble', name: 'Pebble', colour: '#a5a9b4', top: 26,
    tagline: 'Solid. Dependable. Hard to crack.', catchphrase: 'Rock on!',
    body: () => part(E(103, 103, 8, 5.5), '#8c909c', { sw: 2.5, soft: true })
      + part('M22 94c-4-18 6-36 18-46 10-8 22-20 36-14 14 6 22 20 24 36 2 14-2 26-14 28H32c-6 0-9-2-10-4z', '#a5a9b4', {
        inner: flat('M40 48c10-8 22-20 36-14-8 2-18 10-26 20-6 8-16 12-24 22 0-10 6-20 14-28z', '#babec8')
          + dots([[36, 86, 1.6], [86, 80, 2], [72, 94, 1.5], [44, 64, 1.4], [92, 62, 1.3], [58, 96, 1.2]], '#8c909c')
          + ln('M78 42l-4 8 6 4', '#7b808c', 2),
      })
      + ln('M50 34c4-6 12-6 16-2', '#5dbb6c', 6) + ln('M50 34c4-6 12-6 16-2', '#7bd389', 3.5)
      + part(E(70, 29, 3.2), '#ff8fd1', { sw: 1.6 }) + dots([[70, 29, 1.3]], '#ffc93c')
      + gloss('M33 64q6-12 16-17'),
    face: { x: 60, y: 70 },
  },
  {
    id: 'waffles', name: 'Waffles', colour: '#a47148', top: 22,
    tagline: 'Big hugs, bigger guesses.', catchphrase: 'Bear with me!',
    body: () => part(E(34, 38, 11), '#a47148', { inner: flat(E(34, 38, 5), '#e6b98a') })
      + part(E(86, 38, 11), '#a47148', { inner: flat(E(86, 38, 5), '#e6b98a') })
      + part(E(60, 68, 36, 34), '#a47148', {
        inner: ln('M55 36l2 5M61 35v5M67 36l-2 5', '#7d5232', 2.5),
      })
      + part(E(60, 78, 16, 12), '#e6b98a', { sw: 2, soft: true, inner: flat(E(60, 72, 5, 3.5), INK) + dots([[58.4, 71, 1.2]], '#fff') })
      + gloss('M31 58q4-14 16-19'),
    front: () => part('M60 96l-11-6v12z', '#ff4f8b', { sw: 2 }) + part('M60 96l11-6v12z', '#ff4f8b', { sw: 2 }) + part(E(60, 96, 3), '#ff4f8b', { sw: 2 })
      + pair((x) => part(E(x, 100, 9, 7), '#a47148', { sw: 2.5, soft: true, inner: dots([[x, 102, 2.6], [x - 4, 97, 1.3], [x, 96, 1.3], [x + 4, 97, 1.3]], '#e6b98a') }), [38, 82]),
    face: { x: 60, y: 60, my: 20 },
  },
  {
    id: 'nova', name: 'Nova', colour: '#e0b3ff', top: 2,
    tagline: 'Magical, sparkly and fiercely competitive.', catchphrase: 'Hold my horn!',
    body: () => part('M33 78c-12 2-20-6-20-16 8-2 16 2 20 10z', '#4cc3ff', { sw: 2.5 })
      + part('M30 60c-12-2-18-12-14-24 9 2 15 9 15 18z', '#8f6bff', { sw: 2.5 })
      + part('M32 46c-8-12-2-28 14-32 4 10 2 20-4 26z', '#ff8fd1', { sw: 2.5 })
      + part('M54 28l6-24 6 24z', '#ffd166', { sw: 2.5, soft: true }) + ln('M56 22l8-3M57 15l6-2', INK, 1.6)
      + part('M80 36l8-13 2 17z', '#f3e8ff', { sw: 2.5, inner: flat('M83 34l4-7 1 8z', '#ffb3e6') })
      + part(E(62, 66, 34, 34), '#f3e8ff', {
        inner: flat(E(76, 88, 12, 9), '#ead9ff'),
      })
      + part('M46 38c4-9 13-11 19-6-6 1-10 5-12 11z', '#ff8fd1', { sw: 2.5 })
      + part(STAR(90, 54, 4), '#ffd166', { sw: 1.4 })
      + gloss('M36 56q4-14 18-18'),
    face: { x: 62, y: 64 },
  },
  {
    id: 'sprout', name: 'Sprout', colour: '#e07a5f', top: 16,
    tagline: 'Small but growing on you.', catchphrase: 'Leaf it to me!',
    body: () => part('M28 104h64c0 4-6 6-10 6H38c-4 0-10-2-10-6z', '#c4603f', { sw: 2.5, soft: true })
      + part('M32 62h56l-6 40c0 3-3 5-6 5H44c-3 0-6-2-6-5z', '#e07a5f', {
        inner: ln('M38 101q22 5 44 0', '#c4603f', 2) + flat('M38 68h5l-4 30h-3z', '#fff', ' opacity=".18"'),
      })
      + part(R(28, 56, 64, 12, 4), '#f29479', { inner: flat('M32 58h3v8h-3z', '#fff', ' opacity=".25"') })
      + part(E(60, 57, 27, 3.5), '#5b4636', { sw: 2 })
      + ln('M60 58V36', '#2a9d8f', 4)
      + part('M60 42c-4-12-16-16-24-12 4 10 14 14 24 12z', '#7bd389', { sw: 2.5, inner: ln('M58 40c-6-4-12-7-18-8', '#4fae62', 1.6) })
      + part('M60 36c4-12 16-18 26-14-4 10-16 16-26 14z', '#7bd389', { sw: 2.5, inner: ln('M62 34c6-5 13-9 20-10', '#4fae62', 1.6) }),
    face: { x: 60, y: 84, s: 0.9 },
  },
  {
    id: 'nugget', name: 'Nugget', colour: '#f6b93b', top: 28,
    tagline: 'Golden, crispy, top of the class.', catchphrase: 'Nugget of wisdom!',
    body: () => ln('M50 98v8M70 98v8', INK, 3)
      + pair((x) => part(E(x, 107, 6.5, 3.2), '#ff4f8b', { sw: 2, soft: true }), [47, 73])
      + ln('M29 74c-6 2-8 6-8 10M93 70c6 2 7 6 7 11', INK, 3)
      + pair(([x, y]) => part(E(x, y, 4.2), '#fff', { sw: 2, soft: true }), [[21, 86], [100, 83]])
      + part('M28 70c-4-18 8-34 22-36 8-8 22-6 30 2 12 2 18 14 16 26 6 10 0 26-12 30-8 10-24 10-34 4-14 0-22-12-22-26z', '#f6b93b', {
        inner: dots([[38, 58, 2], [84, 52, 2.4], [42, 90, 2.2], [82, 88, 2], [64, 98, 1.6], [92, 74, 1.5]], '#d68910')
          + ln('M40 44q4-3 8 0M70 38q4-3 8 0M33 80q-1 5 2 8M91 66q3 4 0 8', '#ffd47a', 2.5),
      })
      + part(E(85, 86, 7), '#ff4f8b', { sw: 2 }) + part(STAR(85, 86, 4), '#fff', { line: false })
      + gloss('M36 54q4-12 14-16'),
    front: () => `<rect x="39" y="54" width="18" height="15" rx="3" fill="#fff" fill-opacity=".12" stroke="${INK}" stroke-width="3"/><rect x="63" y="54" width="18" height="15" rx="3" fill="#fff" fill-opacity=".12" stroke="${INK}" stroke-width="3"/>`
      + ln('M57 60h6') + ln('M42 58l4-2M66 58l4-2', '#fff', 1.8, ' opacity=".8"'),
    face: { x: 60, y: 66, r: 5 },
  },
  {
    id: 'sushi', name: 'Sushi', colour: '#ff8c69', top: 36,
    tagline: 'Raw talent. Rolls with the punches.', catchphrase: 'Fresh catch!',
    body: () => part('M8 104c0-7 4-11 9-11s9 4 9 11z', '#9be15d', { sw: 2.5, soft: true })
      + part(R(22, 58, 76, 40, 18), '#fffaf0', {
        inner: ln('M27 72q2-2 4 0M29 88q2 2 4 0M44 95q2-2 4 0M64 95q2 2 4 0M76 89q2-2 4 0M88 74q-2 2-4 0M90 88q2-2 2 2', '#e6dcc3', 1.8),
      })
      + part('M18 62c4-16 22-24 42-24s40 6 44 22c-10 6-26 8-44 8s-34 0-42-6z', '#ff8c69', {
        inner: ln('M40 44l6 16M58 40l4 20M76 42l2 18', '#ffd3c2', 3),
      })
      + part('M82 44h12v54H82z', '#1b4332', { sw: 2.5, inner: ln('M84 56h8M84 70h8M84 84h8', '#2d6a4f', 1.4) })
      + gloss('M28 54q12-11 28-13'),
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
      return `<g class="chr-crown">${part(`M44 ${t - 2}l4-14 7 8 5-12 5 12 7-8 4 14z`, '#ffd166', { sw: 2.5 })}<circle cx="60" cy="${t - 8}" r="2" fill="#ff4f8b"/></g>`
        + extras('happy', top);
    case 'out':
      return `<g class="chr-cloud">${part(`M40 ${t - 2}c-8 0-10-10-2-12 0-8 12-10 16-4 4-6 16-4 16 4 8 2 6 12-2 12z`, '#b9bfd0', { sw: 2.5 })}
        <path class="chr-drop" d="M48 ${t + 4}v6M60 ${t + 4}v6M72 ${t + 4}v6" stroke="#5ab0ff" stroke-width="3" stroke-linecap="round"/></g>`;
    case 'wrong':
      return `<g class="chr-dizzy" style="transform-origin:60px ${t + 4}px">${[0, 120, 240].map((a) => `<path transform="rotate(${a} 60 ${t + 4}) translate(0 -14)" d="M60 ${t - 2}l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z" fill="#ffd166" stroke="${INK}" stroke-width="1"/>`).join('')}</g>`;
    case 'thinking':
      return `<g class="chr-think"><circle cx="96" cy="${t + 6}" r="3" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="104" cy="${t - 4}" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="104" y="${t - 1}" text-anchor="middle" font-size="7" font-weight="800" fill="${INK}">?</text></g>`;
    case 'locked':
      return `<g class="chr-lockbadge">${part(E(98, 94, 11), '#2ee27a', { sw: 2.5 })}<path d="M93 94l4 4 7-8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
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
    <ellipse class="chr-shadow" cx="60" cy="111" rx="32" ry="5" fill="${INK}" opacity=".22"/>
    <g class="chr-rig"><g class="chr-body">${c.body(m)}${face(m, c.face)}${c.front ? c.front(m) : ''}</g></g>
    ${extras(m, c.top)}
  </svg>`;
}
