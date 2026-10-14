// Host-side game engine. Runs only in the host's browser and is the single
// source of truth; everyone else renders the public snapshot it broadcasts.
//
// Card flow (mirrors Linkee): four questions are read one at a time. Players
// write answers privately and lock them in — answers are NEVER revealed during
// the card, they're your clues. Anyone can shout "Link it!" at any moment to
// guess the link; a wrong guess puts you out until the next card. After the
// fourth question a final clue appears. The per-question timer drains faster
// as more players lock in, and once everyone has locked in there's a 3-2-1
// countdown to the next question.
import { isCorrect } from './judge.js';
import { LETTERS, MAX_PLAYERS, COLORS } from './store.js';
import { CHAR_IDS } from './characters.js';

export const SPEEDS = {
  relaxed: { label: 'Relaxed', question: 60000, clue: 40000, answer: 25000 },
  normal: { label: 'Normal', question: 45000, clue: 30000, answer: 20000 },
  quick: { label: 'Quick', question: 30000, clue: 20000, answer: 15000 },
};
const SPEEDUP = 3; // timer runs at 1 + SPEEDUP × (fraction of players locked in)
const COUNTDOWN_MS = 3000;
export const CLUE_INTRO_MS = 4600; // theatrical final-clue entrance before its timer starts
const INTRO_MS = 2600;
const VERDICT_MS = 2800;
const REVEAL_MS = 22000;
const WRONG_GRACE_MS = 1500;
const CARD_PHASES = ['intro', 'play', 'buzzed', 'verdict', 'reveal'];
export const CLUE_STAGE = 4; // qIdx 0-3 = questions, 4 = final clue

export function defaultSettings(cats) {
  return {
    cats,
    packs: [],
    mode: 'linkme', // 'linkme' = first to spell L-I-N-K-M-E, 'points' = fixed number of cards
    length: 12,
    speed: 'normal',
    judging: 'auto', // 'auto' = type the link, 'host' = shout it out, host judges
    hostPlays: true,
    tv: false,
    skipBad: true,
  };
}

function cleanName(n) {
  const s = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return s || 'Player';
}

function cleanAvatar(a) {
  const s = String(a || '').slice(0, 8);
  return s || '🙂';
}

function cleanChar(c) {
  return CHAR_IDS.includes(c) ? c : CHAR_IDS[0];
}

const TYPING_MS = 3500;

function cleanText(t) {
  return String(t || '').replace(/\s+/g, ' ').trim().slice(0, 60);
}

export class Game {
  constructor({ code, host, settings, onChange, buildDeck }) {
    this.onChange = onChange;
    this.buildDeck = buildDeck;
    this.host = host;
    this.timer = null;
    this.typingAt = {}; // pid -> last draft time (host-only, not persisted)
    this.typingTimers = {};
    this.s = {
      code,
      phase: 'lobby',
      seq: 0,
      settings,
      players: {},
      order: [],
      hostId: host.id,
      deck: [],
      history: [],
      cardNo: 0,
      total: 0,
      card: null,
      qIdx: -1,
      clock: null, // { base, remaining, rate, since } — the per-question timer
      countdown: false,
      clueIntro: false, // true while the final clue makes its entrance
      locks: {}, // pid -> true for the current question
      answers: {}, // pid -> [a0, a1, a2, a3] written answers for this card
      out: [], // pids who guessed the link wrong this card
      pending: null, // generic timed action (intro, countdown, verdict, reveal…)
      endsAt: 0,
      duration: 0,
      remaining: 0,
      paused: false,
      buzz: null,
      verdict: null,
      result: null,
    };
    if (settings.hostPlays) this._addPlayer(host);
  }

  static restore(saved, opts) {
    const g = new Game({ ...opts, code: saved.code, settings: saved.settings });
    g.s = saved;
    for (const id of g.s.order) {
      if (id !== g.s.hostId) g.s.players[id].connected = false;
    }
    // Anything that was ticking is now paused; the host resumes when ready.
    if (!g.s.paused) {
      if (g.s.phase === 'play' && !g.s.countdown && !g.s.clueIntro && g.s.clock) {
        g.settle();
        g.s.paused = true;
      } else if (g.s.pending) {
        g.s.paused = true;
        g.s.remaining = Math.max(1500, g.s.endsAt - Date.now());
      }
    }
    return g;
  }

  get sp() { return SPEEDS[this.s.settings.speed] || SPEEDS.normal; }

  emit() {
    this.s.seq++;
    this.onChange();
  }

