// Engine tests — run with `npm test` (Node's built-in test runner, no deps).
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { Game, defaultSettings, CLUE_STAGE } from '../public/js/game.js';
import { CARDS, autoHint } from '../public/js/cards.js';
import { CHAR_IDS } from '../public/js/characters.js';

const games = [];
afterEach(() => { for (const g of games.splice(0)) { g.clearTimer(); for (const t of Object.values(g.typingTimers)) clearTimeout(t); } });

function makeGame(settings = {}, deckSize = 6) {
  const deck = () => CARDS.slice(0, deckSize).map((c) => ({ ...c, catName: 'X', hint: c.hint || autoHint(c.link), hintAuto: !c.hint }));
  const g = new Game({
    code: 'LINK-1',
    host: { id: 'h', name: 'Host', char: 'byte' },
    settings: { ...defaultSettings(['pop']), ...settings },
    onChange() {},
    buildDeck: deck,
  });
  games.push(g);
  return g;
}

function startPlay(g, players = ['a', 'b', 'c']) {
  for (const id of players) g.join({ id, name: id.toUpperCase(), char: 'nova' });
  g.start();
  g.skip(); // past the intro
  return g;
}

test('only the current question is public; answers, link and clue stay hidden', () => {
  const g = startPlay(makeGame({ mode: 'points', length: 3 }));
  const p = g.publicState();
  assert.equal(g.s.phase, 'play');
  assert.equal(g.s.qIdx, 0);
  assert.ok(p.card.questions[0]);
  assert.equal(p.card.questions[1], null);
  assert.equal(p.card.answers, null);
  assert.equal(p.card.link, null);
  assert.equal(p.card.hint, null);
  assert.equal(p.timer.kind, 'clock');
  assert.equal(p.timer.rate, 1);
});

test('the clock speeds up as players lock in, and all-locked starts a 3-2-1', () => {
  const g = startPlay(makeGame());
  g.lock('a', 0, 'Red');
  let p = g.publicState();
  assert.equal(p.lockCount, 1);
  assert.equal(p.eligibleCount, 4);
  assert.ok(Math.abs(p.timer.rate - 1.75) < 1e-9);
  assert.ok(!JSON.stringify(p).includes('"Red"'), 'locked answers are not broadcast');
  g.lock('a', 0, 'changed');
  assert.equal(g.s.answers.a[0], 'Red', 'double lock is ignored');
  g.unlock('a', 0);
  assert.equal(g.publicState().timer.rate, 1);
  for (const id of ['h', 'a', 'b']) g.lock(id, 0, `${id}0`);
  assert.equal(g.s.countdown, false);
  g.lock('c', 0, 'c0');
  assert.equal(g.s.countdown, true);
  assert.equal(g.publicState().timer.kind, 'countdown');
  g.unlock('c', 0);
  assert.equal(g.s.countdown, false, 'unlocking cancels the countdown');
});

test('stale question numbers are ignored', () => {
  const g = startPlay(makeGame());
  g.lock('a', 1, 'wrong question');
  assert.ok(!g.s.locks.a);
});

test('a wrong link puts you out; the clock pauses during the guess', () => {
  const g = startPlay(makeGame());
  g.clearTimer(); g.advance();
  assert.equal(g.s.qIdx, 1);
  assert.ok(g.buzz('b'));
  const before = g.s.clock.remaining;
  assert.equal(g.buzz('a'), false, 'second shout rejected');
  g.answer('b', 'nonsense'); g.clearTimer();
  assert.equal(g.s.verdict.correct, false);
  g.applyVerdict();
  assert.equal(g.s.phase, 'play');
  assert.ok(g.s.out.includes('b'));
  assert.ok(g.s.clock.remaining >= before);
  assert.equal(g.buzz('b'), false, 'out players cannot shout');
  for (const id of ['h', 'a', 'c']) g.lock(id, 1, 'x');
  assert.equal(g.s.countdown, true, 'out players are ignored for the 3-2-1');
});

test('final clue stage reveals the clue and scores 1 point', () => {
  const g = startPlay(makeGame());
  for (let i = 0; i < 4; i++) { g.clearTimer(); g.advance(); }
  assert.equal(g.s.qIdx, CLUE_STAGE);
  const p = g.publicState();
  assert.ok(p.card.hint);
  assert.ok(p.card.linkWords >= 1);
  g.startClueClock(); // skip the entrance animation
  g.buzz('c'); g.answer('c', g.s.card.link); g.clearTimer(); g.applyVerdict();
  assert.equal(g.s.phase, 'reveal');
  assert.equal(g.s.players.c.score, 1);
  assert.equal(g.s.players.c.letters, 1);
  assert.equal(g.publicState().card.answers.length, 4);
});

