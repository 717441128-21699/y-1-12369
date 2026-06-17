const MessageService = require('../services/MessageService');

const userSockets = new Map();
const userRooms = new Map();

const setupSocket = (io) => {
  io.on('connection', (socket) => {
    console.log('Socket connected:', socket.id);

    socket.on('join', async (data) => {
      const { userId, role, farmId } = data;
      
      if (!userId) {
        socket.emit('error', { message: '用户ID不能为空' });
        return;
      }

      userSockets.set(userId, socket.id);
      socket.userId = userId;
      socket.role = role;
      socket.farmId = farmId;

      socket.join(`user:${userId}`);
      socket.join(`role:${role}`);
      if (farmId) socket.join(`farm:${farmId}`);

      userRooms.set(userId, [`user:${userId}`, `role:${role}`, farmId ? `farm:${farmId}` : null].filter(Boolean));

      const unreadCount = await MessageService.getUnreadCount(userId);
      socket.emit('unreadCount', { count: unreadCount });

      console.log(`User ${userId} joined rooms:`, userRooms.get(userId));
    });

    socket.on('markAsRead', async (data) => {
      const { messageIds } = data;
      if (!socket.userId) return;

      try {
        await MessageService.markAsRead(messageIds, socket.userId);
        const unreadCount = await MessageService.getUnreadCount(socket.userId);
        socket.emit('unreadCount', { count: unreadCount });
        socket.emit('markAsReadSuccess', { messageIds });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('getUnreadCount', async () => {
      if (!socket.userId) return;
      try {
        const count = await MessageService.getUnreadCount(socket.userId);
        socket.emit('unreadCount', { count });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('ping', () => {
      socket.emit('pong', { timestamp: new Date().toISOString() });
    });

    socket.on('disconnect', () => {
      if (socket.userId) {
        userSockets.delete(socket.userId);
        userRooms.delete(socket.userId);
        console.log('Socket disconnected:', socket.id, 'user:', socket.userId);
      }
    });
  });

  io.pushToUser = async (userId, event, data) => {
    const rooms = userRooms.get(userId);
    if (rooms) {
      rooms.forEach(room => {
        io.to(room).emit(event, data);
      });
      return true;
    }
    return false;
  };

  io.pushToRole = (role, event, data) => {
    io.to(`role:${role}`).emit(event, data);
  };

  io.pushToFarm = (farmId, event, data) => {
    io.to(`farm:${farmId}`).emit(event, data);
  };

  io.pushToAll = (event, data) => {
    io.emit(event, data);
  };

  io.getUserSocketId = (userId) => {
    return userSockets.get(userId);
  };

  io.isUserOnline = (userId) => {
    return userSockets.has(userId);
  };

  io.getOnlineUsers = () => {
    return Array.from(userSockets.keys());
  };

  return io;
};

module.exports = { setupSocket, userSockets, userRooms };