  /* ---------------- generic timers ---------------- */

  schedule(ms, action) {
    clearTimeout(this.timer);
    const s = this.s;
    s.pending = action;
    s.duration = ms;
    s.endsAt = Date.now() + ms;
    s.remaining = ms;
    s.paused = false;
    this.timer = setTimeout(() => this.run(action), ms);
  }

  clearTimer() {
    clearTimeout(this.timer);
    this.timer = null;
    this.s.pending = null;
    this.s.endsAt = 0;
    this.s.duration = 0;
    this.s.paused = false;
  }

  run(action) {
    this.timer = null;
    this.s.pending = null;
    if (typeof this[action] === 'function') this[action]();
  }

  /* ---------------- question clock ---------------- */

  // Bank elapsed time into the clock at the current rate.
  settle() {
    const c = this.s.clock;
    if (!c) return;
    const now = Date.now();
    c.remaining = Math.max(0, c.remaining - (now - c.since) * c.rate);
    c.since = now;
  }

  eligibleIds() {
    return this.s.order.filter((id) => this.isEligible(id));
  }

  // Recompute the drain rate from how many players have locked in and
  // (re)schedule the end of the question — or start the 3-2-1 countdown.
  retime() {
    const s = this.s;
    if (s.phase !== 'play' || s.paused || s.clueIntro) return;
    const elig = this.eligibleIds();
    if (!elig.length) { this.reveal(null); return; }
    const locked = elig.filter((id) => s.locks[id]).length;
    if (locked === elig.length) { this.startCountdown(); return; }
    const c = s.clock;
    c.since = Date.now();
    c.rate = 1 + SPEEDUP * (locked / elig.length);
    const ms = c.remaining / c.rate;
    s.countdown = false;
    this.schedule(ms, 'advance');
  }

  startCountdown() {
    const s = this.s;
    this.settle();
    s.countdown = true;
    this.schedule(COUNTDOWN_MS, 'advance');
  }

  cancelCountdown() {
    const s = this.s;
    if (!s.countdown) return;
    s.countdown = false;
    s.clock.since = Date.now();
  }

  /* ---------------- players ---------------- */

  _addPlayer(p) {
    const s = this.s;
    let pl = s.players[p.id];
    if (pl) {
      pl.name = cleanName(p.name);
      pl.avatar = cleanAvatar(p.avatar);
      pl.char = cleanChar(p.char);
      pl.connected = true;
      return 'ok';
    }
    if (s.order.length >= MAX_PLAYERS) return 'full';
    const used = new Set(s.order.map((id) => s.players[id].color));
    const color = COLORS.find((c) => !used.has(c)) || COLORS[s.order.length % COLORS.length];
    pl = { id: p.id, name: cleanName(p.name), avatar: cleanAvatar(p.avatar), char: cleanChar(p.char), color, score: 0, letters: 0, connected: true };
    s.players[p.id] = pl;
    s.order.push(p.id);
    return 'ok';
  }

  join(p) {
    const res = this._addPlayer(p);
    if (res === 'ok') {
      // Late joiners jump straight into the current question.
      this.afterRosterChange();
      this.emit();
    }
    return res;
  }

  setConnected(pid, connected) {
    const pl = this.s.players[pid];
    if (!pl || pl.connected === connected) return;
    pl.connected = connected;
    this.afterRosterChange();
    this.emit();
  }

  kick(pid) {
    const s = this.s;
    if (!s.players[pid] || pid === s.hostId) return;
    if (s.phase === 'buzzed' && s.buzz?.pid === pid) this.setVerdict(pid, '', false, true);
    delete s.players[pid];
    delete s.locks[pid];
    s.order = s.order.filter((id) => id !== pid);
    s.out = s.out.filter((id) => id !== pid);
    this.afterRosterChange();
    this.emit();
  }

  // Someone arrived/left mid-question: the lock-in fraction changed.
  afterRosterChange() {
    const s = this.s;
    if (s.phase !== 'play' || s.paused) return;
    if (s.countdown) {
      const elig = this.eligibleIds();
      if (elig.length && elig.every((id) => s.locks[id])) return; // countdown still valid
      this.cancelCountdown();
    } else {
      this.settle();
    }
    this.retime();
  }

  isEligible(pid) {
    const pl = this.s.players[pid];
    return !!pl && pl.connected && !this.s.out.includes(pid);
  }

  /* ---------------- settings ---------------- */

