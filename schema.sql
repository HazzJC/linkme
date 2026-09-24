-- Optional: the Functions create this table automatically on first use.
-- Run manually with: npx wrangler d1 execute linkme-votes --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS votes (
  card_id TEXT NOT NULL,
  voter TEXT NOT NULL,
  vote INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (card_id, voter)
);
