// Card rankings: aggregate thumbs up / down from the Pages Functions backend.
import { CARDS, CATEGORIES, catInfo } from './cards.js';
import { store } from './store.js';
import { download } from './packs.js';
import { esc } from './ui.js';
import { icon } from './icons.js';

export async function fetchRankings() {
  try {
    const res = await fetch('/api/rankings', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.votes ? data : null;
  } catch {
    return null;
  }
}

export async function renderRankings(root, { onBack }) {
  root.innerHTML = `
    <section class="screen" id="rank-screen">
      <div class="screen-head">
        <button class="btn btn-ghost btn-sm" data-rk="back">${icon('arrow-left')} Back</button>
        <h1>${icon('chart')} Card rankings</h1>
        <span class="spacer"></span>
        <button class="btn btn-sm btn-teal" data-rk="csv">${icon('download')} Export CSV</button>
      </div>
      <div id="rk-body"><div class="panel-dark center"><div class="spinner"></div>Loading votes…</div></div>
    </section>`;
  const screen = root.querySelector('#rank-screen');
  const st = { q: '', cat: 'all', sort: 'worst', open: new Set(), data: null };
  const mine = store.get('votes', {});

  screen.addEventListener('click', (e) => {
    const el = e.target.closest('[data-rk]');
    if (!el) return;
    const k = el.dataset.rk;
    if (k === 'back') onBack();
    if (k === 'csv') exportCsv();
    if (k === 'sort') { st.sort = el.dataset.v; renderBody(); }
    if (k === 'row') {
      const id = el.dataset.id;
      st.open.has(id) ? st.open.delete(id) : st.open.add(id);
      renderList();
    }
  });
  screen.addEventListener('input', (e) => {
    if (e.target.dataset.rk === 'q') { st.q = e.target.value.toLowerCase(); renderList(); }
  });
  screen.addEventListener('change', (e) => {
    if (e.target.dataset.rk === 'cat') { st.cat = e.target.value; renderList(); }
  });

  const data = await fetchRankings();
  st.data = data;
  if (!root.contains(screen)) return;

  function rows() {
    const votes = st.data?.votes || {};
    return CARDS.map((c) => {
      const v = votes[c.id] || { up: 0, down: 0 };
      return { ...c, up: v.up, down: v.down, net: v.up - v.down, total: v.up + v.down };
    });
  }

  function sorted(list) {
    const by = {
      worst: (a, b) => a.net - b.net || b.total - a.total,
      best: (a, b) => b.net - a.net || b.total - a.total,
      most: (a, b) => b.total - a.total || a.net - b.net,
      az: (a, b) => a.link.localeCompare(b.link),
    }[st.sort];
    return list.slice().sort(by);
  }

  function renderBody() {
    const all = rows();
    const totalVotes = all.reduce((s, r) => s + r.total, 0);
    const rated = all.filter((r) => r.total > 0).length;
    const flagged = all.filter((r) => r.total >= 3 && r.net <= -3).length;
    screen.querySelector('#rk-body').innerHTML = `
      <div class="stack">
        ${st.data ? '' : `<div class="panel" style="background:#ffe9c7">
          <b>Rankings backend not connected.</b> Votes are being kept on this device only.
          Bind a D1 database called <code>DB</code> to your Cloudflare Pages project (see README) to collect votes from everyone.
        </div>`}
        <div class="stat-row">
          <div class="stat"><b>${CARDS.length}</b><span>Cards</span></div>
          <div class="stat"><b>${totalVotes}</b><span>Votes</span></div>
          <div class="stat"><b>${rated}</b><span>Rated</span></div>
          <div class="stat"><b>${flagged}</b><span>Flagged</span></div>
        </div>
        <div class="rank-controls">
          <input class="input" data-rk="q" placeholder="Search links or answers…" value="${esc(st.q)}" />
          <select class="input" data-rk="cat" style="max-width:220px">
            <option value="all">All categories</option>
            ${CATEGORIES.map((c) => `<option value="${c.id}" ${st.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
          <div class="seg">
            ${[['worst', 'Worst'], ['best', 'Best'], ['most', 'Most voted'], ['az', 'A–Z']].map(([k, l]) => `<button class="${st.sort === k ? 'on' : ''}" data-rk="sort" data-v="${k}">${l}</button>`).join('')}
          </div>
        </div>
        <p class="muted small" style="margin:0">Cards with 3+ votes and a net score of −3 or lower are "flagged" and skipped in games when the host enables "Skip cards the crowd voted down". Use the CSV to decide which to delete or rewrite in <code>public/js/cards-*.js</code>.</p>
        <div class="rank-table" id="rk-list"></div>
      </div>`;
    renderList();
  }

  function renderList() {
    const list = sorted(rows()).filter((r) => {
      if (st.cat !== 'all' && r.cat !== st.cat) return false;
      if (!st.q) return true;
      const hay = `${r.link} ${r.clues.map((c) => `${c.q} ${c.a}`).join(' ')}`.toLowerCase();
      return hay.includes(st.q);
    });
    const el = screen.querySelector('#rk-list');
    if (!el) return;
    el.innerHTML = list.slice(0, 300).map((r, i) => {
      const ci = catInfo(r.cat);
      const cls = r.net > 0 ? 'pos' : r.net < 0 ? 'neg' : 'zero';
      const pct = r.total ? Math.round((r.up / r.total) * 100) : 50;
      const my = mine[r.id];
      return `
        <button class="rank-row" data-rk="row" data-id="${r.id}" aria-expanded="${st.open.has(r.id)}">
          <span class="rk">${i + 1}</span>
          <span><span class="lk">${esc(r.link)}</span> ${my ? icon(my > 0 ? 'thumb-up' : 'thumb-down', 'my-vote') : ''}<br/><span class="cc">${icon(ci.icon)} ${esc(ci.name)}</span></span>
          <span class="votes">
            <span>${icon('thumb-up')} ${r.up}</span><span>${icon('thumb-down')} ${r.down}</span>
            <span class="bar-mini" title="${pct}% positive"><span style="width:${pct}%"></span></span>
            <span class="net ${cls}">${r.net > 0 ? '+' : ''}${r.net}</span>
          </span>
          ${st.open.has(r.id) ? `<span class="detail">${r.clues.map((c, n) => `<span>${n + 1}. ${esc(c.q)} <b>${esc(c.a)}</b></span>`).join('')}<span class="muted small">id: ${esc(r.id)}</span></span>` : ''}
        </button>`;
    }).join('') || '<p class="muted">No cards match.</p>';
  }

  function exportCsv() {
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const lines = ['id,category,link,up,down,net,answers'];
    for (const r of sorted(rows())) {
      lines.push([r.id, catInfo(r.cat).name, r.link, r.up, r.down, r.net, r.clues.map((c) => c.a).join(' / ')].map(q).join(','));
    }
    download('linkme-card-rankings.csv', lines.join('\n'), 'text/csv');
  }

  renderBody();
}
