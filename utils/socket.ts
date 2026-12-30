import { io, Socket } from 'socket.io-client';
import { PeerSocket } from './p2p/peerSocket';

let socket: Socket | PeerSocket | null = null;

/**
 * Returns a Socket.IO-compatible client.
 * - On GitHub Pages / static hosting (default when NEXT_PUBLIC_SOCKET_URL is unset
 *   and NEXT_PUBLIC_USE_SOCKET_IO !== 'true'), uses PeerJS (WebRTC) directly in the browser.
 * - When NEXT_PUBLIC_SOCKET_URL is set (or NEXT_PUBLIC_USE_SOCKET_IO === 'true'),
 *   connects to the custom Node.js + Socket.IO server.
 */
export const getSocket = (): Socket => {
  if (!socket) {
    const serverUrl = process.env.NEXT_PUBLIC_SOCKET_URL;
    const useSocketIo = Boolean(serverUrl) || process.env.NEXT_PUBLIC_USE_SOCKET_IO === 'true';

    if (useSocketIo) {
      socket = io(serverUrl || undefined, {
        autoConnect: true,
        transports: ['websocket'],
        upgrade: false,
        extraHeaders: {
          'ngrok-skip-browser-warning': 'true',
        },
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 500,
        reconnectionDelayMax: 3000,
        timeout: 10000,
      });
    } else {
      socket = new PeerSocket();
    }
  }
  return socket as Socket;
};
