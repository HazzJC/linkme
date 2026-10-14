import { store, getProfile, saveProfile, voterId, LETTERS, MAX_PLAYERS, shuffle } from './store.js';
import { HostNet, ClientNet, newRoomCode, normalizeCode } from './net.js';
import { Game, defaultSettings, SPEEDS, CLUE_STAGE } from './game.js';
import { CATEGORIES, CARDS, catInfo, countByCat, autoHint } from './cards.js';
import { loadPacks, packCards } from './packs.js';
import { sfx, unlockAudio, isMuted, setMuted } from './sfx.js';
import { esc, patch, toast, modal, confirmModal, copyText, qrSvg, floatEmoji, confetti } from './ui.js';
import { renderPacks } from './packs-ui.js';
import { renderRankings, fetchRankings } from './rankings-ui.js';
import { CHARACTERS, charSvg, charFor } from './characters.js';
import { linkyHtml, quip } from './mascot.js';
import { icon, sticker, REACTIONS } from './icons.js';

const app = document.getElementById('app');

const S = {
  profile: getProfile(),
  screen: 'home',
  role: null, // 'host' | 'player'
  code: null,
  game: null,
  hostNet: null,
  client: null,
  view: null,
  offsets: [],
  offset: 0,
  net: 'online',
  votes: store.get('votes', {}),
  rankings: null,
  group: null,
  lastReact: {},
  myLastReact: 0,
  lastTick: null,
  seenSlots: new Set(),
  drafts: {}, // `${room}:${card}:${question}` -> my written answer
  draftT: null,
};

/* ================================================================ helpers */

// Two interlocked links: B passes over A at the top crossing, A over B at the bottom.
const CHAIN_SVG = (() => {
  const link = (x, col) => `<rect x="${x}" y="19" width="40" height="26" rx="13" fill="none" stroke="#160d2e" stroke-width="11"/>
    <rect x="${x}" y="19" width="40" height="26" rx="13" fill="none" stroke="${col}" stroke-width="5.5"/>
    <rect x="${x}" y="19" width="40" height="26" rx="13" fill="none" stroke="url(#chr-shade)" stroke-width="5.5"/>
    <path d="M${x + 4} 30c0-5 3-8.5 8-9.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".75"/>`;
  const over = 'M44.6 37.9A13 13 0 0 1 35.3 44.8';
  return `<svg viewBox="0 0 80 64" aria-hidden="true"><g transform="rotate(-28 40 32)">
    ${link(6, '#ff4f8b')}${link(34, '#ffc93c')}
    <path d="${over}" fill="none" stroke="#160d2e" stroke-width="11"/><path d="${over}" fill="none" stroke="#ff4f8b" stroke-width="5.5"/><path d="${over}" fill="none" stroke="#d63a73" stroke-width="5.5" opacity=".35"/>
  </g></svg>`;
})();

const SPARK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.6 7.2 7.4 2.8-7.4 2.8L12 22.5l-2.6-8.2L2 11.5l7.4-2.8z" fill="currentColor" stroke="#160d2e" stroke-width="2" stroke-linejoin="round"/></svg>';

function logoHtml(small = false) {
  const word = (w, off) => [...w].map((ch, i) => `<span style="--i:${i + off}">${ch}</span>`).join('');
  const deco = small ? '' : `<svg class="bswoosh" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true"><path d="M6 20C70 6 180 4 294 14" fill="none" stroke="#160d2e" stroke-width="11" stroke-linecap="round"/><path d="M6 20C70 6 180 4 294 14" fill="none" stroke="#19d3c5" stroke-width="5" stroke-linecap="round"/></svg>
    <i class="bspark k1">${SPARK_SVG}</i><i class="bspark k2">${SPARK_SVG}</i><i class="bspark k3">${SPARK_SVG}</i>`;
  return `<h1 class="brand ${small ? 'sm' : ''}" aria-label="LinkMe"><span class="bw" aria-hidden="true">${word('Link', 0)}</span><span class="bchain">${CHAIN_SVG}</span><span class="bw bw2" aria-hidden="true">${word('Me', 5)}</span>${deco}</h1>`;
}

// One character avatar. `p` is a player (or profile) with a `char` id.
function charHtml(p, mood = 'idle', size = '') {
  return `<span class="cav ${size}" style="--pc:${p?.color || charFor(p?.char).colour}">${charSvg(p?.char, mood, { seed: p?.id || p?.name || '' })}</span>`;
}

// How a player's character should look right now, derived from public state.
function moodFor(p, v = S.view) {
  if (!p || !v) return 'idle';
  if (!p.connected) return 'out';
  const r = v.result;
  if (v.phase === 'over') {
    const top = [...v.players].sort((a, b) => b.letters - a.letters || b.score - a.score)[0];
    return top?.id === p.id ? 'winner' : 'idle';
  }
  if (v.phase === 'reveal') {
    if (r?.winner === p.id) return 'winner';
    const row = r?.sheet?.find((x) => x.pid === p.id);
    const n = row ? row.correct.filter(Boolean).length : 0;
    return n >= 3 ? 'happy' : p.out ? 'out' : 'idle';
  }
  if (v.phase === 'verdict' && v.verdict?.pid === p.id) return v.verdict.correct ? 'happy' : 'wrong';
  if (v.phase === 'buzzed' && v.buzz?.pid === p.id) return 'shout';
  if (p.out) return 'out';
  if (v.phase === 'play') {
    if (p.lockedIn) return 'locked';
    if (p.typing) return 'thinking';
  }
  return 'idle';
}

function lettersHtml(n, pop = false) {
  return `<span class="letters">${LETTERS.map((l, i) => `<i class="${i < n ? 'got' : ''} ${pop && i === n - 1 ? 'pop' : ''}">${l}</i>`).join('')}</span>`;
}

function shareUrl(code = S.code) {
  return `${location.origin}${location.pathname}?room=${code}`;
}

function me() {
  return S.view?.players.find((p) => p.id === S.profile.id) || null;
}

function isHost() { return S.role === 'host'; }

function amPlaying() { return !!me(); }

function playerById(id) { return S.view?.players.find((p) => p.id === id); }

function hostNow() { return Date.now() + S.offset; }

function setUrl(code) {
  const url = code ? `${location.pathname}?room=${code}` : location.pathname;
  history.replaceState(null, '', url);
}

function overlay(msg) {
  let el = document.getElementById('overlay');
  if (!msg) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'overlay';
    el.className = 'overlay-msg';
    document.body.appendChild(el);
  }
  el.innerHTML = `<div class="panel center" style="max-width:360px"><div class="spinner"></div><b>${esc(msg)}</b></div>`;
}

function charPickHtml(justPicked = false) {
  const p = S.profile;
  const c = charFor(p.char);
  return `
    <div class="char-hero">
      ${charHtml({ char: c.id, id: 'me-preview' }, justPicked ? 'happy' : 'wave', 'xl')}
      <div>
        <div class="ch-name">${esc(c.name)}</div>
        <div class="ch-tag">${esc(c.tagline)}</div>
        <div class="ch-catch">“${esc(c.catchphrase)}”</div>
      </div>
    </div>
    <div class="char-grid" role="radiogroup" aria-label="Choose your character">
      ${CHARACTERS.map((ch) => `<button type="button" role="radio" aria-checked="${ch.id === c.id}" aria-label="${esc(ch.name)}" class="${ch.id === c.id ? 'on' : ''}" style="--c:${ch.colour}" data-act="char" data-v="${ch.id}">
        <span class="cav" style="--pc:${ch.colour}">${charSvg(ch.id, 'idle', { seed: 'pick', title: false })}</span>${esc(ch.name.split(' ').pop())}</button>`).join('')}
    </div>`;
}

function profileHtml() {
  const p = S.profile;
  return `
    <div class="panel">
      <label class="label" for="nm">Your name</label>
      <input id="nm" class="input" data-field="name" maxlength="16" autocomplete="nickname" placeholder="e.g. Quiz Wizard" value="${esc(p.name)}" />
      <span class="label" style="margin-top:1rem">Pick your character</span>
      <div id="char-pick">${charPickHtml()}</div>
    </div>`;
}

function needName() {
  if (S.profile.name.trim()) return false;
  toast('Pick a name first!', 'err');
  const inp = document.getElementById('nm');
  inp?.focus();
  return true;
}

/* ================================================================ screens */

