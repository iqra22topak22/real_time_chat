import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { MessageRepository } from './db/MessageRepository';
import { UserManager } from './UserManager';
import { registerSocketHandlers } from './socketHandlers';
import { ServerToClientEvents, ClientToServerEvents } from './types';

const PORT = process.env.PORT || 3002;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

const app = express();
const server = createServer(app);

// Middleware
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json());

// Server status UI
app.get('/', (_req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Chat Server Status</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: #e2e8f0; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
        .container { max-width: 600px; width: 100%; padding: 2rem; }
        .card { background: #1e293b; border-radius: 16px; padding: 2rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); }
        h1 { font-size: 1.5rem; margin-bottom: 0.5rem; color: #10b981; }
        .badge { display: inline-block; padding: 0.25rem 0.75rem; background: #10b981; color: #fff; border-radius: 9999px; font-size: 0.75rem; font-weight: 600; margin-bottom: 1.5rem; }
        .info { display: flex; flex-direction: column; gap: 1rem; }
        .info-item { display: flex; justify-content: space-between; padding: 0.75rem 1rem; background: #334155; border-radius: 8px; }
        .info-item span:first-child { color: #94a3b8; }
        .info-item span:last-child { font-weight: 600; color: #f1f5f9; }
        .links { margin-top: 1.5rem; display: flex; gap: 0.75rem; flex-wrap: wrap; }
        .links a { display: inline-block; padding: 0.5rem 1rem; background: #10b981; color: #fff; text-decoration: none; border-radius: 8px; font-size: 0.875rem; font-weight: 500; transition: background 0.2s; }
        .links a:hover { background: #059669; }
        .links a.secondary { background: #475569; }
        .links a.secondary:hover { background: #334155; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="card">
          <h1>🚀 Chat Server Running</h1>
          <div class="badge">● ONLINE</div>
          <div class="info">
            <div class="info-item"><span>Port</span><span>${PORT}</span></div>
            <div class="info-item"><span>CORS Origin</span><span>${CORS_ORIGIN}</span></div>
            <div class="info-item"><span>Database</span><span>PostgreSQL (Neon)</span></div>
            <div class="info-item"><span>Socket.IO</span><span>Ready</span></div>
          </div>
          <div class="links">
            <a href="/health">🔍 Health Check</a>
            <a href="/users">👥 Online Users</a>
            <a href="/messages/stats">📊 Message Stats</a>
            <a href="http://localhost:3000" class="secondary">🎨 Open Frontend →</a>
          </div>
        </div>
      </div>
    </body>
    </html>
  `);
});

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Online users endpoint
app.get('/users', (_req, res) => {
  const users = userManager.getAllUsers();
  res.json({ count: users.length, users });
});

// Message stats endpoint
app.get('/messages/stats', async (_req, res) => {
  try {
    const count = await messageRepo.getMessageCount();
    res.json({ totalMessages: count });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch message stats' });
  }
});

const userManager = new UserManager();
const messageRepo = new MessageRepository();

// Socket.IO setup
const io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

// Register socket handlers with DB repo
registerSocketHandlers(io, userManager, messageRepo);

// Graceful shutdown
async function shutdown() {
  console.log('\n🛑 Shutting down gracefully...');
  server.close(() => {
    console.log('✅ HTTP server closed');
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Start server
async function start() {
  try {
    await messageRepo.initDatabase();
    console.log('[DB] Database initialized');

    const msgCount = await messageRepo.getMessageCount();
    console.log(`📊 Existing messages in DB: ${msgCount}`);

    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📡 Socket.IO ready`);
      console.log(`🐘 PostgreSQL connected`);
      console.log(`🌐 CORS enabled for: ${CORS_ORIGIN}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

start();
