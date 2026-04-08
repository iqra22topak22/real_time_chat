import { Server, Socket } from 'socket.io';
import { UserManager } from './UserManager';
import { MessageRepository } from './db/MessageRepository';
import { RoomManager } from './RoomManager';
import { ServerToClientEvents, ClientToServerEvents, Message, PrivateMessage } from './types';
import { v4 as uuidv4 } from 'uuid';

export function registerSocketHandlers(
  io: Server<ClientToServerEvents, ServerToClientEvents>,
  userManager: UserManager,
  messageRepo: MessageRepository
) {
  io.on('connection', (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
    console.log(`[SOCKET] New connection: ${socket.id}`);

    let currentRoomId: string | null = null;

    // Handle user joining
    socket.on('user:join', async (data, callback) => {
      const { username } = data;

      if (!username || username.trim().length === 0) {
        return callback({ success: false, error: 'Username is required' });
      }

      if (userManager.isUsernameTaken(username)) {
        return callback({ success: false, error: 'Username already taken' });
      }

      const user = userManager.addUser(socket.id, username.trim());
      console.log(`[USER] ${user.username} joined the chat`);

      callback({ success: true, user });

      socket.emit('user:connected', {
        user,
        onlineUsers: userManager.getAllUsers(),
      });

      socket.broadcast.emit('user:connected', {
        user,
        onlineUsers: userManager.getAllUsers(),
      });
    });

    // Fetch public message history
    socket.on('message:history', async (callback) => {
      try {
        const messages = await messageRepo.getRecentMessages(100);
        callback(
          messages.map((m) => ({
            id: m.id,
            userId: m.user_id,
            username: m.username,
            content: m.content,
            timestamp: m.created_at,
            status: m.status as Message['status'],
          }))
        );
      } catch (err) {
        console.error('[SOCKET] Failed to fetch public history:', err);
        callback([]);
      }
    });

    // Join a private room
    socket.on('room:join', async (data, callback) => {
      const user = userManager.getUser(socket.id);
      if (!user) return callback({ success: false });

      const roomId = RoomManager.getRoomId(user.id, data.userId);
      currentRoomId = roomId;

      socket.join(roomId);
      console.log(`[ROOM] ${user.username} joined room ${roomId}`);

      // Mark unread messages from this user as seen (optimized query)
      const unseenMessages = await messageRepo.getUnseenMessagesInRoom(roomId, user.id);
      
      for (const msg of unseenMessages) {
        await messageRepo.updateMessageStatus(msg.id, 'seen');
        const sender = userManager.getUserById(msg.user_id);
        if (sender) {
          socket.to(sender.socketId).emit('message:seen', { messageId: msg.id });
        }
      }
      
      if (unseenMessages.length > 0) {
        console.log(`[STATUS] Marked ${unseenMessages.length} messages as seen`);
      }

      callback({ success: true, roomId });
    });

    // Leave current private room
    socket.on('room:leave', () => {
      if (currentRoomId) {
        socket.leave(currentRoomId);
        console.log(`[ROOM] Left room ${currentRoomId}`);
        currentRoomId = null;
      }
    });

    // Fetch private message history
    socket.on('message:private:history', async (data, callback) => {
      const user = userManager.getUser(socket.id);
      if (!user) return callback([]);

      try {
        const messages = await messageRepo.getPrivateMessages(user.id, data.userId, 100);
        callback(
          messages.map((m) => ({
            id: m.id,
            userId: m.user_id,
            username: m.username,
            content: m.content,
            timestamp: m.created_at,
            roomId: m.room_id || '',
            recipientId: m.recipient_id || '',
            status: m.status as Message['status'],
          }))
        );

        // Mark messages sent to this user as seen
        for (const msg of messages) {
          if (msg.recipient_id === user.id && msg.status !== 'seen') {
            await messageRepo.updateMessageStatus(msg.id, 'seen');
            const sender = userManager.getAllUsers().find((u) => u.id === msg.user_id);
            if (sender) {
              socket.to(sender.socketId).emit('message:seen', { messageId: msg.id });
            }
          }
        }
      } catch (err) {
        console.error('[SOCKET] Failed to fetch private history:', err);
        callback([]);
      }
    });

    // Handle public message sending
    socket.on('message:send', async (data) => {
      const user = userManager.getUser(socket.id);
      if (!user) return;

      const messageId = uuidv4();
      const timestamp = new Date();

      const message: Message = {
        id: messageId,
        userId: user.id,
        username: user.username,
        content: data.content.trim(),
        timestamp,
        status: 'delivered',
      };

      messageRepo
        .saveMessage(messageId, user.id, user.username, message.content, timestamp)
        .then(() => console.log(`[DB] Public message saved: ${messageId}`))
        .catch((err) => console.error(`[DB] Failed to save public message:`, err));

      console.log(`[PUBLIC] ${user.username}: ${message.content}`);

      // Tell sender it's delivered
      socket.emit('message:delivered', { messageId });
      io.emit('message:broadcast', message);
    });

    // Handle private message sending
    socket.on('message:private:send', async (data) => {
      const sender = userManager.getUser(socket.id);
      const recipient = userManager.getAllUsers().find((u) => u.id === data.recipientId);

      if (!sender || !recipient) return;

      const roomId = RoomManager.getRoomId(sender.id, recipient.id);
      const messageId = uuidv4();
      const timestamp = new Date();

      const privateMessage: PrivateMessage = {
        id: messageId,
        userId: sender.id,
        username: sender.username,
        content: data.content.trim(),
        timestamp,
        roomId,
        recipientId: recipient.id,
        status: 'delivered',
      };

      messageRepo
        .saveMessage(messageId, sender.id, sender.username, privateMessage.content, timestamp, roomId, recipient.id)
        .then(() => console.log(`[DB] Private message saved: ${messageId}`))
        .catch((err) => console.error(`[DB] Failed to save private message:`, err));

      console.log(`[PRIVATE] ${sender.username} → ${recipient.username}: ${privateMessage.content}`);

      // Tell sender it's delivered
      socket.emit('message:delivered', { messageId });
      io.to(roomId).emit('message:private', privateMessage);
    });

    // Acknowledge seen status
    socket.on('message:seen:ack', async (data) => {
      await messageRepo.updateMessageStatus(data.messageId, 'seen');
    });

    // Public typing indicator
    socket.on('typing:start', () => {
      const user = userManager.getUser(socket.id);
      if (!user) return;
      socket.broadcast.emit('user:typing', { userId: user.id, username: user.username });
    });

    socket.on('typing:stop', () => {
      const user = userManager.getUser(socket.id);
      if (!user) return;
      socket.broadcast.emit('user:stoppedTyping', { userId: user.id, username: user.username });
    });

    // Private typing indicator
    socket.on('typing:private:start', (data) => {
      const sender = userManager.getUser(socket.id);
      const recipient = userManager.getAllUsers().find((u) => u.id === data.recipientId);
      if (!sender || !recipient) return;

      const roomId = RoomManager.getRoomId(sender.id, recipient.id);
      io.to(roomId).emit('typing:private:start', { userId: sender.id, username: sender.username });
    });

    socket.on('typing:private:stop', (data) => {
      const sender = userManager.getUser(socket.id);
      const recipient = userManager.getAllUsers().find((u) => u.id === data.recipientId);
      if (!sender || !recipient) return;

      const roomId = RoomManager.getRoomId(sender.id, recipient.id);
      io.to(roomId).emit('typing:private:stop', { userId: sender.id, username: sender.username });
    });

    // Handle user list request
    socket.on('users:list', (callback) => {
      callback(userManager.getAllUsers());
    });

    // Handle disconnect
    socket.on('disconnect', (reason) => {
      const user = userManager.removeUser(socket.id);
      console.log(`[SOCKET] Disconnected: ${socket.id} (${reason})`);

      if (currentRoomId) {
        socket.leave(currentRoomId);
      }

      if (user) {
        console.log(`[USER] ${user.username} left the chat`);
        io.emit('user:disconnected', {
          userId: user.id,
          onlineUsers: userManager.getAllUsers(),
        });
      }
    });
  });
}