function renderHome() {
  S.screen = 'home';
  S.group = null;
  document.body.classList.remove('tv');
  app.innerHTML = `
    <section class="screen home">
      <div class="hero">
        ${logoHtml()}
        <p class="tagline">Four clues. <b>One link.</b> Up to 16 friends.</p>
        ${linkyHtml('excited', quip('home', Date.now() / 60000))}
      </div>
      ${profileHtml()}
      <div class="home-actions">
        <button class="btn btn-big btn-pink btn-block" data-act="host">${icon('mic')} Host a game</button>
        <form class="join-row" data-form="join">
          <input class="input mono" name="code" placeholder="LINK-123" maxlength="9" autocomplete="off" autocapitalize="characters" aria-label="Room code" />
          <button class="btn btn-sun" type="submit">Join</button>
        </form>
      </div>
      <div class="home-links">
        <button class="btn btn-ghost btn-sm" data-act="packs">${icon('tools')} Pack creator</button>
        <button class="btn btn-ghost btn-sm" data-act="rankings">${icon('chart')} Card rankings</button>
        <button class="btn btn-ghost btn-sm" data-act="help">${icon('help')} How to play</button>
      </div>
      <p class="foot">${CARDS.length} cards · ${CATEGORIES.length} categories · peer-to-peer, no sign-up.<br/>Inspired by the board game Linkee.</p>
    </section>`;
}

function renderJoin(code) {
  S.screen = 'join';
  app.innerHTML = `
    <section class="screen home">
      <div class="hero">
        ${logoHtml()}
        <p class="tagline">You've been invited to <b>${esc(code)}</b></p>
        ${linkyHtml('excited', 'Pick a name and a character, then hop in!')}
      </div>
      ${profileHtml()}
      <button class="btn btn-big btn-pink btn-block" data-act="join" data-code="${esc(code)}">Join ${esc(code)} ${icon('arrow-right')}</button>
      <div class="home-links">
        <button class="btn btn-ghost btn-sm" data-act="home">${icon('arrow-left')} Back</button>
        <button class="btn btn-ghost btn-sm" data-act="help">${icon('help')} How to play</button>
      </div>
    </section>`;
  if (!S.profile.name) setTimeout(() => document.getElementById('nm')?.focus(), 50);
}

function showHelp() {
  modal(`
    <div class="how">
      <h2>How to play LinkMe</h2>
      <ol>
        <li>Each card has <b>four questions</b>, shown one at a time. <b>Write your answer</b> and hit <b>${icon('lock')} Lock in</b>. Nobody sees the answers until the end — they're your clues.</li>
        <li>The four answers share a hidden <b>link</b>. The moment you think you know it, hit <b>${icon('link')} LINK IT!</b> and type it in.</li>
        <li>Link it early for more points: <b>4 pts</b> during question 1, down to <b>1 pt</b> at the final clue.</li>
        <li>Wrong link? You're out until the next card — everyone else plays on.</li>
        <li>The timer speeds up as more players lock in. When <b>everyone</b> has locked in, it's <b>3‑2‑1</b> and on to the next question.</li>
        <li>After question 4 comes a <b>final clue</b> showing the shape of the link.</li>
        <li>Win a card, earn a letter. In <b>Race to LINKME</b>, the first to spell <b>L‑I‑N‑K‑M‑E</b> wins.</li>
        <li>At the end of each card, see everyone's answers — then vote ${icon('thumb-up')} or ${icon('thumb-down')} on the card.</li>
      </ol>
      <div class="example">
        <b>Example:</b> the answers are Red · 1989 · Fearless · Folklore — the link is <b>Taylor Swift albums</b>.
      </div>
      <p class="small" style="margin-top:1rem"><b>Living room?</b> Host on a laptop hooked up to the TV, switch on <b>TV screen mode</b>, and everyone plays from their phones by scanning the QR code.</p>
    </div>`);
}

function showShare() {
  const url = shareUrl();
  const m = modal(`
    <div class="qr-modal">
      <h2>Invite friends</h2>
      <div class="qr-box">${qrSvg(url)}</div>
      <div class="room-code-big">${esc(S.code)}</div>
      <div class="url-box">${esc(url)}</div>
      <div class="row" style="justify-content:center">
        <button class="btn btn-sun" data-copy>${icon('copy')} Copy link</button>
        ${navigator.share ? `<button class="btn btn-teal" data-share>${icon('share')} Share</button>` : ''}
      </div>
      <p class="small" style="margin:0">Point a phone camera at the QR code to join instantly.</p>
    </div>`);
  m.el.querySelector('[data-copy]').addEventListener('click', doCopy);
  m.el.querySelector('[data-share]')?.addEventListener('click', doShare);
}

async function doCopy() {
  const ok = await copyText(shareUrl());
  toast(ok ? 'Invite link copied!' : 'Could not copy — long-press the link instead.', ok ? 'ok' : 'err');
}

async function doShare() {
  try { await navigator.share({ title: 'Join my LinkMe game', text: `Join my LinkMe quiz — room ${S.code}`, url: shareUrl() }); } catch { /* cancelled */ }
}

/* ================================================================ hosting */

function hostSettings() {
  const saved = store.get('hostSettings', null);
  const base = defaultSettings(CATEGORIES.map((c) => c.id));
  if (!saved) return base;
  const s = { ...base, ...saved };
  s.cats = (s.cats || []).filter((id) => CATEGORIES.some((c) => c.id === id));
  // Switch on categories added since these settings were saved.
  const known = new Set(saved.knownCats || CATEGORIES.map((c) => c.id).filter((id) => !['lol', 'classic', 'anime', 'movies', 'football', 'nostalgia'].includes(id)));
  for (const c of CATEGORIES) if (!known.has(c.id) && !s.cats.includes(c.id)) s.cats.push(c.id);
  s.knownCats = CATEGORIES.map((c) => c.id);
  if (!s.cats.length) s.cats = base.cats;
  const packIds = new Set(loadPacks().map((p) => p.id));
  s.packs = (s.packs || []).filter((id) => packIds.has(id));
  s.packNames = loadPacks().filter((p) => s.packs.includes(p.id)).map((p) => p.name);
  return s;
}

function persistSettings() {
  if (S.game) store.set('hostSettings', S.game.s.settings);
}

function isBad(id) {
  const r = S.rankings?.[id];
  return !!r && (r.up + r.down) >= 3 && r.up - r.down <= -3;
}

function buildDeck(settings) {
  const cats = new Set(settings.cats);
  let pool = CARDS.filter((c) => cats.has(c.cat));
  if (settings.skipBad) pool = pool.filter((c) => !isBad(c.id));
  pool = pool.map((c) => {
    const ci = catInfo(c.cat);
    return { ...c, catName: ci.name, catIcon: ci.icon, catColor: ci.color, hint: c.hint || autoHint(c.link), hintAuto: !c.hint };
  });
  const custom = packCards(settings.packs || []);
  const played = new Set(store.get('played', []));
  const fresh = shuffle([...pool.filter((c) => !played.has(c.id)), ...custom]);
  const stale = shuffle(pool.filter((c) => played.has(c.id)));
  return [...fresh, ...stale];
}

function deckSize(settings) {
  const cats = new Set(settings.cats);
  const n = CARDS.filter((c) => cats.has(c.cat) && !(settings.skipBad && isBad(c.id))).length;
  return n + packCards(settings.packs || []).length;
}

function hostProfile() {
  return { id: S.profile.id, name: S.profile.name, avatar: S.profile.avatar, char: S.profile.char };
}

function makeHostNet() {
  return new HostNet({
    onMessage: onHostMessage,
    onLeave: (pid) => {
      if (!S.game) return;
      if (S.game.s.phase === 'lobby') S.game.kick(pid);
      else S.game.setConnected(pid, false);
    },
    onStatus: (st) => { S.net = st === 'signal-lost' ? 'bad' : 'online'; renderRoom(); },
  });
}

async function startHosting() {
  if (needName()) return;
  overlay('Opening a room…');
  let net = null;
  let code = null;
  for (let i = 0; i < 6; i++) {
    code = newRoomCode();
    net = makeHostNet();
    try { await net.start(code); break; } catch (e) {
      net.destroy();
      net = null;
      if (e?.type !== 'unavailable-id') { overlay(null); toast(`Couldn't open a room: ${e?.message || e}`, 'err'); return; }
    }
  }
  overlay(null);
  if (!net) { toast('Could not find a free room code — try again.', 'err'); return; }
  S.role = 'host';
  S.code = code;
  S.hostNet = net;
  S.game = new Game({ code, host: hostProfile(), settings: hostSettings(), onChange: onGameChange, buildDeck });
  setUrl(code);
  onGameChange();
  fetchRankings().then((r) => { S.rankings = r?.votes || null; renderRoom(); });
}

