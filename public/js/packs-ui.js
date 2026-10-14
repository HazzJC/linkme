// In-game custom pack creator: build cards, import & export JSON decks.
import { loadPacks, savePacks, newPack, cleanCard, cardErrors, parsePack, exportPack, TEMPLATE, download } from './packs.js';
import { slug } from './cards.js';
import { esc, toast, modal, confirmModal } from './ui.js';
import { icon, PACK_ICONS } from './icons.js';

export function renderPacks(root, { onBack }) {
  const st = { packs: loadPacks(), sel: null, edit: null, errors: [] };
  st.sel = st.packs[0]?.id || null;

  root.innerHTML = `
    <section class="screen" id="packs-screen">
      <div class="screen-head">
        <button class="btn btn-ghost btn-sm" data-pk="back">${icon('arrow-left')} Back</button>
        <h1>${icon('tools')} Pack creator</h1>
        <span class="spacer"></span>
        <button class="btn btn-sm btn-sun" data-pk="new">${icon('plus')} New pack</button>
        <button class="btn btn-sm btn-teal" data-pk="import">${icon('upload')} Import JSON</button>
        <button class="btn btn-sm btn-ghost" data-pk="template">${icon('file')} Template</button>
      </div>
      <div class="packs-layout">
        <div class="panel-dark"><h2>Your packs</h2><div class="pack-list" id="pk-list"></div></div>
        <div id="pk-editor"></div>
      </div>
    </section>`;
  const screen = root.querySelector('#packs-screen');
  const pack = () => st.packs.find((p) => p.id === st.sel);
  const persist = () => { const p = pack(); if (p) p.updated = Date.now(); savePacks(st.packs); };

  function renderList() {
    screen.querySelector('#pk-list').innerHTML = st.packs.length
      ? st.packs.map((p) => `
          <button class="pack-item ${p.id === st.sel ? 'on' : ''}" data-pk="select" data-id="${p.id}">
            <span class="em">${icon(PACK_ICONS.includes(p.icon) ? p.icon : 'sparkle')}</span>
            <span><span class="pn">${esc(p.name)}</span><br/><span class="pc">${p.cards.length} card${p.cards.length === 1 ? '' : 's'}</span></span>
          </button>`).join('')
      : '<p class="muted small" style="margin:0">No packs yet. Create one, or import a JSON deck a friend sent you.</p>';
  }

  function clueRows(card) {
    return [0, 1, 2, 3].map((i) => `
      <div class="clue-edit">
        <span class="n">${i + 1}</span>
        <div class="fields">
          <input class="input" name="q${i}" maxlength="240" placeholder="Question ${i + 1}" value="${esc(card?.clues[i]?.q || '')}" />
          <input class="input" name="a${i}" maxlength="60" placeholder="Answer ${i + 1}" value="${esc(card?.clues[i]?.a || '')}" />
        </div>
      </div>`).join('');
  }

  function cardForm(card, idx) {
    return `
      <form class="card-edit" data-pkform="card" data-idx="${idx}">
        <div class="ce-head"><b>${idx === -1 ? 'New card' : `Edit card ${idx + 1}`}</b></div>
        <div>
          <label class="label">The link — what players must guess</label>
          <input class="input" name="link" maxlength="80" placeholder="e.g. Things that are yellow" value="${esc(card?.link || '')}" required />
        </div>
        <div>
          <label class="label">Also accept (comma separated, optional)</label>
          <input class="input" name="alts" maxlength="400" placeholder="e.g. yellow, yellow things" value="${esc((card?.alts || []).join(', '))}" />
        </div>
        <div>
          <label class="label">Final clue (optional — shown after question 4)</label>
          <input class="input" name="hint" maxlength="120" placeholder="Leave blank to show the link's letter pattern, e.g. T_____ S____" value="${esc(card?.hint || '')}" />
        </div>
        <span class="label" style="margin:0">Four questions — each answer should connect to the link</span>
        ${clueRows(card)}
        ${st.errors.length ? `<ul class="err-list">${st.errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
        <div class="row">
          <button class="btn btn-pink" type="submit">${icon('save')} Save card</button>
          <button class="btn" type="button" data-pk="cancel">Cancel</button>
        </div>
      </form>`;
  }

  function renderEditor() {
    const el = screen.querySelector('#pk-editor');
    const p = pack();
    if (!p) {
      el.innerHTML = `
        <div class="panel center stack">
          <h2>${icon('sparkle')} Make your own cards</h2>
          <p style="margin:0">Inside jokes, your friend group's lore, niche topics — anything goes.
          Each card is 4 questions whose answers share one hidden link.</p>
          <div class="row" style="justify-content:center">
            <button class="btn btn-pink" data-pk="new">${icon('plus')} Create a pack</button>
            <button class="btn btn-teal" data-pk="import">${icon('upload')} Import JSON</button>
          </div>
        </div>`;
      return;
    }
    el.innerHTML = `
      <div class="panel stack">
        <input class="input" data-pf="name" maxlength="40" value="${esc(p.name)}" aria-label="Pack name" />
        <div>
          <span class="label">Pack icon</span>
          <div class="pack-ic-pick" role="radiogroup" aria-label="Pack icon">
            ${PACK_ICONS.map((ic) => `<button type="button" role="radio" aria-checked="${p.icon === ic}" aria-label="${ic}" class="${(p.icon || 'sparkle') === ic ? 'on' : ''}" data-pk="icon" data-v="${ic}">${icon(ic)}</button>`).join('')}
          </div>
        </div>
        <div class="row">
          <button class="btn btn-sm btn-sun" data-pk="add">${icon('plus')} Add card</button>
          <button class="btn btn-sm btn-teal" data-pk="export" ${p.cards.length ? '' : 'disabled'}>${icon('download')} Export JSON</button>
          <span class="spacer"></span>
          <button class="btn btn-sm" data-pk="delete-pack">${icon('trash')} Delete pack</button>
        </div>
        ${st.edit === -1 ? cardForm(null, -1) : ''}
        <div class="stack" style="gap:.5rem">
          ${p.cards.length ? '' : '<p class="muted" style="margin:0;color:#6d6385">No cards yet — add your first one!</p>'}
          ${p.cards.map((c, i) => (st.edit === i ? cardForm(c, i) : `
            <div class="card-mini">
              <span class="meta">
                <div class="link">${icon('link')} ${esc(c.link)}</div>
                <div class="ans">${c.clues.map((cl) => esc(cl.a)).join(' · ')}</div>
              </span>
              <button class="btn btn-sm" data-pk="edit" data-i="${i}" aria-label="Edit card">${icon('pencil')}</button>
              <button class="btn btn-sm" data-pk="del" data-i="${i}" aria-label="Delete card">${icon('trash')}</button>
            </div>`)).join('')}
        </div>
        <p class="small" style="margin:0;color:#6d6385">Packs are saved in this browser. Export to share with friends, then tick the pack in the lobby when hosting.</p>
      </div>`;
    el.querySelector('[data-pkform] input[name="link"]')?.focus();
  }

  function render() { renderList(); renderEditor(); }

  function showImport() {
    const m = modal(`
      <h2>Import a pack</h2>
      <div class="stack">
        <div>
          <label class="label">Choose a .json file</label>
          <input type="file" accept=".json,application/json" class="input" data-file />
        </div>
        <div>
          <label class="label">…or paste JSON</label>
          <textarea class="input" data-text placeholder='{"name": "My pack", "cards": [...]}'></textarea>
        </div>
        <button class="btn btn-pink" data-go>Import</button>
      </div>`);
    const doImport = (text) => {
      const res = parsePack(text);
      if (res.error) { toast(res.error, 'err'); return; }
      st.packs.push(res.pack);
      st.sel = res.pack.id;
      st.edit = null;
      savePacks(st.packs);
      render();
      m.close();
      toast(`Imported "${res.pack.name}" — ${res.pack.cards.length} cards${res.skipped ? ` (${res.skipped} invalid skipped)` : ''}.`, 'ok');
    };
    m.el.querySelector('[data-file]').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (f) doImport(await f.text());
    });
    m.el.querySelector('[data-go]').addEventListener('click', () => {
      const text = m.el.querySelector('[data-text]').value.trim();
      if (!text) { toast('Paste some JSON or pick a file.', 'err'); return; }
      doImport(text);
    });
  }

  screen.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-pk]');
    if (!el) return;
    const p = pack();
    switch (el.dataset.pk) {
      case 'back': onBack(); break;
      case 'new': {
        const np = newPack(`Pack ${st.packs.length + 1}`);
        st.packs.push(np);
        st.sel = np.id;
        st.edit = -1;
        st.errors = [];
        savePacks(st.packs);
        render();
        break;
      }
      case 'import': showImport(); break;
      case 'template': download('linkme-pack-template.json', JSON.stringify(TEMPLATE, null, 2)); break;
      case 'select': st.sel = el.dataset.id; st.edit = null; st.errors = []; render(); break;
      case 'icon': p.icon = el.dataset.v; persist(); render(); break;
      case 'add': st.edit = -1; st.errors = []; renderEditor(); break;
      case 'edit': st.edit = Number(el.dataset.i); st.errors = []; renderEditor(); break;
      case 'cancel': st.edit = null; st.errors = []; renderEditor(); break;
      case 'del':
        if (await confirmModal('Delete this card?', p.cards[Number(el.dataset.i)].link, 'Delete')) {
          p.cards.splice(Number(el.dataset.i), 1);
          st.edit = null;
          persist();
          render();
        }
        break;
      case 'delete-pack':
        if (await confirmModal(`Delete "${p.name}"?`, `This removes all ${p.cards.length} cards from this browser. Export it first if you want a backup.`, 'Delete pack')) {
          st.packs = st.packs.filter((x) => x.id !== p.id);
          st.sel = st.packs[0]?.id || null;
          st.edit = null;
          savePacks(st.packs);
          render();
        }
        break;
      case 'export':
        download(`linkme-${slug(p.name)}.json`, JSON.stringify(exportPack(p), null, 2));
        toast('Pack downloaded — send the file to your friends!', 'ok');
        break;
      default: break;
    }
  });

  screen.addEventListener('input', (e) => {
    const f = e.target.dataset.pf;
    const p = pack();
    if (!f || !p) return;
    p[f] = e.target.value.slice(0, 40) || 'Untitled pack';
    persist();
    renderList();
  });

  screen.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-pkform="card"]');
    if (!form) return;
    e.preventDefault();
    const fd = new FormData(form);
    const card = cleanCard({
      link: fd.get('link'),
      hint: fd.get('hint'),
      alts: fd.get('alts'),
      clues: [0, 1, 2, 3].map((i) => ({ q: fd.get(`q${i}`), a: fd.get(`a${i}`) })),
    });
    const errs = cardErrors(card);
    const idx = Number(form.dataset.idx);
    const p = pack();
    if (errs.length) {
      st.errors = errs;
      // Re-render with the typed values preserved.
      if (idx === -1) {
        st.edit = -1;
        const tmp = card;
        renderEditor();
        const f2 = screen.querySelector('[data-pkform]');
        f2.link.value = tmp.link; f2.hint.value = tmp.hint; f2.alts.value = tmp.alts.join(', ');
        tmp.clues.forEach((cl, i) => { f2[`q${i}`].value = cl.q; f2[`a${i}`].value = cl.a; });
      } else {
        form.querySelector('.err-list')?.remove();
        const list = `<ul class="err-list">${errs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
        form.querySelector('.row:last-child').insertAdjacentHTML('beforebegin', list);
      }
      return;
    }
    if (idx === -1) p.cards.push(card);
    else p.cards[idx] = card;
    st.edit = idx === -1 ? -1 : null; // keep the form open for rapid entry of new cards
    st.errors = [];
    persist();
    render();
    toast('Card saved!', 'ok');
  });

  render();
}
