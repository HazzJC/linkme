// Deck validator — run with `npm run check`. Exits non-zero on any problem.
import { CARDS, countByCat } from '../public/js/cards.js';
import { CLUES } from '../public/js/clues.js';
import { isCorrect } from '../public/js/judge.js';

const US_SPELLINGS = /\b(color|colors|colorful|favorite|favor|center|theater|humor|honor|flavor|neighbor|behavior|mom|analyze|organize|realize|gray)\b/i;
const MAX_CLUE_WORDS = 8;

const problems = [];
const warn = (id, msg) => problems.push(`${id}: ${msg}`);
const ids = new Set();

for (const c of CARDS) {
  if (ids.has(c.id)) warn(c.id, 'duplicate id');
  ids.add(c.id);
  if (c.clues.length !== 4 || c.clues.some((x) => !x.q || !x.a)) warn(c.id, 'needs exactly 4 question/answer pairs');
  if (!isCorrect(c.link, c)) warn(c.id, 'link does not accept itself');
  for (const cl of c.clues) {
    if (isCorrect(cl.a, c)) warn(c.id, `answer "${cl.a}" would be accepted as the link`);
    if (US_SPELLINGS.test(cl.q)) warn(c.id, `US spelling in question: "${cl.q}"`);
  }
  if (!c.hint) warn(c.id, 'missing final clue');
  else {
    if (isCorrect(c.hint, c)) warn(c.id, `clue gives away the link: "${c.hint}"`);
    const words = c.hint.trim().split(/\s+/).length;
    if (words > MAX_CLUE_WORDS) warn(c.id, `clue is ${words} words (max ${MAX_CLUE_WORDS}): "${c.hint}"`);
    if (US_SPELLINGS.test(c.hint)) warn(c.id, `US spelling in clue: "${c.hint}"`);
  }
}
for (const k of Object.keys(CLUES)) if (!ids.has(k)) warn(k, 'clue key has no matching card (renamed link?)');

console.log(`${CARDS.length} cards ·`, Object.entries(countByCat()).map(([k, v]) => `${k} ${v}`).join(', '));
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log(' ✖', p);
  process.exit(1);
}
console.log('✔ deck OK');
