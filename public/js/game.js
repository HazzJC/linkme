// Host-side game engine. Runs only in the host's browser and is the single
// source of truth; everyone else renders the public snapshot it broadcasts.
import { isCorrect } from './judge.js';
import { LETTERS, MAX_PLAYERS, COLORS } from './store.js';

export const SPEEDS = {
  relaxed: { label: 'Relaxed', q: 10000, a: 3500, final: 20000, answer: 25000 },
  normal: { label: 'Normal', q: 7500, a: 2500, final: 15000, answer: 20000 },
  quick: { label: 'Quick', q: 5000, a: 1800, final: 10000, answer: 15000 },
};
const INTRO_MS = 2600;
const VERDICT_MS = 2800;
const REVEAL_MS = 16000;
const CARD_PHASES = ['intro', 'clues', 'buzzed', 'verdict', 'reveal'];

export function defaultSettings(cats) {
  return {
    cats,
    packs: [],
    mode: 'linkme', // 'linkme' = first to spell L-I-N-K-M-E, 'points' = fixed number of cards
    length: 12,
    speed: 'normal',
    judging: 'auto', // 'auto' = type answers, 'host' = shout it out, host judges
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

export class Game {
  constructor({ code, host, settings, onChange, buildDeck }) {
    this.onChange = onChange;
    this.buildDeck = buildDeck;
    this.host = host;
    this.timer = null;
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
      clueIdx: -1,
      stage: null,
      pending: null,
      endsAt: 0,
      duration: 0,
      remaining: 0,
      paused: false,
      locked: [],
      buzz: null,
      resume: null,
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
    if (g.s.pending && !g.s.paused) {
      g.s.paused = true;
      g.s.remaining = Math.max(1500, g.s.endsAt - Date.now());
    }
    return g;
  }

  get sp() { return SPEEDS[this.s.settings.speed] || SPEEDS.normal; }

  emit() {
    this.s.seq++;
    this.onChange();
  }

  /* ---------------- timers ---------------- */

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

  /* ---------------- players ---------------- */

  _addPlayer(p) {
    const s = this.s;
    let pl = s.players[p.id];
    if (pl) {
      pl.name = cleanName(p.name);
      pl.avatar = cleanAvatar(p.avatar);
      pl.connected = true;
      return 'ok';
    }
    if (s.order.length >= MAX_PLAYERS) return 'full';
    const used = new Set(s.order.map((id) => s.players[id].color));
    const color = COLORS.find((c) => !used.has(c)) || COLORS[s.order.length % COLORS.length];
    pl = { id: p.id, name: cleanName(p.name), avatar: cleanAvatar(p.avatar), color, score: 0, letters: 0, connected: true };
    s.players[p.id] = pl;
    s.order.push(p.id);
    return 'ok';
  }

  join(p) {
    const res = this._addPlayer(p);
    if (res === 'ok') this.emit();
    return res;
  }

  setConnected(pid, connected) {
    const pl = this.s.players[pid];
    if (!pl || pl.connected === connected) return;
    pl.connected = connected;
    this.emit();
  }

  kick(pid) {
    const s = this.s;
    if (!s.players[pid] || pid === s.hostId) return;
    if (s.phase === 'buzzed' && s.buzz?.pid === pid) this.setVerdict(pid, '', false, true);
    delete s.players[pid];
    s.order = s.order.filter((id) => id !== pid);
    s.locked = s.locked.filter((id) => id !== pid);
    this.emit();
  }

  isEligible(pid) {
    const pl = this.s.players[pid];
    return !!pl && pl.connected && !this.s.locked.includes(pid);
  }

  anyEligible() {
    return this.s.order.some((id) => this.isEligible(id));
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

  updateHostProfile(p) {
    this.host = p;
    const pl = this.s.players[this.s.hostId];
    if (pl) { pl.name = cleanName(p.name); pl.avatar = cleanAvatar(p.avatar); this.emit(); }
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
    // Drop anyone who left while in the lobby.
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
    s.verdict = null;
    s.result = null;
    s.buzz = null;
    s.resume = null;
    s.locked = [];
    if (this.isOver() || !s.deck.length) return this.finish();
    s.card = s.deck.shift();
    s.cardNo++;
    s.phase = 'intro';
    s.clueIdx = -1;
    s.stage = null;
    this.schedule(INTRO_MS, 'firstClue');
    this.emit();
  }

  firstClue() { this.beginClue(0); }

  beginClue(i) {
    const s = this.s;
    s.phase = 'clues';
    s.clueIdx = i;
    s.stage = 'q';
    this.schedule(this.sp.q, 'showAnswer');
    this.emit();
  }

  showAnswer() {
    this.s.stage = 'a';
    this.schedule(this.sp.a, 'advance');
    this.emit();
  }

  advance() {
    const s = this.s;
    if (s.clueIdx < 3) return this.beginClue(s.clueIdx + 1);
    s.stage = 'final';
    this.schedule(this.sp.final, 'timeUp');
    this.emit();
  }

  timeUp() { this.reveal(null); }

  buzz(pid) {
    const s = this.s;
    if (s.phase !== 'clues' || s.paused || !this.isEligible(pid)) return false;
    s.resume = { action: s.pending, remaining: Math.max(0, s.endsAt - Date.now()) };
    this.clearTimer();
    s.phase = 'buzzed';
    s.buzz = { pid, at: Date.now() };
    if (s.settings.judging === 'auto') this.schedule(this.sp.answer, 'answerTimeout');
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
    if (!s.locked.includes(v.pid)) s.locked.push(v.pid);
    s.buzz = null;
    s.verdict = null;
    if (!this.anyEligible()) return this.reveal(null);
    const r = s.resume || { action: 'advance', remaining: 0 };
    s.resume = null;
    s.phase = 'clues';
    this.schedule(r.remaining + 1200, r.action || 'advance');
    this.emit();
  }

  reveal(winner) {
    const s = this.s;
    this.clearTimer();
    s.phase = 'reveal';
    s.buzz = null;
    const result = { winner: null, points: 0, letter: null, cardId: s.card.id };
    const p = winner && s.players[winner];
    if (p) {
      const pts = 4 - Math.max(0, Math.min(3, s.clueIdx));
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
    s.phase = 'over';
    s.card = null;
    s.buzz = null;
    s.verdict = null;
    this.emit();
  }

  /* ---------------- host controls ---------------- */

  skip() {
    const s = this.s;
    if (s.phase === 'intro') return this.run('firstClue');
    if (s.phase === 'clues' && s.pending) { const a = s.pending; clearTimeout(this.timer); return this.run(a); }
    if (s.phase === 'verdict') { clearTimeout(this.timer); return this.run('applyVerdict'); }
    if (s.phase === 'reveal') { clearTimeout(this.timer); return this.run('nextCard'); }
  }

  togglePause() {
    const s = this.s;
    if (!s.pending || !['intro', 'clues', 'reveal'].includes(s.phase)) return;
    if (s.paused) {
      this.schedule(s.remaining, s.pending);
    } else {
      clearTimeout(this.timer);
      s.remaining = Math.max(0, s.endsAt - Date.now());
      s.paused = true;
    }
    this.emit();
  }

  skipCard() {
    if (['intro', 'clues', 'buzzed', 'verdict'].includes(this.s.phase)) this.reveal(null);
  }

  endGame() {
    if (this.s.phase !== 'lobby') this.finish();
  }

  toLobby() {
    const s = this.s;
    this.clearTimer();
    s.phase = 'lobby';
    s.card = null;
    s.deck = [];
    s.cardNo = 0;
    s.result = null;
    s.verdict = null;
    s.buzz = null;
    s.locked = [];
    s.order = s.order.filter((id) => s.players[id].connected || id === s.hostId);
    for (const id of Object.keys(s.players)) if (!s.order.includes(id)) delete s.players[id];
    for (const id of s.order) { s.players[id].score = 0; s.players[id].letters = 0; }
    this.emit();
  }

  /* ---------------- snapshot ---------------- */

  publicState() {
    const s = this.s;
    const c = s.card;
    let card = null;
    if (c && CARD_PHASES.includes(s.phase)) {
      const all = s.phase === 'reveal';
      card = {
        id: c.id,
        custom: !!c.custom,
        cat: c.cat,
        catName: c.catName,
        catEmoji: c.catEmoji,
        catColor: c.catColor,
        link: all ? c.link : null,
        clues: c.clues.map((cl, i) => ({
          q: all || i <= s.clueIdx ? cl.q : null,
          a: all || i < s.clueIdx || (i === s.clueIdx && (s.stage === 'a' || s.stage === 'final')) ? cl.a : null,
        })),
      };
    }
    return {
      t: 'state',
      seq: s.seq,
      now: Date.now(),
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
        return { id, name: p.name, avatar: p.avatar, color: p.color, score: p.score, letters: p.letters, connected: p.connected, locked: s.locked.includes(id) };
      }),
      cardNo: s.cardNo,
      total: s.settings.mode === 'points' ? s.total : null,
      card,
      clueIdx: s.clueIdx,
      stage: s.stage,
      endsAt: s.endsAt,
      duration: s.duration,
      remaining: s.paused ? s.remaining : Math.max(0, s.endsAt - Date.now()),
      paused: s.paused,
      buzz: s.buzz,
      verdict: s.verdict,
      result: s.result,
    };
  }
}
