import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const serverUrl = process.env.NEXT_PUBLIC_SOCKET_URL || undefined;
    socket = io(serverUrl, {
      autoConnect: true,
      // WebSocket first — skip polling handshake, saves ~200-400ms RTT
      transports: ['websocket'],
      upgrade: false,
      // Bypass ngrok's interstitial "Visit Site" page
      extraHeaders: {
        'ngrok-skip-browser-warning': 'true',
      },
      // Faster reconnection for mobile
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 500,
      reconnectionDelayMax: 3000,
      timeout: 10000,
    });
  }
  return socket;
};
