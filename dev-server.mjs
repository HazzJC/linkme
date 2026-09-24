// Zero-dependency local dev server: serves ./public and mocks the /api vote
// endpoints in memory, so you can test everything without Cloudflare.
//   node dev-server.mjs   →  http://localhost:8788
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PORT = Number(process.env.PORT) || 8788;
const ROOT = join(process.cwd(), 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const votes = new Map(); // `${card}|${voter}` -> vote

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/rankings' && req.method === 'GET') {
    const out = {};
    for (const [key, v] of votes) {
      const card = key.split('|')[0];
      out[card] ??= { up: 0, down: 0 };
      if (v === 1) out[card].up++; else out[card].down++;
    }
    return send(res, 200, JSON.stringify({ ok: true, votes: out }));
  }
  if (url.pathname === '/api/vote' && req.method === 'POST') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    try {
      const { cardId, voter, vote } = JSON.parse(raw);
      const key = `${cardId}|${voter}`;
      if (vote === 0) votes.delete(key); else votes.set(key, vote);
      return send(res, 200, JSON.stringify({ ok: true }));
    } catch { return send(res, 400, JSON.stringify({ ok: false })); }
  }
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
  if (!path || path.endsWith('/') || path.endsWith('\\')) path += 'index.html';
  const file = join(ROOT, path);
  if (!file.startsWith(ROOT)) return send(res, 403, 'Forbidden', 'text/plain');
  try {
    const data = await readFile(file);
    send(res, 200, data, TYPES[extname(file)] || 'application/octet-stream');
  } catch {
    send(res, 404, 'Not found', 'text/plain');
  }
}).listen(PORT, () => console.log(`LinkMe dev server → http://localhost:${PORT}`));
