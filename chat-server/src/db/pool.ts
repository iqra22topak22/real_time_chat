import { Pool, type PoolConfig } from 'pg';

const poolConfig: PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10, // Reduced from 20 to avoid connection overload
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  maxUses: 7500, // Recycle connections periodically
};

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('[DB] Unexpected pool error:', err);
});

pool.on('connect', () => {
  console.log('[DB] New client connected to pool');
});

pool.on('release', () => {
  console.log('[DB] Client released back to pool');
});

export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    // Only log slow queries (>500ms)
    if (duration > 500) {
      console.log(`[DB] Query executed in ${duration}ms, ${result.rowCount} rows`);
    }
    return result.rows as T[];
  } catch (error) {
    console.error('[DB] Query error:', (error as Error).message);
    throw error;
  }
}

export async function queryOne<T = any>(text: string, params?: any[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export { pool };
