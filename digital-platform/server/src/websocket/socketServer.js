import { Server } from 'socket.io';
import { WS_EVENTS } from '@digital/shared';

export function attachSocketServer(httpServer, { env, supabaseVerifier, authService, store }) {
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
      // Allow anonymous guest socket strictly for WebRTC public call rooms
      if (socket.handshake.auth?.guestId && socket.handshake.auth?.callRoomId) {
        socket.data.isGuest = true;
        socket.data.guestId = String(socket.handshake.auth.guestId).slice(0, 60);
        socket.data.callRoomId = String(socket.handshake.auth.callRoomId).slice(0, 80);
        return next();
      }

      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');
      if (!token) return next(new Error('UNAUTHORIZED'));
      const decoded = await supabaseVerifier.verifyAccessToken(token);
      const user = await authService.syncAuthenticatedUser(decoded);
      if (user.status !== 'active') return next(new Error('ACCOUNT_DISABLED'));
      socket.data.user = user;
      next();
    } catch (err) {
      next(err);
    }
  });

  io.on('connection', async (socket) => {
    // Guest WebRTC signaling scope (cannot access chats or app events!)
    if (socket.data.isGuest) {
      const room = `rtc:${socket.data.callRoomId}`;
      socket.join(room);
      socket.to(room).emit('webrtc:peer_joined', { peerId: socket.data.guestId, isGuest: true });

      socket.on('webrtc:offer', ({ to, sdp }) => {
        socket.to(room).emit('webrtc:offer', { from: socket.data.guestId, to, sdp });
      });
      socket.on('webrtc:answer', ({ to, sdp }) => {
        socket.to(room).emit('webrtc:answer', { from: socket.data.guestId, to, sdp });
      });
      socket.on('webrtc:ice', ({ to, candidate }) => {
        socket.to(room).emit('webrtc:ice', { from: socket.data.guestId, to, candidate });
      });
      socket.on('disconnect', () => {
        socket.to(room).emit('webrtc:peer_left', { peerId: socket.data.guestId });
      });
      return;
    }

    const userId = socket.data.user.id;
    socket.join(`user:${userId}`);

    const set = onlineUsers.get(userId) || new Set();
    const wasOffline = set.size === 0;
    set.add(socket.id);
    onlineUsers.set(userId, set);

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

    // Direct WebRTC P2P signaling events (offer / answer / ICE candidate)
    socket.on('webrtc:join', ({ roomId }) => {
      const room = `rtc:${roomId}`;
      socket.join(room);
      socket.to(room).emit('webrtc:peer_joined', { peerId: userId, isGuest: false });
    });

    socket.on('webrtc:leave', ({ roomId }) => {
      const room = `rtc:${roomId}`;
      socket.leave(room);
      socket.to(room).emit('webrtc:peer_left', { peerId: userId });
    });

    socket.on('webrtc:offer', ({ roomId, to, sdp }) => {
      socket.to(`rtc:${roomId}`).emit('webrtc:offer', { from: userId, to, sdp });
    });

    socket.on('webrtc:answer', ({ roomId, to, sdp }) => {
      socket.to(`rtc:${roomId}`).emit('webrtc:answer', { from: userId, to, sdp });
    });

    socket.on('webrtc:ice', ({ roomId, to, candidate }) => {
      socket.to(`rtc:${roomId}`).emit('webrtc:ice', { from: userId, to, candidate });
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
