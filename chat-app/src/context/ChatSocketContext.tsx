'use client';

import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';

// ── Types ───────────────────────────────────────────────────────────────
export type MessageStatus = 'sent' | 'delivered' | 'seen';

export interface User {
  id: string;
  username: string;
  socketId: string;
  joinedAt: Date;
}

export interface OfflineUser extends User {
  lastSeen: Date;
}

export interface Message {
  id: string;
  userId: string;
  username: string;
  content: string;
  timestamp: Date;
  status: MessageStatus;
}

export interface PrivateMessage {
  id: string;
  userId: string;
  username: string;
  content: string;
  timestamp: Date;
  roomId: string;
  recipientId: string;
  status: MessageStatus;
}

export interface SystemNotification {
  id: string;
  type: 'join' | 'leave';
  username: string;
  timestamp: Date;
}

interface ServerToClientEvents {
  'user:connected': (data: { user: User; onlineUsers: User[] }) => void;
  'user:disconnected': (data: { userId: string; onlineUsers: User[] }) => void;
  'message:broadcast': (data: Message) => void;
  'message:private': (data: PrivateMessage) => void;
  'message:delivered': (data: { messageId: string }) => void;
  'message:seen': (data: { messageId: string }) => void;
  'user:typing': (data: { userId: string; username: string }) => void;
  'user:stoppedTyping': (data: { userId: string; username: string }) => void;
  'typing:private:start': (data: { userId: string; username: string }) => void;
  'typing:private:stop': (data: { userId: string; username: string }) => void;
}

interface ClientToServerEvents {
  'user:join': (data: { username: string }, callback: (response: { success: boolean; user?: User; error?: string }) => void) => void;
  'message:send': (data: { content: string }) => void;
  'message:history': (callback: (messages: Message[]) => void) => void;
  'message:private:send': (data: { content: string; recipientId: string }) => void;
  'message:private:history': (data: { userId: string }, callback: (messages: PrivateMessage[]) => void) => void;
  'message:seen:ack': (data: { messageId: string }) => void;
  'room:join': (data: { userId: string }, callback: (response: { success: boolean; roomId?: string }) => void) => void;
  'room:leave': () => void;
  'typing:start': () => void;
  'typing:stop': () => void;
  'typing:private:start': (data: { recipientId: string }) => void;
  'typing:private:stop': (data: { recipientId: string }) => void;
  'users:list': (callback: (users: User[]) => void) => void;
}

// ── Context ─────────────────────────────────────────────────────────────
interface ChatSocketContextValue {
  socket: Socket<ServerToClientEvents, ClientToServerEvents> | null;
  currentUser: User | null;
  onlineUsers: User[];
  offlineUsers: OfflineUser[];
  messages: Message[];
  privateMessages: PrivateMessage[];
  selectedUser: User | null;
  isPrivateChat: boolean;
  typingUsers: Map<string, string>;
  notifications: SystemNotification[];
  joinChat: (username: string) => Promise<{ success: boolean; error?: string }>;
  sendMessage: (content: string) => void;
  sendPrivateMessage: (content: string) => void;
  selectUser: (user: User | null) => void;
  loadPublicHistory: () => Promise<void>;
  loadPrivateHistory: (userId: string) => Promise<void>;
  startTyping: () => void;
  stopTyping: () => void;
  startPrivateTyping: () => void;
  stopPrivateTyping: () => void;
  isConnected: boolean;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;
}

const ChatSocketContext = createContext<ChatSocketContextValue | null>(null);

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3002';
console.log(`[SOCKET CONFIG] Server URL: ${SOCKET_URL}`);

const TYPING_TIMEOUT_MS = 3000;

// ── Helpers ─────────────────────────────────────────────────────────────
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - new Date(date).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);

  if (diffSec < 30) return 'just now';
  if (diffSec < 60) return 'a moment ago';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// ── Provider ────────────────────────────────────────────────────────────