async function resumeHosting(code, saved) {
  overlay('Reopening your room…');
  const net = makeHostNet();
  let ok = false;
  for (let i = 0; i < 8 && !ok; i++) {
    try { await net.start(code); ok = true; } catch (e) {
      if (e?.type !== 'unavailable-id') break;
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
  overlay(null);
  if (!ok) {
    net.destroy();
    store.sdel(`host:${code}`);
    toast('Could not reopen the room — start a new one.', 'err');
    setUrl(null);
    renderHome();
    return;
  }
  S.role = 'host';
  S.code = code;
  S.hostNet = net;
  S.game = Game.restore(saved, { host: hostProfile(), onChange: onGameChange, buildDeck });
  onGameChange();
  if (S.game.s.paused) toast('Room restored — press Resume when everyone is back.', 'ok');
  fetchRankings().then((r) => { S.rankings = r?.votes || null; });
}

let persistT = null;
function onGameChange() {
  const pub = S.game.publicState();
  S.hostNet?.broadcast(pub);
  applyState(pub);
  clearTimeout(persistT);
  persistT = setTimeout(() => store.sset(`host:${S.code}`, S.game.s), 400);
  if (pub.phase === 'reveal' && pub.result && !pub.card.custom) {
    const played = store.get('played', []);
    if (!played.includes(pub.result.cardId)) {
      played.push(pub.result.cardId);
      store.set('played', played.slice(-600));
    }
  }
}

function onHostMessage(rec, msg) {
  const g = S.game;
  if (!g) return;
  if (msg.t === 'join') {
    const p = { id: String(msg.id || '').slice(0, 24), name: msg.name, avatar: msg.avatar, char: msg.char };
    if (!p.id || p.id === S.profile.id) { S.hostNet.sendTo(rec, { t: 'error', code: 'dupe' }); return; }
    const res = g.join(p);
    if (res === 'full') { S.hostNet.sendTo(rec, { t: 'error', code: 'full' }); return; }
    S.hostNet.bind(rec, p.id);
    S.hostNet.sendTo(rec, g.publicState());
    return;
  }
  if (rec.pid) handleAction(rec.pid, msg);
}

function handleAction(pid, msg) {
  const g = S.game;
  switch (msg.t) {
    case 'buzz': g.buzz(pid); break;
    case 'lock': g.lock(pid, Number(msg.q), msg.text); break;
    case 'unlock': g.unlock(pid, Number(msg.q)); break;
    case 'draft': g.draft(pid, Number(msg.q), msg.text); break;
    case 'answer': g.answer(pid, msg.text); break;
    case 'react': {
      const now = Date.now();
      if (now - (S.lastReact[pid] || 0) < 600 || !REACTIONS.includes(msg.e)) return;
      S.lastReact[pid] = now;
      const out = { t: 'react', pid, e: msg.e };
      S.hostNet.broadcast(out);
      showReaction(out);
      break;
    }
    default: break;
  }
}

// Every player action (including the host's own) goes through here.
function act(msg) {
  if (isHost()) handleAction(S.profile.id, msg);
  else S.client?.send(msg);
}

/* ================================================================ joining */

function joinRoom(code) {
  if (needName()) return;
  S.role = 'player';
  S.code = code;
  store.sset(`joined:${code}`, true);
  setUrl(code);
  overlay(`Connecting to ${code}…`);
  S.client = new ClientNet({
    onOpen: () => S.client.send({ t: 'join', id: S.profile.id, name: S.profile.name, avatar: S.profile.avatar, char: S.profile.char }),
    onMessage: onClientMessage,
    onStatus: (st) => {
      S.net = st === 'online' ? 'online' : 'bad';
      if (S.screen === 'room') renderRoom();
    },
    onFail: (why) => {
      overlay(null);
      toast(why === 'not-found' ? `Room ${code} wasn't found. Check the code?` : 'The host has left — game over.', 'err');
      leaveRoom(true);
    },
  });
  S.client.connect(code).catch((e) => { overlay(null); toast(e.message, 'err'); leaveRoom(true); });
}

function onClientMessage(msg) {
  if (msg.t === 'state') { overlay(null); applyState(msg); return; }
  if (msg.t === 'react') { showReaction(msg); return; }
  if (msg.t === 'error') {
    overlay(null);
    const why = { full: 'That room is full (16 players max).', kicked: 'The host removed you from the room.', dupe: 'You are already the host of this room in another tab.' }[msg.code] || 'Could not join.';
    toast(why, 'err');
    leaveRoom(true);
  }
}

function showReaction({ pid, e }) {
  const p = playerById(pid);
  floatEmoji(sticker(e), p?.name || '');
  sfx.pop();
}

async function leaveRoom(silent = false) {
  if (!silent) {
    const ok = await confirmModal(
      isHost() ? 'End the game?' : 'Leave the game?',
      isHost() ? 'You are the host — leaving closes the room for everyone.' : 'You can rejoin with the same link while the game is running.',
      isHost() ? 'End game' : 'Leave',
    );
    if (!ok) return;
  }
  if (isHost()) {
    store.sdel(`host:${S.code}`);
    S.hostNet?.destroy();
    clearTimeout(S.game?.timer);
  } else {
    store.sdel(`joined:${S.code}`);
    S.client?.destroy();
  }
  Object.assign(S, { role: null, code: null, game: null, hostNet: null, client: null, view: null, offsets: [], offset: 0, group: null });
  overlay(null);
  renderFx('');
  setUrl(null);
  renderHome();
}

/* ================================================================ state to UI */

function applyState(pub) {
  if (!isHost()) {
    S.offsets.push(pub.now - Date.now());
    if (S.offsets.length > 10) S.offsets.shift();
    S.offset = Math.max(...S.offsets);
  }
  const prev = S.view;
  S.view = pub;
  if (!prev && !isHost() && pub.phase !== 'lobby' && pub.phase !== 'over') {
    toast('Game in progress — you\'re in! Answer the current question or hit LINK IT!', 'ok');
  }
  feedback(prev, pub);
  if (S.screen !== 'room') enterRoom();
  renderRoom();
}

function feedback(prev, cur) {
  if (!prev) return;
  const mine = S.profile.id;
  if (cur.players.length > prev.players.length) {
    sfx.join();
    const known = new Set(prev.players.map((p) => p.id));
    for (const p of cur.players) if (!known.has(p.id) && p.id !== mine) floatEmoji(icon('wave'), `${p.name} joined`);
  }
  if (cur.phase !== prev.phase || cur.cardNo !== prev.cardNo) {
    if (cur.phase === 'intro') {
      if (cur.cardNo === 1) sfx.start(); else sfx.drumroll();
    }
    if (cur.phase === 'buzzed') {
      sfx.buzz();
      if (cur.buzz?.pid === mine) navigator.vibrate?.(120);
    }
    if (cur.phase === 'verdict') {
      if (cur.verdict?.correct) sfx.right(); else sfx.wrong();
    }
    if (cur.phase === 'reveal') {
      if (cur.result?.winner) {
        if (prev.phase !== 'verdict') sfx.right();
        if (cur.result.winner === mine) {
          confetti(90);
          navigator.vibrate?.([60, 40, 60]);
          if (cur.result.letter) setTimeout(() => sfx.letter(), 700);
        }
      } else sfx.reveal();
      setTimeout(() => sfx.sheet(), 1100);
    }
    if (cur.phase === 'over') { sfx.win(); confetti(220); setTimeout(() => confetti(160), 900); }
  } else if (cur.phase === 'verdict' && prev.verdict && cur.verdict?.overturned && cur.verdict.correct !== prev.verdict.correct) {
    if (cur.verdict.correct) sfx.right(); else sfx.wrong();
  }
  if (cur.phase === 'play' && (cur.qIdx !== prev.qIdx || prev.phase === 'intro')) {
    // The previous question ran out of time (rather than everyone locking in).
    const timedOut = prev.phase === 'play' && !prev.countdown && cur.qIdx > prev.qIdx;
    if (timedOut) sfx.timeUp();
    const lag = timedOut ? 350 : 0;
    if (cur.qIdx >= CLUE_STAGE && cur.clueIntro) {
      setTimeout(() => sfx.drumroll(), lag);
      setTimeout(() => sfx.tear(), lag + 1300);
      setTimeout(() => sfx.clueReveal(), lag + 1900);
    } else {
      setTimeout(() => (cur.qIdx >= CLUE_STAGE ? sfx.clueReveal() : (sfx.deal(), sfx.clue())), lag);
    }
  } else if (cur.phase === 'play') {
    const meNow = cur.players.find((p) => p.id === mine);
    const meBefore = prev.players.find((p) => p.id === mine);
    if (meNow?.lockedIn && !meBefore?.lockedIn) sfx.lock();
    else if (meBefore?.lockedIn && !meNow?.lockedIn && !meNow?.out) sfx.unlock();
    else if (cur.lockCount > prev.lockCount) sfx.otherLock();
    if (cur.timer?.kind === 'clock' && prev.timer?.kind === 'clock' && cur.timer.rate > prev.timer.rate + 0.2) sfx.speedup();
  }
}

function enterRoom() {
  S.screen = 'room';
  S.group = null;
  app.innerHTML = `
    <section class="room">
      <header class="topbar" id="hdr"></header>
      <div class="room-body">
        <div class="stage" id="stage"></div>
        <aside class="board" id="board" aria-label="Scoreboard"></aside>
      </div>
      <div class="dock">
        <div class="action" id="action"></div>
        <div class="hostbar" id="hostbar"></div>
      </div>
    </section>`;
}

function phaseGroup(phase) {
  if (phase === 'lobby') return 'lobby';
  if (phase === 'over') return 'over';
  return 'card';
}

function renderRoom() {
  const v = S.view;
  if (S.screen !== 'room' || !v) return;
  document.body.classList.toggle('tv', isHost() && !!v.settings.tv);

  patch(document.getElementById('hdr'), headerHtml(v));
  const board = document.getElementById('board');
  board.hidden = v.phase === 'lobby' || v.phase === 'over';
  board.parentElement.classList.toggle('solo', board.hidden);
  patch(board, board.hidden ? '' : boardHtml(v));

  const stage = document.getElementById('stage');
  const group = phaseGroup(v.phase);
  if (group !== S.group) {
    S.group = group;
    stage._html = null;
    stage.classList.remove('enter');
    void stage.offsetWidth; // restart the enter animation
    stage.classList.add('enter');
    if (group === 'lobby') stage.innerHTML = '<div class="lobby"><div id="l-hero"></div><div id="l-players"></div><div id="l-settings"></div></div>';
    if (group === 'card') stage.innerHTML = '<div id="s-head"></div><div id="s-timer"></div><div id="s-banner"></div><div id="s-main"></div>';
    if (group === 'over') stage.innerHTML = '<div id="s-over"></div>';
  }
  if (group !== 'card') renderFx('');
  if (group === 'lobby') renderLobby(v);
  if (group === 'card') renderCard(v);
  if (group === 'over') patch(document.getElementById('s-over'), overHtml(v));

  const hadFocus = document.activeElement?.id === 'q-input';
  if (patch(document.getElementById('action'), actionHtml(v))) {
    const qi = document.getElementById('q-input');
    if (qi) {
      qi.value = myAnswer(v.qIdx);
      if (hadFocus || !isTouch()) qi.focus();
    }
  }
  patch(document.getElementById('hostbar'), isHost() ? hostbarHtml(v) : '');

  const ans = document.getElementById('answer-input');
  if (ans && !ans._focused) { ans._focused = true; ans.focus(); }
}

function headerHtml(v) {
  let count = '';
  if (v.phase !== 'lobby' && v.phase !== 'over') count = `Card ${v.cardNo}${v.total ? `/${v.total}` : ''}`;
  return `
    ${logoHtml(true)}
    <button class="code-chip" data-act="share" title="Invite friends">${icon('link')} ${esc(v.code)}</button>
    <span class="card-count">${count}</span>
    <span class="spacer"></span>
    <span class="net-dot ${S.net === 'online' ? '' : 'bad'}" title="${S.net === 'online' ? 'Connected' : 'Reconnecting…'}"></span>
    ${isHost() ? `<button class="icon-btn ${v.settings.tv ? 'on' : ''}" data-act="tv" title="TV screen mode" aria-pressed="${!!v.settings.tv}">${icon('tv')}</button>` : ''}
    <button class="icon-btn" data-act="mute" title="Sound on/off">${icon(isMuted() ? 'mute' : 'volume')}</button>
    <button class="icon-btn" data-act="help" title="How to play">${icon('help')}</button>
    <button class="icon-btn" data-act="leave" title="${isHost() ? 'End game' : 'Leave'}">${icon('exit')}</button>`;
}

function boardHtml(v) {
  const sorted = [...v.players].sort((a, b) => b.letters - a.letters || b.score - a.score);
  const top = sorted[0]?.score > 0 ? sorted[0].score : -1;
  const popFor = v.phase === 'reveal' ? v.result?.winner : null;
  const leaderId = sorted[0] && (sorted[0].letters > 0 || sorted[0].score > 0) ? sorted[0].id : null;
  return sorted.map((p) => `
    <div class="pl ${p.id === S.profile.id ? 'me' : ''} ${p.connected ? '' : 'off'} ${p.out ? 'out' : ''} ${p.lockedIn && v.phase === 'play' ? 'lockedin' : ''} ${v.buzz?.pid === p.id || (v.phase === 'verdict' && v.verdict?.pid === p.id) ? 'buzzing' : ''} ${p.id === leaderId ? 'leader' : ''} ${popFor === p.id ? 'gain' : ''}" style="--pc:${p.color}">
      ${charHtml(p, moodFor(p, v))}
      ${p.typing && !p.lockedIn ? `<span class="typing" title="Typing…">${icon('pencil')}</span>` : ''}
      <span class="meta">
        <span class="nm">${esc(p.name)}</span>
        ${lettersHtml(p.letters, popFor === p.id)}
      </span>
      <span class="sc">${p.score}</span>
    </div>`).join('');
}

/* ---------------- lobby ---------------- */

function renderLobby(v) {
  const host = isHost();
  patch(document.getElementById('l-hero'), `
    <div class="panel-dark lobby-hero">
      <div class="stack">
        <span class="label">Room code</span>
        <div class="room-code-big">${esc(v.code)}</div>
        <div class="share-row">
          <button class="btn btn-sun btn-sm" data-act="copy">${icon('copy')} Copy invite link</button>
          <button class="btn btn-teal btn-sm" data-act="share">${icon('qr')} QR code</button>
          ${navigator.share ? `<button class="btn btn-ghost btn-sm" data-act="nshare">${icon('share')} Share</button>` : ''}
        </div>
        <span class="muted small">Friends open the link or scan the code — no app, no sign-up.</span>
      </div>
      ${host ? `<div class="qr-box" title="Scan to join">${qrSvg(shareUrl())}</div>` : ''}
    </div>`);

  const slots = [];
  const fresh = new Set(v.players.filter((p) => !S.seenSlots.has(p.id)).map((p) => p.id));
  for (const p of v.players) S.seenSlots.add(p.id);
  for (let i = 0; i < MAX_PLAYERS; i++) {
    const p = v.players[i];
    if (!p) { slots.push(`<div class="slot"><span class="empty">${i + 1}</span></div>`); continue; }
    slots.push(`
      <div class="slot filled ${fresh.has(p.id) ? 'new' : ''} ${p.connected ? '' : 'off'}" style="--pc:${p.color}">
        ${host && p.id !== v.hostId ? `<button class="kick" data-act="kick" data-pid="${esc(p.id)}" title="Remove ${esc(p.name)}">${icon('kick')}</button>` : ''}
        ${charHtml(p, fresh.has(p.id) ? 'wave' : p.connected ? 'idle' : 'out', 'md')}
        <span class="nm">${esc(p.name)}</span>
        ${p.id === v.hostId ? '<span class="host-tag">Host</span>' : ''}
        ${p.id === S.profile.id && p.id !== v.hostId ? '<span class="host-tag">You</span>' : ''}
      </div>`);
  }
  patch(document.getElementById('l-players'), `
    <div class="panel-dark">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:.6rem">
        <h2 style="margin:0">Players <span class="muted">${v.players.length}/${MAX_PLAYERS}</span></h2>
        ${lobbyLinky(v)}
      </div>
      <div class="players-grid">${slots.join('')}</div>
      <p class="tv-join-hint">Scan the QR code or go to <b>${esc(location.host)}</b> and enter <b>${esc(v.code)}</b></p>
    </div>`);

  patch(document.getElementById('l-settings'), host ? settingsHtml() : waitingHtml(v));
}

function lobbyLinky(v) {
  const last = v.players[v.players.length - 1];
  const text = v.players.length > 1 && last
    ? quip('joined', v.players.length, { name: last.name })
    : quip('lobby', v.players.length);
  return linkyHtml(v.players.length > 1 ? 'excited' : 'idle', text, { cls: 'lobby-linky' });
}

function waitingHtml(v) {
  const s = v.settings;
  const cats = s.cats.length === CATEGORIES.length ? 'All categories' : s.cats.map((id) => catInfo(id).name).join(', ');
  return `
    <div class="panel-dark waiting">
      <h2>Waiting for the host to start<span class="dots"><span>.</span><span>.</span><span>.</span></span></h2>
      <div class="settings-summary">
        <span>${s.mode === 'linkme' ? `${icon('flag')} Race to LINKME` : `${icon('cards')} ${s.length} cards`}</span>
        <span>${icon('timer')} ${SPEEDS[s.speed]?.label || 'Normal'}</span>
        <span>${s.judging === 'auto' ? `${icon('keyboard')} Type your answers` : `${icon('speech')} Shout your answers`}</span>
        <span>${esc(cats)}</span>
        ${s.packNames.length ? `<span>${icon('sparkle')} ${esc(s.packNames.join(', '))}</span>` : ''}
      </div>
      <p class="muted small" style="margin:.9rem 0 0">Tip: press <b>Space</b> to buzz on a keyboard.</p>
    </div>`;
}

function seg(key, options, current) {
  return `<div class="seg" role="group">${options.map(([val, label]) => `<button type="button" class="${String(current) === String(val) ? 'on' : ''}" data-act="set" data-k="${key}" data-v="${val}">${label}</button>`).join('')}</div>`;
}

function settingsHtml() {
  const s = S.game.s.settings;
  const counts = countByCat();
  const packs = loadPacks();
  const size = deckSize(s);
  const players = S.game.s.order.length;
  const bad = S.rankings ? CARDS.filter((c) => isBad(c.id)).length : 0;
  return `
    <div class="panel settings">
      <h2>Game settings</h2>
      <div class="set">
        <div class="row"><span class="label" style="margin:0">Categories</span><span class="spacer"></span>
          <button class="btn btn-sm" data-act="cats-gamer">${icon('gamepad')} Gamer night</button><button class="btn btn-sm" data-act="cats-all">All</button><button class="btn btn-sm" data-act="cats-none">None</button></div>
        <div class="chips">
          ${CATEGORIES.map((c) => `<button class="chip cat-chip ${s.cats.includes(c.id) ? 'on' : 'off'}" style="--c:${c.color}" data-act="cat" data-v="${c.id}" aria-pressed="${s.cats.includes(c.id)}">${icon(c.icon)} ${esc(c.name)} <span class="count">${counts[c.id] || 0}</span></button>`).join('')}
        </div>
      </div>
      <div class="set">
        <span class="label">Custom packs</span>
        ${packs.length ? `<div class="chips">${packs.map((p) => `<button class="chip ${s.packs.includes(p.id) ? 'on' : 'off'}" style="--c:#ffb07a" data-act="pack" data-v="${p.id}" aria-pressed="${s.packs.includes(p.id)}">${icon(p.icon || 'sparkle')} ${esc(p.name)} <span class="count">${p.cards.length}</span></button>`).join('')}</div>`
          : `<span class="hint">No custom packs yet — make one in the ${icon('tools')} Pack creator from the home screen.</span>`}
      </div>
      <div class="set">
        <span class="label">Game length</span>
        <div class="row">
          ${seg('mode', [['linkme', `${icon('flag')} Race to LINKME`], ['points', `${icon('cards')} Fixed cards`]], s.mode)}
          ${s.mode === 'points' ? seg('length', [[8, '8'], [12, '12'], [16, '16'], [24, '24']], s.length) : ''}
        </div>
        <span class="hint">${s.mode === 'linkme' ? 'Win a card, earn a letter. First to spell L-I-N-K-M-E wins.' : 'Play a set number of cards — most points wins.'}</span>
      </div>
      <div class="set">
        <span class="label">Clue speed</span>
        ${seg('speed', Object.entries(SPEEDS).map(([k, v]) => [k, v.label]), s.speed)}
      </div>
      <div class="set">
        <span class="label">Answering</span>
        ${seg('judging', [['auto', `${icon('keyboard')} Type it (auto-checked)`], ['host', `${icon('speech')} Shout it (host judges)`]], s.judging)}
      </div>
      <label class="switch"><input type="checkbox" data-act="toggle" data-k="hostPlays" ${s.hostPlays ? 'checked' : ''}/> I'm playing too (host gets a buzzer)</label>
      <label class="switch"><input type="checkbox" data-act="toggle" data-k="tv" ${s.tv ? 'checked' : ''}/> ${icon('tv')} TV screen mode (this screen is the big display)</label>
      <label class="switch"><input type="checkbox" data-act="toggle" data-k="skipBad" ${s.skipBad ? 'checked' : ''}/> Skip cards the crowd voted down${S.rankings ? ` <span class="hint">(${bad} flagged)</span>` : ''}</label>
      <button class="btn btn-big btn-pink btn-block" data-act="start" ${size && players ? '' : 'disabled'}>
        ${!players ? 'Waiting for players…' : !size ? 'Pick at least one category' : `Start game ${icon('play')} <span style="opacity:.75;font-size:.8em">${size} cards</span>`}
      </button>
    </div>`;
}

/* ---------------- in-card ---------------- */

function draftKey(q, v = S.view) {
  return `${v?.code}:${v?.cardNo}:${q}`;
}

function myAnswer(q) {
  return S.drafts[draftKey(q)] || '';
}

function isTouch() {
  return window.matchMedia('(pointer: coarse)').matches;
}

function hintHtml(card) {
  if (!card.hint) return '';
  const body = card.hintAuto
    ? `<div class="hint-tiles" aria-label="${esc(card.hint)}">${card.hint.split(' ').map((word) => `<span class="hw">${[...word].map((ch) => (ch === '_' ? '<i class="blank"></i>' : /[\p{L}\p{N}]/u.test(ch) ? `<i>${esc(ch)}</i>` : `<b>${esc(ch)}</b>`)).join('')}</span>`).join('')}</div>`
    : `<div class="hint-text">“${esc(card.hint)}”</div>`;
  const words = !card.hintAuto && card.linkWords
    ? `<div class="hint-meta">The link is ${card.linkWords} word${card.linkWords === 1 ? '' : 's'}</div>` : '';
  return `<div class="hint-card"><div class="kicker">${icon('search')} Final clue</div>${body}${words}</div>`;
}

function renderCard(v) {
  const c = v.card;
  if (!c) return;
  const stage = document.getElementById('stage');
  stage.style.setProperty('--cat', c.catColor);
  const playerOnTv = !isHost() && v.settings.tv;
  const inPlay = ['play', 'buzzed', 'verdict'].includes(v.phase);
  const pts = 4 - Math.max(0, Math.min(3, v.qIdx));
  const stageLabel = v.qIdx >= CLUE_STAGE ? `${icon('search')} Final clue` : `Question ${v.qIdx + 1} of 4`;

  patch(document.getElementById('s-head'), `
    <div class="stage-head">
      <span class="cat-badge">${icon(c.catIcon)} ${esc(c.catName)}</span>
      ${inPlay ? `<span class="cat-badge" style="--cat:var(--paper)">${stageLabel}</span>
        <span class="cat-badge" style="--cat:var(--sun)">${icon('bolt')} Link it now: ${pts} pt${pts === 1 ? '' : 's'}</span>` : ''}
      ${inPlay && v.eligibleCount ? `<span class="lock-count">${icon('lock')} ${v.lockCount}/${v.eligibleCount} locked in</span>` : ''}
      ${playerOnTv ? `<span class="look-tv">${icon('tv')} Questions are on the big screen</span>` : ''}
    </div>`);

  const t = v.timer;
  let timer = '';
  if (t && t.kind !== 'countdown' && !(v.phase === 'play' && v.clueIntro) && ['intro', 'play', 'buzzed', 'reveal'].includes(v.phase)) {
    const attrs = `data-end="${t.endsAt}" data-base="${t.base}" data-rate="${t.rate}" data-rem="${t.remaining}" data-paused="${v.paused ? 1 : 0}"`;
    timer = `<div class="row" style="flex-wrap:nowrap">
      <div class="timer ${v.paused ? 'paused' : ''} ${t.rate > 1.05 ? 'fast' : ''}" style="flex:1" ${attrs}><div class="fill"></div></div>
      ${t.rate > 1.05 && !v.paused ? `<span class="rate-chip" title="Speeding up as players lock in">${icon('faster')} ${t.rate.toFixed(1)}×</span>` : ''}
      <span class="timer-label" ${attrs}></span></div>`;
  }
  patch(document.getElementById('s-timer'), timer);
  patch(document.getElementById('s-banner'), bannerHtml(v));
  renderFx(v.phase === 'play' && v.clueIntro ? clueShowHtml(v) : '');

  let main;
  if (v.phase === 'intro') {
    main = `
      <div class="intro">
        <div class="big-num">${v.cardNo}</div>
        <div class="intro-cat"><span class="cat-badge">${icon(c.catIcon)} ${esc(c.catName)}</span></div>
        ${linkyHtml('excited', quip('cardIntro', v.cardNo, { n: v.cardNo, cat: c.catName }), { cls: 'center' })}
      </div>`;
  } else if (v.phase === 'reveal') {
    main = revealHtml(v);
  } else {
    main = questionsHtml(v, playerOnTv);
  }
  patch(document.getElementById('s-main'), main);
}

// The theatrical final-clue entrance: spotlight, envelope, typed-out clue, Linky.
function clueShowHtml(v) {
  const c = v.card;
  const n = c.linkWords || 0;
  const tiles = !c.hintAuto && n
    ? `<div class="cs-words">${Array.from({ length: n }, (_, i) => `<i style="--i:${i}"></i>`).join('')}<span>${n} word${n === 1 ? '' : 's'}</span></div>` : '';
  return `<div class="clue-show" role="dialog" aria-label="Final clue: ${esc(c.hint)}">
    <div class="cs-dim"></div>
    <div class="cs-stage">
      <div class="cs-envelope">
        <div class="env-back"></div>
        <div class="env-card">
          <div class="kicker">${icon('search')} Final clue</div>
          <div class="cs-text" data-type="${esc(c.hint)}" aria-hidden="true"></div>
          ${tiles}
        </div>
        <div class="env-front"><span class="env-seal">${icon('link')}</span></div>
        <div class="env-flap"></div>
      </div>
      <div class="cs-host">${linkyHtml('excited', quip('clue', v.cardNo))}</div>
    </div>
  </div>`;
}

// Full-screen effects live in a body-level layer so no animated ancestor can
// trap their position: fixed.
function renderFx(html) {
  const fx = document.getElementById('fx');
  if (patch(fx, html)) startTypewriters();
}

// Types out any freshly rendered clue text, letter by letter.
const TYPE_DELAY_MS = 2050;
function startTypewriters() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const el of document.querySelectorAll('.cs-text[data-type]:not([data-started])')) {
    el.dataset.started = '1';
    const text = el.dataset.type;
    if (reduced) { el.textContent = text; continue; }
    let i = 0;
    setTimeout(() => {
      const iv = setInterval(() => {
        if (!el.isConnected || i >= text.length) { clearInterval(iv); el.classList.add('done'); return; }
        i++;
        el.textContent = text.slice(0, i);
        if (text[i - 1] !== ' ') sfx.type();
      }, 42);
    }, TYPE_DELAY_MS);
  }
}

