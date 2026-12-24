import { io, type Socket } from 'socket.io-client';
import { MOBILE_ENV } from '@/config/env';
import { getFreshIdToken } from '@/services/firebase';

let socket: Socket | null = null;

export async function connectSocket(): Promise<Socket | null> {
  const token = await getFreshIdToken();
  if (!token) return null;
  if (socket?.connected) return socket;
  socket = io(MOBILE_ENV.apiUrl, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1500
  });
  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
