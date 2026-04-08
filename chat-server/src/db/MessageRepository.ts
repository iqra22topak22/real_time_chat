import { query, queryOne } from './pool';

export interface DbMessage {
  id: string;
  user_id: string;
  username: string;
  content: string;
  created_at: Date;
  room_id: string | null;
  recipient_id: string | null;
  status: string;
}

export class MessageRepository {
  async initDatabase(): Promise<void> {
    const sql = `
      CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY,
        user_id TEXT NOT NULL,
        username TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        room_id TEXT,
        recipient_id TEXT,
        status TEXT NOT NULL DEFAULT 'delivered'
      );

      CREATE INDEX IF NOT EXISTS idx_msg_timestamp ON messages (created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_msg_user_id ON messages (user_id);
      CREATE INDEX IF NOT EXISTS idx_msg_room_id ON messages (room_id, created_at ASC);
      CREATE INDEX IF NOT EXISTS idx_msg_status ON messages (status);
    `;
    await query(sql);
  }

  async saveMessage(
    id: string,
    userId: string,
    username: string,
    content: string,
    createdAt: Date,
    roomId?: string,
    recipientId?: string
  ): Promise<DbMessage> {
    const rows = await query<DbMessage>(
      `INSERT INTO messages (id, user_id, username, content, created_at, room_id, recipient_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [id, userId, username, content, createdAt, roomId ?? null, recipientId ?? null, 'delivered']
    );
    return rows[0];
  }

  async updateMessageStatus(messageId: string, status: 'delivered' | 'seen'): Promise<void> {
    await query(
      `UPDATE messages SET status = $2 WHERE id = $1`,
      [messageId, status]
    );
  }

  async getRecentMessages(limit: number = 50): Promise<DbMessage[]> {
    return query<DbMessage>(
      `SELECT * FROM messages
       WHERE room_id IS NULL
       ORDER BY created_at ASC
       LIMIT $1`,
      [limit]
    );
  }

  async getUnseenMessagesInRoom(roomId: string, userId: string): Promise<DbMessage[]> {
    return query<DbMessage>(
      `SELECT * FROM messages
       WHERE room_id = $1 
         AND recipient_id = $2 
         AND status != 'seen'
       ORDER BY created_at ASC`,
      [roomId, userId]
    );
  }

  async getPrivateMessages(user1: string, user2: string, limit: number = 100): Promise<DbMessage[]> {
    const roomId = `${user1}::${user2}`;
    return query<DbMessage>(
      `SELECT * FROM messages
       WHERE room_id = $1
       ORDER BY created_at ASC
       LIMIT $2`,
      [roomId, limit]
    );
  }

  async getMessagesByUser(userId: string, limit: number = 50): Promise<DbMessage[]> {
    return query<DbMessage>(
      `SELECT * FROM messages
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit]
    );
  }

  async getMessageCount(): Promise<number> {
    const row = await queryOne<{ count: string }>(
      `SELECT COUNT(*) as count FROM messages`
    );
    return row ? parseInt(row.count, 10) : 0;
  }
}
