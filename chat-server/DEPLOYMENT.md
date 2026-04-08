# Chat Server Deployment Guide

## Deploy to Render

1. **Push code to GitHub**
   ```bash
   cd chat-server
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/iqra22topak22/real_time_chat.git
   git push -u origin master
   ```

2. **Deploy on Render**
   - Go to https://render.com
   - Sign in with GitHub
   - Click "New +" → "Web Service"
   - Connect repository: `real_time_chat`
   - Configure:
     - **Name:** `chat-server`
     - **Root Directory:** `chat-server`
     - **Build Command:** `npm install && npm run build`
     - **Start Command:** `node dist/server.js`
     - **Environment Variables:**
       - `PORT`: `3002` (Render will override this)
       - `CORS_ORIGIN`: Your frontend URL (e.g., `https://your-app.vercel.app`)
       - `DATABASE_URL`: Your Neon PostgreSQL connection string
       - `NODE_ENV`: `production`

3. **Get your Render URL**
   - After deployment, you'll get a URL like: `https://chat-server-xxxx.onrender.com`

4. **Update frontend environment variable**
   - In your `chat-app/.env.local`:
     ```
     NEXT_PUBLIC_SOCKET_URL=https://chat-server-xxxx.onrender.com
     ```
   - Commit and push to GitHub

5. **Deploy frontend on Vercel**
   - Go to https://vercel.com/new
   - Import your `real_time_chat` repository
   - Set Root Directory: `chat-app`
   - Add environment variable: `NEXT_PUBLIC_SOCKET_URL` = your Render URL
   - Deploy

## Deploy to Railway

1. **Go to https://railway.app**
2. Sign in with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Select `real_time_chat`
5. Set Root Directory: `chat-server`
6. Add environment variables (same as Render above)
7. Deploy!

## Deploy Frontend on Vercel

1. **Go to https://vercel.com/new**
2. Import `real_time_chat` repository
3. Configure:
   - **Root Directory:** `chat-app`
   - **Framework:** Next.js
   - **Environment Variables:**
     - `NEXT_PUBLIC_SOCKET_URL`: Your backend URL (from Render/Railway)
4. Deploy!