export function ChatSocketProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<User[]>([]);
  const [offlineUsers, setOfflineUsers] = useState<OfflineUser[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [privateMessages, setPrivateMessages] = useState<PrivateMessage[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [typingUsers, setTypingUsers] = useState<Map<string, string>>(new Map());
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  const typingTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  // Auto-dismiss notifications
  useEffect(() => {
    if (notifications.length === 0) return;
    const timer = setTimeout(() => {
      setNotifications((prev) => prev.slice(1));
    }, 5000);
    return () => clearTimeout(timer);
  }, [notifications]);

  const scheduleTypingExpiry = useCallback((userId: string) => {
    const existing = typingTimersRef.current.get(userId);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(userId);
        return next;
      });
      typingTimersRef.current.delete(userId);
    }, TYPING_TIMEOUT_MS);

    typingTimersRef.current.set(userId, timer);
  }, []);

  // Initialize socket
  useEffect(() => {
    console.log('[SOCKET] Initializing connection to:', SOCKET_URL);
    
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 10,
      timeout: 10000,
      autoConnect: true,
      forceNew: false,
    });

    socketRef.current = socket;

    // Connection events
    socket.on('connect', () => {
      console.log('[SOCKET] ✅ Connected to server:', socket.id);
      setIsConnected(true);
    });

    socket.on('connect_error', (error) => {
      console.error('[SOCKET] ❌ Connection error:', error.message);
      setIsConnected(false);
    });

    socket.on('reconnect', (attemptNumber) => {
      console.log(`[SOCKET] 🔄 Reconnected after ${attemptNumber} attempts`);
      setIsConnected(true);
    });

    socket.on('reconnect_attempt', (attemptNumber) => {
      console.log(`[SOCKET] 🔄 Reconnection attempt ${attemptNumber}`);
    });

    socket.on('reconnect_error', (error) => {
      console.error('[SOCKET] ❌ Reconnection error:', error.message);
    });

    socket.on('reconnect_failed', () => {
      console.error('[SOCKET] ❌ Reconnection failed - max attempts reached');
      setIsConnected(false);
    });

    socket.on('disconnect', (reason) => {
      console.log('[SOCKET] ⚠️ Disconnected:', reason);
      setIsConnected(false);
      
      // Only clear state if it's a server-initiated disconnect
      // For client-initiated or network issues, keep state for reconnection
      if (reason === 'io server disconnect') {
        setCurrentUser(null);
        setOnlineUsers([]);
      }
      
      typingTimersRef.current.forEach((t) => clearTimeout(t));
      typingTimersRef.current.clear();
      setTypingUsers(new Map());
    });

    socket.on('user:connected', (data) => {
      setOnlineUsers(data.onlineUsers);

      if (data.user.id !== socket.id) {
        setNotifications((prev) => [...prev, {
          id: `join-${data.user.id}-${Date.now()}`,
          type: 'join',
          username: data.user.username,
          timestamp: new Date(),
        }]);
      }

      setOfflineUsers((prev) => prev.filter((u) => u.id !== data.user.id));
    });

    socket.on('user:disconnected', (data) => {
      setOnlineUsers((prev) => {
        const leftUser = prev.find((u) => u.id === data.userId);
        if (leftUser) {
          setOfflineUsers((offPrev) => {
            if (offPrev.find((u) => u.id === leftUser.id)) return offPrev;
            return [...offPrev, { ...leftUser, lastSeen: new Date() }];
          });

          setNotifications((prev) => [...prev, {
            id: `leave-${leftUser.id}-${Date.now()}`,
            type: 'leave',
            username: leftUser.username,
            timestamp: new Date(),
          }]);
        }
        return data.onlineUsers;
      });

      const timer = typingTimersRef.current.get(data.userId);
      if (timer) {
        clearTimeout(timer);
        typingTimersRef.current.delete(data.userId);
      }
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(data.userId);
        return next;
      });
    });

    // Public messages
    socket.on('message:broadcast', (message) => {
      setMessages((prev) => [...prev, { ...message, status: message.status ?? 'delivered' }]);
    });

    // Private messages
    socket.on('message:private', (message) => {
      setPrivateMessages((prev) => [...prev, { ...message, status: message.status ?? 'delivered' }]);
    });

    // Status: delivered
    socket.on('message:delivered', (data) => {
      setMessages((prev) => prev.map((m) => m.id === data.messageId ? { ...m, status: 'delivered' as const } : m));
      setPrivateMessages((prev) => prev.map((m) => m.id === data.messageId ? { ...m, status: 'delivered' as const } : m));
    });

    // Status: seen
    socket.on('message:seen', (data) => {
      setMessages((prev) => prev.map((m) => m.id === data.messageId ? { ...m, status: 'seen' as const } : m));
      setPrivateMessages((prev) => prev.map((m) => m.id === data.messageId ? { ...m, status: 'seen' as const } : m));
    });

    socket.on('user:typing', (data) => {
      setTypingUsers((prev) => new Map(prev).set(data.userId, data.username));
      scheduleTypingExpiry(data.userId);
    });

    socket.on('user:stoppedTyping', (data) => {
      const timer = typingTimersRef.current.get(data.userId);
      if (timer) {
        clearTimeout(timer);
        typingTimersRef.current.delete(data.userId);
      }
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(data.userId);
        return next;
      });
    });

    socket.on('typing:private:start', (data) => {
      setTypingUsers((prev) => new Map(prev).set(data.userId, data.username));
      scheduleTypingExpiry(data.userId);
    });

    socket.on('typing:private:stop', (data) => {
      const timer = typingTimersRef.current.get(data.userId);
      if (timer) {
        clearTimeout(timer);
        typingTimersRef.current.delete(data.userId);
      }
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(data.userId);
        return next;
      });
    });

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [scheduleTypingExpiry]);

  const joinChat = useCallback((username: string): Promise<{ success: boolean; error?: string }> => {
    return new Promise((resolve) => {
      if (!socketRef.current) {
        resolve({ success: false, error: 'Socket not connected' });
        return;
      }

      socketRef.current.emit('user:join', { username }, (response) => {
        if (response.success && response.user) {
          setCurrentUser(response.user);
        }
        resolve({ success: response.success, error: response.error });
      });
    });
  }, []);

  const selectUser = useCallback((user: User | null) => {
    if (!socketRef.current) return;

    socketRef.current.emit('room:leave');
    setSelectedUser(user);
    setPrivateMessages([]);
    setTypingUsers(new Map());

    if (user) {
      socketRef.current.emit('room:join', { userId: user.id }, (response) => {
        console.log(`[ROOM] Joined private chat with ${user.username}:`, response.success);
      });
    }
  }, []);

  const sendMessage = useCallback((content: string) => {
    if (!socketRef.current || !content.trim()) return;
    socketRef.current.emit('message:send', { content: content.trim() });
    socketRef.current.emit('typing:stop');
  }, []);

  const sendPrivateMessage = useCallback((content: string) => {
    if (!socketRef.current || !selectedUser || !content.trim()) return;
    socketRef.current.emit('message:private:send', {
      content: content.trim(),
      recipientId: selectedUser.id,
    });
    socketRef.current.emit('typing:private:stop', { recipientId: selectedUser.id });
  }, [selectedUser]);

  const loadPublicHistory = useCallback((): Promise<void> => {
    if (!socketRef.current) return Promise.resolve();
    return new Promise<void>((resolve) => {
      socketRef.current!.emit('message:history', (history) => {
        setMessages(history.map((m) => ({ ...m, status: m.status ?? 'delivered' })));
        console.log(`[HISTORY] Loaded ${history.length} public messages`);
        resolve();
      });
    });
  }, []);

  const loadPrivateHistory = useCallback((userId: string): Promise<void> => {
    if (!socketRef.current) return Promise.resolve();
    return new Promise<void>((resolve) => {
      socketRef.current!.emit('message:private:history', { userId }, (history) => {
        setPrivateMessages(history.map((m) => ({ ...m, status: m.status ?? 'delivered' })));
        console.log(`[HISTORY] Loaded ${history.length} private messages`);
        resolve();
      });
    });
  }, []);

  const startTyping = useCallback(() => socketRef.current?.emit('typing:start'), []);
  const stopTyping = useCallback(() => socketRef.current?.emit('typing:stop'), []);
  const startPrivateTyping = useCallback(() => {
    if (selectedUser) socketRef.current?.emit('typing:private:start', { recipientId: selectedUser.id });
  }, [selectedUser]);
  const stopPrivateTyping = useCallback(() => {
    if (selectedUser) socketRef.current?.emit('typing:private:stop', { recipientId: selectedUser.id });
  }, [selectedUser]);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearNotifications = useCallback(() => setNotifications([]), []);

  return (
    <ChatSocketContext.Provider
      value={{
        socket: socketRef.current,
        currentUser,
        onlineUsers,
        offlineUsers,
        messages,
        privateMessages,
        selectedUser,
        isPrivateChat: selectedUser !== null,
        typingUsers,
        notifications,
        joinChat,
        sendMessage,
        sendPrivateMessage,
        selectUser,
        loadPublicHistory,
        loadPrivateHistory,
        startTyping,
        stopTyping,
        startPrivateTyping,
        stopPrivateTyping,
        isConnected,
        dismissNotification,
        clearNotifications,
      }}
    >
      {children}
    </ChatSocketContext.Provider>
  );
}

export function useChatSocket() {
  const context = useContext(ChatSocketContext);
  if (!context) {
    throw new Error('useChatSocket must be used within ChatSocketProvider');
  }
  return context;
}

export { formatRelativeTime };
