// GET /api/rankings → { ok, votes: { [cardId]: { up, down } }, total }

const SCHEMA = `CREATE TABLE IF NOT EXISTS votes (
  card_id TEXT NOT NULL,
  voter TEXT NOT NULL,
  vote INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (card_id, voter)
)`;

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return new Response(JSON.stringify({ ok: false, error: 'No D1 database bound as DB' }), {
      status: 503,
      headers: { 'content-type': 'application/json' },
    });
  }
  await env.DB.prepare(SCHEMA).run();
  const { results } = await env.DB.prepare(
    `SELECT card_id,
            SUM(CASE WHEN vote = 1 THEN 1 ELSE 0 END) AS up,
            SUM(CASE WHEN vote = -1 THEN 1 ELSE 0 END) AS down
       FROM votes GROUP BY card_id`,
  ).all();
  const votes = {};
  let total = 0;
  for (const r of results || []) {
    votes[r.card_id] = { up: r.up || 0, down: r.down || 0 };
    total += (r.up || 0) + (r.down || 0);
  }
  return new Response(JSON.stringify({ ok: true, votes, total }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=20' },
  });
}