function questionsHtml(v, compact) {
  const c = v.card;
  const playing = amPlaying();
  const my = me();
  const cards = c.questions.map((q, i) => {
    if (!q) return `<div class="clue hidden"><div class="num">${i + 1}</div><div class="q">Question ${i + 1}</div></div>`;
    const current = i === v.qIdx;
    let mine = '';
    if (playing) {
      const ans = myAnswer(i);
      if (current && !my?.lockedIn) mine = '';
      else mine = `<div class="mine ${ans ? '' : 'empty'}">${icon('pencil')} ${ans ? esc(ans) : 'No answer'}</div>`;
    }
    return `
      <div class="clue ${current ? 'current fresh-q' : ''}">
        <div class="num">${i + 1}</div>
        <div class="q">${esc(q)}</div>
        ${mine}
      </div>`;
  }).join('');
  return `<div class="clues ${compact ? 'compact-clues' : ''}">${cards}${v.qIdx >= CLUE_STAGE && !v.clueIntro ? hintHtml(c) : ''}</div>`;
}

function bannerHtml(v) {
  if (v.paused) return `<div class="banner" style="background:var(--violet)"><span class="av">${icon('pause')}</span> Paused by the host</div>`;
  if (v.phase === 'play' && v.countdown && v.timer) {
    const next = v.qIdx >= CLUE_STAGE ? 'Revealing the link' : v.qIdx === 3 ? 'Final clue' : `Question ${v.qIdx + 2}`;
    return `<div class="countdown-banner">Everyone's locked in! ${next} in <span class="countdown" data-cd="${v.timer.endsAt}">3</span></div>`;
  }
  if (v.phase === 'buzzed' && v.buzz) {
    const p = playerById(v.buzz.pid);
    const mine = v.buzz.pid === S.profile.id;
    const how = v.settings.judging === 'auto' ? (mine ? 'Type the link!' : 'is typing the link…') : (mine ? 'Say the link out loud!' : 'say it out loud!');
    return `<div class="banner">${charHtml(p, 'shout', 'md')}<span><b>${mine ? 'You' : esc(p?.name || 'Someone')}</b> shouted LINK IT! ${how}</span></div>`;
  }
  if (v.phase === 'verdict' && v.verdict) {
    const vd = v.verdict;
    const p = playerById(vd.pid);
    const who = vd.pid === S.profile.id ? 'You' : esc(p?.name || 'Someone');
    const guess = vd.text ? ` <span class="guess">${esc(vd.text)}</span>` : '';
    if (vd.correct) return `<div class="banner right"><span class="av">${icon('check-circle')}</span><span><b>${who}</b>${guess} — that's the link!${vd.overturned ? ' (host\'s call)' : ''}</span></div>`;
    const why = vd.timeout ? 'ran out of time' : `${guess} — wrong link!`;
    return `<div class="banner wrong"><span class="av">${icon('x-circle')}</span><span><b>${who}</b> ${why} Out until the next card.${vd.overturned ? ' (host\'s call)' : ''}</span></div>`;
  }
  return '';
}