  setSettings(patch) {
    const s = this.s;
    if (s.phase !== 'lobby') {
      // Only presentation settings can change mid-game.
      if ('tv' in patch) s.settings.tv = !!patch.tv;
      this.emit();
      return;
    }
    Object.assign(s.settings, patch);
    if ('hostPlays' in patch) {
      if (patch.hostPlays) this._addPlayer(this.host);
      else if (s.players[s.hostId]) {
        delete s.players[s.hostId];
        s.order = s.order.filter((id) => id !== s.hostId);
      }
    }
    this.emit();
  }

  /* ---------------- flow ---------------- */

  start() {
    const s = this.s;
    const deck = this.buildDeck(s.settings);
    if (!deck.length) return 'no-cards';
    if (!s.order.length) return 'no-players';
    s.deck = deck;
    s.total = s.settings.mode === 'points' ? Math.min(s.settings.length, deck.length) : deck.length;
    s.history = [];
    s.cardNo = 0;
    for (const id of s.order) {
      s.players[id].score = 0;
      s.players[id].letters = 0;
    }
    s.order = s.order.filter((id) => s.players[id].connected || id === s.hostId);
    for (const id of Object.keys(s.players)) if (!s.order.includes(id)) delete s.players[id];
    this.nextCard();
    return 'ok';
  }

  isOver() {
    const s = this.s;
    if (s.settings.mode === 'points') return s.cardNo >= s.total;
    return s.order.some((id) => s.players[id].letters >= LETTERS.length);
  }

  nextCard() {
    const s = this.s;
    this.clearTimer();
    Object.assign(s, { verdict: null, result: null, buzz: null, locks: {}, answers: {}, out: [], clock: null, countdown: false, clueIntro: false });
    if (this.isOver() || !s.deck.length) return this.finish();
    s.card = s.deck.shift();
    s.cardNo++;
    s.phase = 'intro';
    s.qIdx = -1;
    this.schedule(INTRO_MS, 'firstQuestion');
    this.emit();
  }

  firstQuestion() { this.beginQuestion(0); }

  beginQuestion(i) {
    const s = this.s;
    s.phase = 'play';
    s.qIdx = i;
    s.locks = {};
    s.countdown = false;
    const base = i < CLUE_STAGE ? this.sp.question : this.sp.clue;
    s.clock = { base, remaining: base, rate: 1, since: Date.now() };
    if (i === CLUE_STAGE) {
      // Hold the clock while the clue makes its entrance on every screen.
      s.clueIntro = true;
      this.schedule(CLUE_INTRO_MS, 'startClueClock');
    } else {
      s.clueIntro = false;
      this.retime();
    }
    this.emit();
  }

  startClueClock() {
    const s = this.s;
    if (s.phase !== 'play' || !s.clueIntro) return;
    s.clueIntro = false;
    s.clock.since = Date.now();
    this.retime();
    this.emit();
  }

  advance() {
    const s = this.s;
    if (s.phase !== 'play') return;
    if (s.qIdx < CLUE_STAGE) return this.beginQuestion(s.qIdx + 1);
    this.reveal(null);
  }

  // Player writes an answer (or, on the final clue, says they're stumped).
  lock(pid, q, text) {
    const s = this.s;
    if (s.phase !== 'play' || s.clueIntro || q !== s.qIdx || !this.isEligible(pid) || s.locks[pid]) return;
    if (q < CLUE_STAGE) this.writeAnswer(pid, q, text);
    s.locks[pid] = true;
    if (!s.paused) { this.settle(); this.retime(); }
    this.emit();
  }

  unlock(pid, q) {
    const s = this.s;
    if (s.phase !== 'play' || q !== s.qIdx || !s.locks[pid]) return;
    delete s.locks[pid];
    if (!s.paused) {
      if (s.countdown) this.cancelCountdown(); else this.settle();
      this.retime();
    }
    this.emit();
  }

  // Unlocked, in-progress typing — kept so the end-of-card sheet shows it.
  draft(pid, q, text) {
    const s = this.s;
    if (s.phase === 'lobby' || q !== s.qIdx || q >= CLUE_STAGE || s.locks[pid] || !s.players[pid]) return;
    this.writeAnswer(pid, q, text);
    this.markTyping(pid);
  }

  // Typing indicator: the first draft after a pause broadcasts "typing", and a
  // timer clears it again once drafts stop arriving.
  markTyping(pid) {
    const was = this.isTyping(pid);
    this.typingAt[pid] = Date.now();
    clearTimeout(this.typingTimers[pid]);
    this.typingTimers[pid] = setTimeout(() => { if (this.s.phase !== 'lobby') this.emit(); }, TYPING_MS + 50);
    if (!was) this.emit();
  }

