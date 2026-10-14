// DOM helpers: escaping, toasts, modals, confetti, QR codes, floating emoji.

import { icon } from './icons.js';

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Only touch the DOM when a region's markup actually changed — keeps focus,
// typed text and CSS animations intact across frequent state broadcasts.
export function patch(el, html) {
  if (!el) return false;
  if (el._html === html) return false;
  el.innerHTML = html;
  el._html = html;
  return true;
}

export function toast(msg, type = '') {
  const root = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3200);
}

export function modal(html, { onClose, className = '' } = {}) {
  const root = document.getElementById('modal-root');
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `<div class="modal panel ${className}" role="dialog" aria-modal="true"><button class="close" data-close aria-label="Close">${icon('close')}</button>${html}</div>`;
  const close = () => {
    back.remove();
    document.removeEventListener('keydown', onKey);
    onClose?.();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  back.addEventListener('click', (e) => {
    if (e.target === back || e.target.closest('[data-close]')) close();
  });
  document.addEventListener('keydown', onKey);
  root.appendChild(back);
  return { el: back.querySelector('.modal'), close };
}

export function confirmModal(title, body, okLabel = 'OK') {
  return new Promise((resolve) => {
    let answered = false;
    const m = modal(`
      <h2>${esc(title)}</h2>
      <p style="margin:0 0 1rem;line-height:1.45">${esc(body)}</p>
      <div class="row" style="justify-content:flex-end">
        <button class="btn btn-sm" data-close>Cancel</button>
        <button class="btn btn-sm btn-pink" data-ok>${esc(okLabel)}</button>
      </div>`, { onClose: () => { if (!answered) resolve(false); } });
    m.el.querySelector('[data-ok]').addEventListener('click', () => { answered = true; resolve(true); m.close(); });
  });
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* ignore */ }
    ta.remove();
    return ok;
  }
}

export function qrSvg(text) {
  if (!window.qrcode) return '<div style="padding:2rem;text-align:center;color:#160d2e;font-weight:700">QR loading…</div>';
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
}

// `art` is trusted markup (an icon or sticker SVG); the label is escaped.
export function floatEmoji(art, label = '') {
  const root = document.getElementById('reactions');
  if (!root || root.childElementCount > 40) return;
  const el = document.createElement('div');
  el.className = 'float-emoji';
  el.style.left = `${8 + Math.random() * 84}%`;
  el.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}px`);
  el.innerHTML = `${art}${label ? `<small>${esc(label)}</small>` : ''}`;
  root.appendChild(el);
  setTimeout(() => el.remove(), 2700);
}

/* ---------- confetti ---------- */
let confettiParts = [];
let confettiRaf = null;

export function confetti(amount = 140) {
  const canvas = document.getElementById('confetti');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  const colors = ['#ff4f8b', '#ffc93c', '#19d3c5', '#8f6bff', '#b5f23d', '#ff8a3d', '#4cc3ff'];
  for (let i = 0; i < amount; i++) {
    confettiParts.push({
      x: innerWidth * (0.2 + Math.random() * 0.6) * dpr,
      y: innerHeight * 0.35 * dpr,
      vx: (Math.random() - 0.5) * 18 * dpr,
      vy: (-Math.random() * 16 - 6) * dpr,
      w: (6 + Math.random() * 8) * dpr,
      h: (8 + Math.random() * 10) * dpr,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      c: colors[(Math.random() * colors.length) | 0],
      life: 0,
    });
  }
  if (confettiRaf) return;
  const step = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    confettiParts = confettiParts.filter((p) => p.life < 260 && p.y < canvas.height + 40);
    for (const p of confettiParts) {
      p.life++;
      p.vy += 0.45 * dpr;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life / 8)));
      ctx.restore();
    }
    if (confettiParts.length) confettiRaf = requestAnimationFrame(step);
    else { confettiRaf = null; ctx.clearRect(0, 0, canvas.width, canvas.height); }
  };
  confettiRaf = requestAnimationFrame(step);
}