function revealHtml(v) {
  const c = v.card;
  const r = v.result || {};
  const w = r.winner ? playerById(r.winner) : null;
  const chars = [...(c.link || '')].map((ch, i) => `<span style="--i:${i}">${esc(ch)}</span>`).join('');
  const spelled = w && v.settings.mode === 'linkme' && w.letters >= LETTERS.length;
  const sheet = (r.sheet || []).filter((row) => playerById(row.pid));
  return `
    <div class="reveal">
      <div class="link-card">
        <div class="kicker">${icon('link')} The link was</div>
        <div class="the-link">${chars}</div>
        ${c.hint && !c.hintAuto ? `<div class="reveal-clue">${icon('search')} Clue: “${esc(c.hint)}”</div>` : ''}
      </div>
      ${w
        ? `<div class="winner">${charHtml(w, 'winner')}<span>${w.id === S.profile.id ? 'You got it!' : `${esc(w.name)} got it!`}</span><span class="pts">+${r.points} pt${r.points === 1 ? '' : 's'}${r.letter ? ` · letter ${r.letter}` : ''}</span></div>`
        : linkyHtml('sad', quip('nobody', v.cardNo), { cls: 'center' })}
      ${w ? linkyHtml('cheering', quip('correct', v.cardNo, { name: w.id === S.profile.id ? 'You' : w.name }), { cls: 'center' }) : ''}
      ${spelled ? `<div class="winner" style="color:var(--sun);font-size:1.5rem">${icon('party')} ${esc(w.name)} spelled LINKME!</div>` : ''}
      <div class="sheet-wrap">
        <table class="sheet">
          <thead>
            <tr><th></th>${c.questions.map((q, i) => `<th title="${esc(q)}" style="--i:${i}"><span class="qn">Q${i + 1}</span>${esc(c.answers[i])}</th>`).join('')}<th>${icon('check')}</th></tr>
          </thead>
          <tbody>
            ${sheet.map((row, ri) => {
              const p = playerById(row.pid);
              const n = row.correct.filter(Boolean).length;
              return `<tr class="${row.pid === S.profile.id ? 'me' : ''}" style="--r:${ri}">
                <th>${charHtml(p, n >= 3 ? 'happy' : n === 0 ? 'out' : 'idle', 'sm')}${esc(p.name)}</th>
                ${row.answers.map((a, i) => `<td class="${a ? (row.correct[i] ? 'ok' : 'no') : 'blank'}">${a ? esc(a) : '—'}</td>`).join('')}
                <td class="tot">${n}/4</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

function overHtml(v) {
  const sorted = [...v.players].sort((a, b) => b.letters - a.letters || b.score - a.score);
  const [p1, p2, p3] = sorted;
  const step = (p, cls, n) => p ? `
    <div class="step ${cls}">
      ${charHtml(p, n === 1 ? 'winner' : 'happy', 'lg')}
      <span class="nm">${esc(p.name)}</span>
      <span class="sc">${p.score} pts</span>
      <div class="block">${n}</div>
    </div>` : '<div class="step"></div>';
  return `
    <div class="over">
      <h2>${icon('trophy')} ${p1 ? `${esc(p1.name)} wins!` : 'Game over'}</h2>
      <div class="podium">${step(p2, 'p2', 2)}${step(p1, 'p1', 1)}${step(p3, 'p3', 3)}</div>
      ${p1 ? linkyHtml('cheering', `${quip('win', p1.letters + p1.score, { name: p1.name })} “${charFor(p1.char).catchphrase}”`, { cls: 'center' }) : ''}
      <div class="standings">
        ${sorted.map((p, i) => `
          <div class="pl ${p.id === S.profile.id ? 'me' : ''}" style="--pc:${p.color}">
            <span class="muted" style="font-family:var(--mono);width:2ch">${i + 1}</span>
            ${charHtml(p, i === 0 ? 'winner' : 'idle', 'sm')}
            <span class="meta"><span class="nm">${esc(p.name)}</span>${lettersHtml(p.letters)}</span>
            <span class="sc">${p.score}</span>
          </div>`).join('')}
      </div>
      ${isHost()
        ? `<div class="row" style="justify-content:center"><button class="btn btn-big btn-pink" data-act="lobby">${icon('repeat')} Play again</button></div>`
        : '<p class="muted">Waiting for the host to start another round…</p>'}
    </div>`;
}

/* ---------------- player action bar ---------------- */

function reactRow() {
  return `<div class="react-row">${REACTIONS.map((e) => `<button type="button" data-act="react" data-v="${e}" aria-label="React: ${e}">${sticker(e)}</button>`).join('')}</div>`;
}

function shoutBtn(disabled) {
  return `<button class="buzzer shout ${disabled ? '' : 'ready'}" ${disabled ? 'disabled' : 'data-buzz'} aria-label="I know the link">${icon('link')} LINK IT!<small>${disabled ? 'Paused' : 'I know the link'}</small></button>`;
}

function lockArea(v, my) {
  if (v.qIdx >= CLUE_STAGE) {
    return my.lockedIn
      ? `<div class="lock-status">${icon('flag')} You're stumped — waiting for the others <button class="btn btn-sm" data-act="unlock">Undo</button></div>`
      : `<button class="btn btn-ghost" data-act="stumped">${icon('flag')} I'm stumped — move on</button>`;
  }
  if (my.lockedIn) {
    const a = myAnswer(v.qIdx);
    return `<div class="lock-status">${icon('lock')} Locked in: <b>${a ? esc(a) : '<i>no answer</i>'}</b> <button class="btn btn-sm" data-act="unlock">${icon('pencil')} Change</button></div>`;
  }
  return `
    <form class="lock-form" data-form="lock" autocomplete="off">
      <input id="q-input" class="input" name="text" maxlength="60" placeholder="Answer ${v.qIdx + 1}…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Your answer to question ${v.qIdx + 1}" />
      <button class="btn btn-sun" type="submit">${icon('lock')} Lock in</button>
    </form>`;
}

function actionHtml(v) {
  if (!amPlaying()) return '';
  const my = me();
  const inner = (html) => `<div class="action-inner">${html}</div>`;
  switch (v.phase) {
    case 'lobby':
    case 'over':
      return inner(reactRow());
    case 'intro':
      return inner(`<button class="buzzer shout" disabled>GET READY<small>Card ${v.cardNo}</small></button>`);
    case 'play':
      if (my.out) return inner(`<div class="action-note">${icon('x-circle')} Wrong link — you're out until the next card.</div>${reactRow()}`);
      if (v.clueIntro) return inner(`<button class="buzzer shout" disabled>${icon('search')} CLUE INCOMING<small>Get ready…</small></button>`);
      return inner(`${lockArea(v, my)}${shoutBtn(v.paused)}`);
    case 'buzzed':
      if (v.buzz?.pid === my.id) {
        if (v.settings.judging === 'auto') {
          return inner(`
            <form class="answer-form" data-form="answer" autocomplete="off">
              <div class="prompt">What's the link? <span class="timer-label" data-end="${v.timer?.endsAt}" data-rem="${v.timer?.remaining}" data-rate="1" data-paused="0"></span></div>
              <div class="row">
                <input id="answer-input" class="input" name="text" maxlength="80" placeholder="Type the link…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" />
                <button class="btn btn-pink" type="submit">Go!</button>
              </div>
            </form>`);
        }
        return inner(`<div class="action-note" style="font-size:1.3rem;color:var(--sun)">${icon('mic')} Say the link out loud — the host will judge!</div>`);
      }
      return inner(`<div class="action-note">${icon('link')} ${esc(playerById(v.buzz?.pid)?.name || 'Someone')} is guessing the link…</div>${reactRow()}`);
    case 'verdict':
      return inner(reactRow());
    case 'reveal': {
      const id = v.card?.id;
      const vote = S.votes[id] || 0;
      const votes = v.card?.custom ? '' : `
        <div class="vote-row">
          <span class="action-note">Rate this card:</span>
          <button class="vbtn up ${vote === 1 ? 'on' : ''}" data-act="vote" data-v="1" aria-label="Good card" aria-pressed="${vote === 1}">${icon('thumb-up')}</button>
          <button class="vbtn down ${vote === -1 ? 'on' : ''}" data-act="vote" data-v="-1" aria-label="Bad card" aria-pressed="${vote === -1}">${icon('thumb-down')}</button>
        </div>`;
      return inner(`${votes}${reactRow()}`);
    }
    default:
      return '';
  }
}

/* ---------------- host controls ---------------- */

function hostbarHtml(v) {
  const s = S.game.s;
  const b = (actName, label, cls = 'btn-ink') => `<button class="btn btn-sm ${cls}" data-act="${actName}">${label}</button>`;
  const peek = (s.settings.judging === 'host' || !s.settings.hostPlays) && s.card && v.phase !== 'reveal'
    ? `<span class="peek" data-act="peek" title="Tap to peek">${icon('eye')} <span class="ans">${esc(s.card.link)}</span></span>` : '';
  const label = '<span class="hb-label">Host</span>';
  const next = `${icon('next')} ${v.qIdx >= CLUE_STAGE ? 'Reveal link' : v.qIdx === 3 ? 'Final clue' : 'Next question'}`;
  switch (v.phase) {
    case 'intro':
      return `${label}${b('pause', v.paused ? `${icon('play')} Resume` : `${icon('pause')} Pause`)}${b('skip', `${icon('next')} Start`)}${b('end', `${icon('finish')} End`)}`;
    case 'play':
      return `${label}${b('pause', v.paused ? `${icon('play')} Resume` : `${icon('pause')} Pause`)}${b('skip', next)}${b('skipcard', `${icon('eye')} Reveal`)}${b('end', `${icon('finish')} End`)}${peek}`;
    case 'buzzed':
      if (s.settings.judging === 'host') return `${label}${b('judge-yes', `${icon('check-circle')} Correct`, 'btn-lime')}${b('judge-no', `${icon('x-circle')} Wrong`, 'btn-pink')}${peek}`;
      return `${label}<span class="muted small">Waiting for their guess…</span>${b('skipcard', `${icon('eye')} Reveal`)}${peek}`;
    case 'verdict':
      return `${label}${b('overturn', `${icon('undo')} ${v.verdict?.correct ? 'Actually, that\'s wrong' : 'Actually, accept it'}`, v.verdict?.correct ? 'btn-pink' : 'btn-lime')}${b('skip', `${icon('next')} Continue`)}${peek}`;
    case 'reveal':
      return `${label}${b('skip', `Next card ${icon('play')}`, 'btn-sun')}${b('pause', v.paused ? `${icon('play')} Resume` : `${icon('pause')} Hold`)}${b('end', `${icon('finish')} End`)}`;
    default:
      return '';
  }
}

/* ================================================================ timers */

let rafId = null;
function tickLoop() {
  const now = hostNow();
  for (const el of document.querySelectorAll('[data-end]')) {
    const paused = el.dataset.paused === '1';
    const rate = Number(el.dataset.rate) || 1;
    // Clock units drain at `rate`; real seconds left = units / rate.
    const units = paused ? Number(el.dataset.rem) : Math.max(0, Number(el.dataset.end) - now) * rate;
    if (el.classList.contains('timer')) {
      const base = Number(el.dataset.base) || 1;
      const fill = el.firstElementChild;
      if (fill) fill.style.transform = `scaleX(${Math.max(0, Math.min(1, units / base))})`;
    } else {
      el.textContent = `${Math.ceil(units / rate / 1000)}s`;
    }
  }
  for (const el of document.querySelectorAll('[data-cd]')) {
    const n = Math.max(1, Math.ceil((Number(el.dataset.cd) - now) / 1000));
    if (el.textContent !== String(n)) {
      el.textContent = String(n);
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
      sfx.countdown(n);
    }
  }
  // Countdown ticks during the last seconds of a question and while answering.
  const v = S.view;
  if (v && !v.paused && v.timer && !v.countdown && (v.phase === 'play' || v.phase === 'buzzed')) {
    const sec = Math.ceil((v.timer.endsAt - now) / 1000);
    if (sec <= 5 && sec > 0 && sec !== S.lastTick) { S.lastTick = sec; sfx.tick(); }
  }
  rafId = requestAnimationFrame(tickLoop);
}

/* ================================================================ events */

async function vote(val) {
  const id = S.view?.card?.id;
  if (!id || S.view.card.custom) return;
  const nv = S.votes[id] === val ? 0 : val;
  S.votes[id] = nv;
  store.set('votes', S.votes);
  renderRoom();
  try {
    const res = await fetch('/api/vote', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cardId: id, vote: nv, voter: voterId() }),
    });
    if (!res.ok && res.status !== 404) console.warn('vote failed', res.status);
  } catch { /* offline or no backend — vote is kept locally */ }
}

