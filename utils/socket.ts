import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const serverUrl = process.env.NEXT_PUBLIC_SOCKET_URL || undefined;
    socket = io(serverUrl, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      // Bypass ngrok's interstitial "Visit Site" page for polling transport
      extraHeaders: {
        'ngrok-skip-browser-warning': 'true',
      },
      // Better reconnection settings for mobile players
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });
  }
  return socket;
};
