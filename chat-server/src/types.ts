export type MessageStatus = 'sent' | 'delivered' | 'seen';

export interface User {
  id: string;
  username: string;
  socketId: string;
  joinedAt: Date;
}

export interface PrivateMessage extends Message {
  roomId: string;
  recipientId: string;
}

export interface Message {
  id: string;
  userId: string;
  username: string;
  content: string;
  timestamp: Date;
  status?: MessageStatus;
}

export interface ServerToClientEvents {
  'user:connected': (data: { user: User; onlineUsers: User[] }) => void;
  'user:disconnected': (data: { userId: string; onlineUsers: User[] }) => void;
  'message:broadcast': (data: Message) => void;
  'message:private': (data: PrivateMessage) => void;
  'message:delivered': (data: { messageId: string }) => void;
  'message:seen': (data: { messageId: string }) => void;
  'message:history': (data: Message[]) => void;
  'message:private:history': (data: PrivateMessage[]) => void;
  'user:typing': (data: { userId: string; username: string }) => void;
  'user:stoppedTyping': (data: { userId: string; username: string }) => void;
  'typing:private:start': (data: { userId: string; username: string }) => void;
  'typing:private:stop': (data: { userId: string; username: string }) => void;
}

export interface ClientToServerEvents {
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