function setSetting(k, v) {
  const g = S.game;
  if (!g) return;
  const patchObj = { [k]: v };
  if (k === 'tv' && v && g.s.phase === 'lobby') patchObj.hostPlays = false;
  if (k === 'packs') patchObj.packNames = loadPacks().filter((p) => v.includes(p.id)).map((p) => p.name);
  g.setSettings(patchObj);
  persistSettings();
}

function onClick(e) {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act;
  const g = S.game;
  if (a === 'vote') sfx.vote();
  else if (!['react', 'char', 'mute', 'peek', 'unlock', 'stumped'].includes(a)) sfx.click();
  switch (a) {
    case 'home': setUrl(null); renderHome(); break;
    case 'host': startHosting(); break;
    case 'join': joinRoom(el.dataset.code); break;
    case 'packs': renderPacks(app, { onBack: renderHome }); S.screen = 'packs'; break;
    case 'rankings': renderRankings(app, { onBack: renderHome }); S.screen = 'rankings'; break;
    case 'help': showHelp(); break;
    case 'char': {
      S.profile.char = el.dataset.v;
      saveProfile(S.profile);
      const pick = document.getElementById('char-pick');
      const scroll = pick?.querySelector('.char-grid')?.scrollTop || 0;
      if (pick) pick.innerHTML = charPickHtml(true);
      const grid = pick?.querySelector('.char-grid');
      if (grid) grid.scrollTop = scroll;
      sfx.pop();
      break;
    }
    case 'share': showShare(); break;
    case 'copy': doCopy(); break;
    case 'nshare': doShare(); break;
    case 'mute': setMuted(!isMuted()); renderRoom(); break;
    case 'leave': leaveRoom(); break;
    case 'tv': setSetting('tv', !g.s.settings.tv); break;
    case 'react': {
      const now = Date.now();
      if (now - S.myLastReact < 650) return;
      S.myLastReact = now;
      act({ t: 'react', e: el.dataset.v });
      break;
    }
    case 'vote': vote(Number(el.dataset.v)); break;
    case 'unlock': act({ t: 'unlock', q: S.view.qIdx }); break;
    case 'stumped': act({ t: 'lock', q: S.view.qIdx, text: '' }); break;
    // host-only below
    case 'kick': if (isHost()) { S.hostNet.kick(el.dataset.pid, { t: 'error', code: 'kicked' }); g.kick(el.dataset.pid); } break;
    case 'cat': {
      const cats = new Set(g.s.settings.cats);
      cats.has(el.dataset.v) ? cats.delete(el.dataset.v) : cats.add(el.dataset.v);
      setSetting('cats', CATEGORIES.map((c) => c.id).filter((id) => cats.has(id)));
      break;
    }
    case 'cats-all': setSetting('cats', CATEGORIES.map((c) => c.id)); break;
    case 'cats-none': setSetting('cats', []); break;
    case 'cats-gamer': setSetting('cats', ['memes', 'gaming', 'lol']); break;
    case 'pack': {
      const packs = new Set(g.s.settings.packs);
      packs.has(el.dataset.v) ? packs.delete(el.dataset.v) : packs.add(el.dataset.v);
      setSetting('packs', [...packs]);
      break;
    }
    case 'set': {
      const k = el.dataset.k;
      const raw = el.dataset.v;
      setSetting(k, k === 'length' ? Number(raw) : raw);
      break;
    }
    case 'start': {
      const res = g.start();
      if (res === 'no-cards') toast('No cards match those settings.', 'err');
      if (res === 'no-players') toast('Need at least one player!', 'err');
      break;
    }
    case 'pause': g.togglePause(); break;
    case 'skip': g.skip(); break;
    case 'skipcard': g.skipCard(); break;
    case 'end': confirmModal('End the game now?', 'Jump straight to the final scores.', 'End game').then((ok) => ok && g.endGame()); break;
    case 'judge-yes': g.hostJudge(true); break;
    case 'judge-no': g.hostJudge(false); break;
    case 'overturn': g.overturn(); break;
    case 'lobby': g.toLobby(); break;
    case 'peek': el.classList.toggle('show'); break;
    default: break;
  }
}

