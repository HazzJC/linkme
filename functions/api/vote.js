// POST /api/vote  { cardId, vote: 1 | -1 | 0, voter }
// One vote per card per device; re-voting replaces, 0 removes.
// Requires a D1 binding named DB (free tier). The table is created on first use.

const SCHEMA = `CREATE TABLE IF NOT EXISTS votes (
  card_id TEXT NOT NULL,
  voter TEXT NOT NULL,
  vote INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (card_id, voter)
)`;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'No D1 database bound as DB' }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'Bad JSON' }, 400); }

  const cardId = String(body?.cardId || '');
  const voter = String(body?.voter || '');
  const vote = Number(body?.vote);
  if (!/^[a-z]+-[a-z0-9-]{1,70}$/.test(cardId)) return json({ ok: false, error: 'Bad cardId' }, 400);
  if (!/^v-[a-z0-9]{8,40}$/.test(voter)) return json({ ok: false, error: 'Bad voter' }, 400);
  if (![1, -1, 0].includes(vote)) return json({ ok: false, error: 'Bad vote' }, 400);

  await env.DB.prepare(SCHEMA).run();
  if (vote === 0) {
    await env.DB.prepare('DELETE FROM votes WHERE card_id = ?1 AND voter = ?2').bind(cardId, voter).run();
  } else {
    await env.DB.prepare(
      `INSERT INTO votes (card_id, voter, vote, updated_at) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT (card_id, voter) DO UPDATE SET vote = excluded.vote, updated_at = excluded.updated_at`,
    ).bind(cardId, voter, vote, Date.now()).run();
  }
  return json({ ok: true });
}