  isTyping(pid) {
    return Date.now() - (this.typingAt[pid] || 0) < TYPING_MS && !this.s.locks[pid];
  }

  writeAnswer(pid, q, text) {
    const s = this.s;
    if (!s.answers[pid]) s.answers[pid] = ['', '', '', ''];
    s.answers[pid][q] = cleanText(text);
  }

  buzz(pid) {
    const s = this.s;
    if (s.phase !== 'play' || s.paused || s.clueIntro || !this.isEligible(pid)) return false;
    if (s.countdown) this.cancelCountdown(); else this.settle();
    clearTimeout(this.timer);
    s.pending = null;
    s.phase = 'buzzed';
    s.buzz = { pid, at: Date.now() };
    if (s.settings.judging === 'auto') this.schedule(this.sp.answer, 'answerTimeout');
    else { s.endsAt = 0; s.duration = 0; }
    this.emit();
    return true;
  }

  answer(pid, text) {
    const s = this.s;
    if (s.phase !== 'buzzed' || s.buzz?.pid !== pid || s.settings.judging !== 'auto') return;
    const guess = String(text || '').slice(0, 80);
    this.setVerdict(pid, guess, isCorrect(guess, s.card), false);
  }

  answerTimeout() {
    const s = this.s;
    if (s.phase === 'buzzed' && s.buzz) this.setVerdict(s.buzz.pid, '', false, true);
  }

  hostJudge(correct) {
    const s = this.s;
    if (s.phase !== 'buzzed' || !s.buzz) return;
    this.setVerdict(s.buzz.pid, null, !!correct, false);
  }

  setVerdict(pid, text, correct, timeout) {
    const s = this.s;
    s.phase = 'verdict';
    s.verdict = { pid, text, correct, timeout: !!timeout, overturned: false };
    this.schedule(VERDICT_MS, 'applyVerdict');
    this.emit();
  }

  overturn() {
    const s = this.s;
    if (s.phase !== 'verdict' || !s.verdict) return;
    s.verdict.correct = !s.verdict.correct;
    s.verdict.overturned = true;
    this.schedule(VERDICT_MS, 'applyVerdict');
    this.emit();
  }

  applyVerdict() {
    const s = this.s;
    const v = s.verdict;
    if (!v) return;
    if (v.correct && s.players[v.pid]) return this.reveal(v.pid);
    if (!s.out.includes(v.pid)) s.out.push(v.pid);
    delete s.locks[v.pid];
    s.buzz = null;
    s.verdict = null;
    s.phase = 'play';
    const c = s.clock;
    c.remaining = Math.min(c.base, c.remaining + WRONG_GRACE_MS);
    c.since = Date.now();
    this.retime();
    this.emit();
  }

  reveal(winner) {
    const s = this.s;
    this.clearTimer();
    s.phase = 'reveal';
    s.buzz = null;
    s.countdown = false;
    s.clueIntro = false;
    const clues = s.card.clues;
    const result = {
      winner: null,
      points: 0,
      letter: null,
      cardId: s.card.id,
      sheet: s.order.map((pid) => {
        const answers = s.answers[pid] || ['', '', '', ''];
        return {
          pid,
          answers,
          correct: answers.map((a, i) => !!a && isCorrect(a, { link: clues[i].a, alts: [] })),
        };
      }),
    };
    const p = winner && s.players[winner];
    if (p) {
      const pts = 4 - Math.max(0, Math.min(3, s.qIdx));
      p.score += pts;
      result.winner = winner;
      result.points = pts;
      if (p.letters < LETTERS.length) {
        result.letter = LETTERS[p.letters];
        p.letters++;
      }
    }
    s.result = result;
    s.history.push(s.card.id);
    this.schedule(REVEAL_MS, 'nextCard');
    this.emit();
  }

  finish() {
    const s = this.s;
    this.clearTimer();
    Object.assign(s, { phase: 'over', card: null, buzz: null, verdict: null, clock: null, countdown: false });
    this.emit();
  }

  /* ---------------- host controls ---------------- */

  skip() {
    const s = this.s;
    if (s.phase === 'intro') { clearTimeout(this.timer); return this.run('firstQuestion'); }
    if (s.phase === 'play' && s.clueIntro) { clearTimeout(this.timer); s.paused = false; return this.startClueClock(); }
    if (s.phase === 'play') { clearTimeout(this.timer); s.paused = false; return this.advance(); }
    if (s.phase === 'verdict') { clearTimeout(this.timer); return this.run('applyVerdict'); }
    if (s.phase === 'reveal') { clearTimeout(this.timer); return this.run('nextCard'); }
  }