function onChange(e) {
  const t = e.target;
  if (t.dataset.act === 'toggle' && S.game) setSetting(t.dataset.k, t.checked);
}

function onInput(e) {
  const t = e.target;
  if (t.id === 'q-input' && S.view) {
    const q = S.view.qIdx;
    S.drafts[draftKey(q)] = t.value;
    clearTimeout(S.draftT);
    // Send straight away if we haven't recently (drives everyone's "typing" bubble),
    // and always send a trailing update once typing pauses.
    if (Date.now() - (S.lastDraftSent || 0) > 1500) {
      S.lastDraftSent = Date.now();
      act({ t: 'draft', q, text: t.value });
    }
    S.draftT = setTimeout(() => { S.lastDraftSent = Date.now(); act({ t: 'draft', q, text: t.value }); }, 700);
    return;
  }
  if (t.dataset.field === 'name') {
    S.profile.name = t.value.replace(/\s+/g, ' ').slice(0, 16);
    saveProfile(S.profile);
  }
}

function onSubmit(e) {
  const form = e.target.closest('[data-form]');
  if (!form) return;
  e.preventDefault();
  if (form.dataset.form === 'join') {
    const code = normalizeCode(form.elements.code.value);
    if (!code) { toast('Room codes look like LINK-123', 'err'); return; }
    joinRoom(code);
  }
  if (form.dataset.form === 'lock') {
    const q = S.view.qIdx;
    const text = form.elements.text.value.replace(/\s+/g, ' ').trim();
    S.drafts[draftKey(q)] = text;
    clearTimeout(S.draftT);
    act({ t: 'lock', q, text });
    form.querySelector('button').disabled = true;
  }
  if (form.dataset.form === 'answer') {
    const text = form.elements.text.value.trim();
    if (!text) return;
    act({ t: 'answer', text });
    form.querySelector('button').disabled = true;
  }
}

