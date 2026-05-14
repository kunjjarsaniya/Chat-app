import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.MODE === 'development'
  ? 'http://localhost:5001'
  : '/';

let socket = null;

export const connectSocket = () => {
  if (socket?.connected) return socket;
  socket = io(SOCKET_URL, {
    withCredentials: true,
    transports: ['websocket', 'polling']
  });
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;
