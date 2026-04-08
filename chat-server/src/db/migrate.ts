import { query } from './pool';

const INIT_SQL = `
  CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY,
    user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages (timestamp DESC);
  CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages (user_id);
`;

export async function initDatabase(): Promise<void> {
  console.log('[DB] Running migrations...');
  await query(INIT_SQL);
  console.log('[DB] Migrations complete — messages table ready');
}
