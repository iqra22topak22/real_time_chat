import { User } from './types';
import { v4 as uuidv4 } from 'uuid';

export class UserManager {
  private users: Map<string, User> = new Map(); // socketId -> User
  private userByUsername: Map<string, string> = new Map(); // username -> socketId

  addUser(socketId: string, username: string): User {
    // Check if this username already exists with a different socket
    const existingSocketId = this.userByUsername.get(username.toLowerCase());
    if (existingSocketId && existingSocketId !== socketId) {
      // Remove old connection
      this.users.delete(existingSocketId);
    }

    const user: User = {
      id: existingSocketId || socketId, // Keep same ID if reconnecting
      username,
      socketId,
      joinedAt: new Date(),
    };
    
    this.users.set(socketId, user);
    this.userByUsername.set(username.toLowerCase(), socketId);
    return user;
  }

  removeUser(socketId: string): User | undefined {
    const user = this.users.get(socketId);
    if (user) {
      this.userByUsername.delete(user.username.toLowerCase());
    }
    this.users.delete(socketId);
    return user;
  }

  getUser(socketId: string): User | undefined {
    return this.users.get(socketId);
  }

  getUserByUsername(username: string): User | undefined {
    const socketId = this.userByUsername.get(username.toLowerCase());
    return socketId ? this.users.get(socketId) : undefined;
  }

  getUserById(userId: string): User | undefined {
    // Find user by their stable ID (not socket ID)
    return Array.from(this.users.values()).find((u) => u.id === userId);
  }

  getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  getUserCount(): number {
    return this.users.size;
  }

  isUsernameTaken(username: string): boolean {
    return this.userByUsername.has(username.toLowerCase());
  }
}
