import { Server } from 'socket.io';
import { WS_EVENTS } from '@digital/shared';

export function attachSocketServer(httpServer, { env, firebaseVerifier, authService, store }) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins.includes('*') ? '*' : env.corsOrigins,
      credentials: true
    }
  });

  // userId -> Set<socketId>
  const onlineUsers = new Map();

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');
      if (!token) return next(new Error('UNAUTHORIZED'));
      const decoded = await firebaseVerifier.verifyIdToken(token);
      const user = await authService.syncAuthenticatedUser(decoded);
      if (user.status !== 'active') return next(new Error('ACCOUNT_DISABLED'));
      socket.data.user = user;
      next();
    } catch (err) {
      next(err);
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.data.user.id;
    socket.join(`user:${userId}`);

    const set = onlineUsers.get(userId) || new Set();
    const wasOffline = set.size === 0;
    set.add(socket.id);
    onlineUsers.set(userId, set);

    // Join all user conversations
    const memberships = await store.filter('conversation_members', (m) => m.userId === userId);
    for (const m of memberships) socket.join(`conv:${m.conversationId}`);

    if (wasOffline) {
      io.emit(WS_EVENTS.USER_ONLINE, { userId, at: new Date().toISOString() });
    }

    socket.on('chat:join', async ({ conversationId }) => {
      const member = await store.findOne(
        'conversation_members',
        (m) => m.conversationId === conversationId && m.userId === userId
      );
      if (member) socket.join(`conv:${conversationId}`);
    });

    socket.on(WS_EVENTS.CHAT_TYPING, ({ conversationId, isTyping }) => {
      socket.to(`conv:${conversationId}`).emit(WS_EVENTS.CHAT_TYPING, {
        conversationId,
        userId,
        isTyping: Boolean(isTyping)
      });
    });

    socket.on('disconnect', async () => {
      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);
          const at = new Date().toISOString();
          await store.update('users', userId, { lastSeenAt: at }).catch(() => {});
          io.emit(WS_EVENTS.USER_OFFLINE, { userId, at });
        }
      }
    });
  });

  return {
    io,
    onlineUsers,
    emitToConversation: (conversationId, event, payload) => {
      io.to(`conv:${conversationId}`).emit(event, payload);
    },
    emitToUsers: (userIds, event, payload) => {
      for (const uid of new Set(userIds || [])) {
        io.to(`user:${uid}`).emit(event, payload);
      }
    },
    emitGlobal: (event, payload) => {
      io.emit(event, payload);
    }
  };
}
