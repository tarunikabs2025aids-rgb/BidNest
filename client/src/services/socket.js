import { io } from 'socket.io-client';

let socket = null;

export function connectSocket(token) {
  if (socket) {
    socket.disconnect();
  }
  const url = import.meta.env.VITE_SOCKET_URL || '/';
  socket = io(url, {
    auth: { token: token || '' },
    transports: ['websocket', 'polling'],
  });
  return socket;
}

export function getSocket() {
  if (!socket) {
    return connectSocket(localStorage.getItem('bidnest_token') || '');
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
