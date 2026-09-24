// Forgiving answer checking. We'd rather accept a near-miss than annoy people —
// the host can always overturn a verdict.

const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'all', 'they', 'are', 'its', 'it', 'is', 'types', 'type', 'kinds', 'kind', 'famous', 'things', 'thing', 'some', 'with', 'in', 'to']);

export function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stem(word) {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 4 && /(ches|shes|xes|ses|zes)$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function words(s) {
  return normalize(s).split(' ').filter(Boolean).map(stem);
}

function significant(ws) {
  const sig = ws.filter((w) => !STOP.has(w));
  return sig.length ? sig : ws;
}

// Optimal-string-alignment distance: like Levenshtein, but a swapped pair of
// letters ("swfit") counts as one typo.
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

function tolerance(len) {
  if (len <= 3) return 0;
  if (len <= 6) return 1;
  if (len <= 10) return 2;
  return 3;
}

function wordMatch(g, t) {
  if (g === t) return true;
  const tol = t.length <= 4 ? 0 : t.length <= 8 ? 1 : 2;
  return levenshtein(g, t) <= tol;
}

function matchOne(guess, target) {
  const gw = words(guess);
  const tw = words(target);
  if (!gw.length || !tw.length) return false;

  const g = gw.join(' ');
  const t = tw.join(' ');
  if (g === t) return true;

  // Whole-phrase typo tolerance ("hary potter").
  const gs = g.replace(/ /g, '');
  const ts = t.replace(/ /g, '');
  if (gs === ts) return true;
  if (levenshtein(gs, ts) <= tolerance(ts.length)) return true;

  // Every significant word of the target appears (fuzzily) in the guess:
  // "they're all taylor swift albums" ⟶ "Taylor Swift albums".
  const tSig = significant(tw);
  const gSig = significant(gw);
  if (tSig.every((tword) => gSig.some((gword) => wordMatch(gword, tword)))) return true;

  return false;
}

export function isCorrect(guess, card) {
  if (!normalize(guess)) return false;
  const targets = [card.link, ...(card.alts || [])];
  return targets.some((t) => matchOne(guess, t));
}