test('early correct link scores 4 and the answer sheet marks answers', () => {
  const g = startPlay(makeGame());
  g.lock('a', 0, g.s.card.clues[0].a.toLowerCase());
  g.buzz('a'); g.answer('a', g.s.card.link); g.clearTimer(); g.applyVerdict();
  assert.equal(g.s.players.a.score, 4);
  const row = g.s.result.sheet.find((r) => r.pid === 'a');
  assert.equal(row.correct[0], true);
});

test('everyone wrong reveals with no winner; fixed length ends the game', () => {
  const g = startPlay(makeGame({ mode: 'points', length: 1 }));
  for (const id of ['h', 'a', 'b', 'c']) { g.buzz(id); g.answer(id, 'zzz'); g.clearTimer(); g.applyVerdict(); }
  assert.equal(g.s.phase, 'reveal');
  assert.equal(g.s.result.winner, null);
  g.nextCard();
  assert.equal(g.s.phase, 'over');
});

test('pause freezes the clock and resume reschedules', () => {
  const g = startPlay(makeGame());
  g.togglePause();
  const r = g.s.clock.remaining;
  assert.equal(g.publicState().timer.remaining, r);
  g.togglePause();
  assert.equal(g.s.paused, false);
  assert.ok(g.timer);
});

test('late joiners cancel a countdown without draining the clock', async () => {
  const g = makeGame();
  g.start(); g.skip();
  g.lock('h', 0, 'x');
  assert.equal(g.s.countdown, true);
  const before = g.s.clock.remaining;
  await new Promise((r) => setTimeout(r, 200));
  g.join({ id: 'late', name: 'Late', char: 'spud' });
  assert.equal(g.s.countdown, false);
  assert.equal(g.s.clock.remaining, before);
  assert.equal(g.publicState().eligibleCount, 2);
  g.lock('late', 0, 'y');
  assert.equal(g.s.countdown, true);
});

test('characters are validated and broadcast', () => {
  const g = makeGame();
  g.join({ id: 'p1', name: 'P1', char: 'mochi' });
  g.join({ id: 'p2', name: 'P2', char: 'not-a-character' });
  const players = g.publicState().players;
  assert.equal(players.find((p) => p.id === 'p1').char, 'mochi');
  assert.ok(CHAR_IDS.includes(players.find((p) => p.id === 'p2').char));
  assert.equal(players.find((p) => p.id === 'h').char, 'byte');
});

test('drafts set a typing flag that locking in clears', () => {
  const g = startPlay(makeGame());
  g.draft('a', 0, 'Re');
  assert.equal(g.publicState().players.find((p) => p.id === 'a').typing, true);
  g.lock('a', 0, 'Red');
  assert.equal(g.publicState().players.find((p) => p.id === 'a').typing, false);
});

test('final clue makes a timed entrance before its clock starts', () => {
  const g = startPlay(makeGame());
  for (let i = 0; i < 3; i++) { g.clearTimer(); g.advance(); }
  g.clearTimer(); g.advance(); // → clue stage
  assert.equal(g.s.qIdx, CLUE_STAGE);
  assert.equal(g.s.clueIntro, true);
  let p = g.publicState();
  assert.equal(p.clueIntro, true);
  assert.ok(p.card.hint, 'clue text is sent so screens can animate it');
  assert.notEqual(p.timer?.kind, 'clock', 'question clock is held during the entrance');
  assert.equal(g.buzz('a'), false, 'no shouting mid-entrance');
  g.lock('a', CLUE_STAGE, '');
  assert.ok(!g.s.locks.a, 'no locking mid-entrance');
  g.startClueClock();
  p = g.publicState();
  assert.equal(p.clueIntro, false);
  assert.equal(p.timer.kind, 'clock');
  assert.ok(g.buzz('a'), 'shouting allowed once the clue lands');
});

test('host skip during the clue entrance starts the clue clock', () => {
  const g = startPlay(makeGame());
  for (let i = 0; i < 4; i++) { g.clearTimer(); g.advance(); }
  assert.equal(g.s.clueIntro, true);
  g.skip();
  assert.equal(g.s.clueIntro, false);
  assert.equal(g.s.qIdx, CLUE_STAGE);
});
