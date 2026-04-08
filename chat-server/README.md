# Chat Server

Real-time chat server built with **Express**, **Socket.IO**, and **Neon PostgreSQL**.

## Features

- User connection handling with online/offline tracking
- Message broadcasting with **persistent storage** (Neon PostgreSQL)
- Message history on join — fetches last 100 messages from DB
- Real-time typing indicators with auto-expiry
- Automatic disconnect handling and user list updates
- CORS support, graceful shutdown

## Getting Started

### Install Dependencies

```bash
npm install
```

### Configure Database

Set your Neon PostgreSQL connection string in `.env`:

```env
DATABASE_URL=postgresql://user:password@ep-xxxx.neon.tech/dbname
```

### Development

```bash
npm run dev
```

### Production

```bash
npm run build
npm start
```

Server runs on `http://localhost:3002` by default.

## Environment Variables

| Variable         | Description                          | Default                  |
|------------------|--------------------------------------|--------------------------|
| `PORT`           | Server port                          | `3002`                   |
| `CORS_ORIGIN`    | Allowed CORS origin                  | `http://localhost:3000`  |
| `DATABASE_URL`   | Neon PostgreSQL connection string    | *(required)*             |

## Database Schema

```sql
CREATE TABLE messages (
  id        UUID PRIMARY KEY,
  user_id   TEXT NOT NULL,
  username  TEXT NOT NULL,
  content   TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_timestamp ON messages (timestamp DESC);
CREATE INDEX idx_messages_user_id   ON messages (user_id);
```

The table is auto-created on first run.

## API Endpoints

### HTTP

| Method | Path               | Description                |
|--------|--------------------|----------------------------|
| GET    | `/health`          | Health check               |
| GET    | `/users`           | List online users          |
| GET    | `/messages/stats`  | Total message count in DB  |

### Socket.IO Events

#### Client → Server

| Event              | Payload                                    | Description                    |
|--------------------|--------------------------------------------|--------------------------------|
| `user:join`        | `{ username: string }`                     | Join the chat                  |
| `message:send`     | `{ content: string }`                      | Send a message (saved to DB)   |
| `message:history`  | — → `(messages: Message[])`                | Fetch last 100 messages from DB|
| `typing:start`     | —                                          | Start typing indicator         |
| `typing:stop`      | —                                          | Stop typing indicator          |
| `users:list`       | — → `(users: User[])`                      | Request online users list      |

#### Server → Client

| Event                 | Payload                                      | Description                     |
|-----------------------|----------------------------------------------|---------------------------------|
| `user:connected`      | `{ user: User, onlineUsers: User[] }`        | New user joined                 |
| `user:disconnected`   | `{ userId: string, onlineUsers: User[] }`    | User left                       |
| `message:broadcast`   | `Message`                                    | New message from any user       |
| `user:typing`         | `{ userId: string, username: string }`       | User started typing             |
| `user:stoppedTyping`  | `{ userId: string, username: string }`       | User stopped typing             |

## Project Structure

```
src/
├── server.ts              # Express app, HTTP routes, startup
├── socketHandlers.ts      # Socket.IO event handlers
├── UserManager.ts         # In-memory user storage
├── types.ts               # TypeScript type definitions
└── db/
    ├── pool.ts            # pg connection pool + query helpers
    ├── migrate.ts         # Auto-migration (CREATE TABLE)
    └── MessageRepository.ts  # Message CRUD operations
```