  togglePause() {
    const s = this.s;
    if (!['intro', 'play', 'reveal'].includes(s.phase)) return;
    const onClock = s.phase === 'play' && !s.countdown && !s.clueIntro;
    if (s.paused) {
      s.paused = false;
      if (onClock) { s.clock.since = Date.now(); this.retime(); } else if (s.pending) this.schedule(s.remaining, s.pending);
    } else {
      if (onClock) this.settle();
      else s.remaining = Math.max(0, s.endsAt - Date.now());
      clearTimeout(this.timer);
      s.paused = true;
    }
    this.emit();
  }

  skipCard() {
    if (['intro', 'play', 'buzzed', 'verdict'].includes(this.s.phase)) this.reveal(null);
  }

  endGame() {
    if (this.s.phase !== 'lobby') this.finish();
  }

  toLobby() {
    const s = this.s;
    this.clearTimer();
    Object.assign(s, { phase: 'lobby', card: null, deck: [], cardNo: 0, result: null, verdict: null, buzz: null, out: [], locks: {}, answers: {}, clock: null, countdown: false });
    s.order = s.order.filter((id) => s.players[id].connected || id === s.hostId);
    for (const id of Object.keys(s.players)) if (!s.order.includes(id)) delete s.players[id];
    for (const id of s.order) { s.players[id].score = 0; s.players[id].letters = 0; }
    this.emit();
  }

  /* ---------------- snapshot ---------------- */

  publicState() {
    const s = this.s;
    const c = s.card;
    const now = Date.now();
    let card = null;
    if (c && CARD_PHASES.includes(s.phase)) {
      const all = s.phase === 'reveal';
      card = {
        id: c.id,
        custom: !!c.custom,
        catName: c.catName,
        catEmoji: c.catEmoji,
        catColor: c.catColor,
        questions: c.clues.map((cl, i) => (all || i <= s.qIdx ? cl.q : null)),
        answers: all ? c.clues.map((cl) => cl.a) : null,
        hint: all || s.qIdx >= CLUE_STAGE ? c.hint : null,
        linkWords: all || s.qIdx >= CLUE_STAGE ? String(c.link).trim().split(/\s+/).length : null,
        hintAuto: !!c.hintAuto,
        link: all ? c.link : null,
      };
    }
    const elig = s.phase === 'lobby' ? [] : this.eligibleIds();
    let timer = null;
    if (s.phase === 'play' && s.clock && !s.countdown && !s.clueIntro) {
      const rem = s.paused ? s.clock.remaining : Math.max(0, s.clock.remaining - (now - s.clock.since) * s.clock.rate);
      timer = { kind: 'clock', base: s.clock.base, rate: s.clock.rate, endsAt: now + rem / s.clock.rate, remaining: rem };
    } else if (s.pending || (s.paused && s.remaining)) {
      timer = { kind: s.countdown ? 'countdown' : 'plain', base: s.duration, rate: 1, endsAt: s.endsAt, remaining: s.paused ? s.remaining : Math.max(0, s.endsAt - now) };
    }
    return {
      t: 'state',
      seq: s.seq,
      now,
      code: s.code,
      phase: s.phase,
      hostId: s.hostId,
      settings: {
        mode: s.settings.mode,
        length: s.settings.length,
        speed: s.settings.speed,
        judging: s.settings.judging,
        tv: s.settings.tv,
        cats: s.settings.cats,
        packNames: s.settings.packNames || [],
      },
      players: s.order.map((id) => {
        const p = s.players[id];
        return {
          id, name: p.name, avatar: p.avatar, char: p.char || CHAR_IDS[0], color: p.color, score: p.score, letters: p.letters, connected: p.connected,
          out: s.out.includes(id),
          lockedIn: !!s.locks[id],
          typing: s.phase === 'play' && this.isTyping(id),
        };
      }),
      lockCount: elig.filter((id) => s.locks[id]).length,
      eligibleCount: elig.length,
      cardNo: s.cardNo,
      total: s.settings.mode === 'points' ? s.total : null,
      card,
      qIdx: s.qIdx,
      countdown: s.countdown,
      clueIntro: s.clueIntro,
      timer,
      paused: s.paused,
      buzz: s.buzz,
      verdict: s.verdict,
      result: s.result,
    };
  }
}