function buzz() {
  const v = S.view;
  if (!v || v.phase !== 'play' || v.paused || me()?.out) return;
  act({ t: 'buzz' });
  navigator.vibrate?.(40);
}

function onPointerDown(e) {
  const b = e.target.closest('[data-buzz]');
  if (!b) return;
  e.preventDefault();
  b.classList.add('pressed');
  buzz();
}

function onKey(e) {
  if (S.screen !== 'room' || !amPlaying()) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.code === 'Space' || e.key === ' ') {
    e.preventDefault();
    buzz();
  }
}

/* ================================================================ boot */

function boot() {
  unlockAudio();
  app.addEventListener('click', onClick);
  app.addEventListener('change', onChange);
  app.addEventListener('input', onInput);
  app.addEventListener('submit', onSubmit);
  app.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('keydown', onKey);
  window.addEventListener('beforeunload', (e) => {
    if (isHost() && S.game && S.game.s.order.length > 1) { e.preventDefault(); e.returnValue = ''; }
  });
  rafId = requestAnimationFrame(tickLoop);
  if (location.hostname === 'localhost') window.__linkme = S; // debugging aid for local dev only

  const params = new URLSearchParams(location.search);
  const code = normalizeCode(params.get('room'));
  if (code) {
    const saved = store.sget(`host:${code}`);
    if (saved?.hostId) {
      // sessionStorage is per-tab, so this tab was the host — keep its identity.
      S.profile = { ...S.profile, id: saved.hostId };
      resumeHosting(code, saved);
      return;
    }
    if (store.sget(`joined:${code}`) && S.profile.name) { joinRoom(code); return; }
    renderJoin(code);
    return;
  }
  renderHome();
}

boot();
