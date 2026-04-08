import { UserManager } from './UserManager';

export class RoomManager {
  // roomId = sorted pair of userIds: "userA::userB"
  private static makeRoomId(userId1: string, userId2: string): string {
    return [userId1, userId2].sort().join('::');
  }

  joinRoom(socketId: string, roomId: string): void {
    // This is handled via socket.join() in socketHandlers
    // This class provides helper utilities only
  }

  static getRoomId(userId1: string, userId2: string): string {
    return this.makeRoomId(userId1, userId2);
  }
}
