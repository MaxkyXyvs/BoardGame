'use client';

import type { DataConnection, Peer as PeerType } from 'peerjs';
import { registerSocketHandlers } from '../../server/presentation/socket/socketHandlers';

type Listener = (...args: any[]) => void;

const PEER_PREFIX = 'bg-p2p-room-';
const TRANSIENT_PEER_ERRORS = new Set([
  'network',
  'server-error',
  'socket-error',
  'socket-closed',
  'timeout',
]);

function isTransientPeerError(err: any): boolean {
  const code = String(err?.type || '').toLowerCase();
  if (TRANSIENT_PEER_ERRORS.has(code)) return true;
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('timeout');
}

function formatPeerErrorMessage(err: any, role: 'host' | 'guest'): string {
  const code = String(err?.type || '').toLowerCase();
  const rawMessage = String(err?.message || '');

  if (code === 'peer-unavailable') {
    return 'ไม่พบห้องนี้ หรือเจ้าของห้องปิดหน้าเว็บไปแล้ว';
  }
  if (code === 'unavailable-id') {
    return 'รหัสห้องนี้ถูกใช้งานอยู่ชั่วคราว กรุณากดสร้างห้องใหม่อีกครั้ง';
  }
  if (code === 'browser-incompatible' || code === 'webrtc') {
    return 'เบราว์เซอร์นี้ไม่รองรับการเชื่อมต่อ P2P (WebRTC) กรุณาลองใช้ Chrome/Safari/Edge รุ่นล่าสุด';
  }
  if (code === 'ssl-unavailable') {
    return 'ระบบ P2P ต้องใช้งานผ่านการเชื่อมต่อแบบปลอดภัย (HTTPS)';
  }
  if (rawMessage.toLowerCase().includes('timeout')) {
    return role === 'host'
      ? 'เชื่อมต่อเซิร์ฟเวอร์กลาง P2P ใช้เวลานานเกินไป (timeout) กรุณาลองใหม่อีกครั้ง'
      : 'ไม่พบห้องนี้ หรือการเชื่อมต่อไปยังเจ้าของห้องหมดเวลา (timeout)';
  }
  if (code === 'network' || code === 'server-error' || code === 'socket-error' || code === 'socket-closed') {
    return role === 'host'
      ? `ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์กลาง P2P ได้ชั่วคราว (${code}) กรุณาลองใหม่อีกครั้ง`
      : `การเชื่อมต่อห้องขัดข้องชั่วคราว (${code}) กรุณาลองใหม่อีกครั้ง`;
  }
  if (rawMessage && /[ก-๙]/.test(rawMessage)) {
    return rawMessage;
  }
  if (role === 'host') {
    return code
      ? `ไม่สามารถเปิดการเชื่อมต่อ P2P ได้ (${code}) กรุณาลองใหม่อีกครั้ง`
      : 'ไม่สามารถเปิดการเชื่อมต่อ P2P ได้ กรุณาลองใหม่อีกครั้ง';
  }
  return code
    ? `ไม่สามารถเชื่อมต่อเจ้าของห้องได้ (${code}) กรุณาลองใหม่อีกครั้ง`
    : 'ไม่พบห้องนี้ หรือเชื่อมต่อเจ้าของห้องไม่สำเร็จ';
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `local_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `local_${Math.random().toString(36).slice(2, 14)}`;
}

function cloneArgs(args: any[]): any[] {
  try {
    return JSON.parse(JSON.stringify(args));
  } catch {
    return args;
  }
}

class EventEmitter {
  private listeners = new Map<string, Set<Listener>>();

  on(event: string, fn: Listener): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(fn);
    return this;
  }

  off(event: string, fn?: Listener): this {
    if (!fn) {
      this.listeners.delete(event);
      return this;
    }
    this.listeners.get(event)?.delete(fn);
    return this;
  }

  dispatch(event: string, ...args: any[]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of Array.from(set)) {
      try {
        fn(...args);
      } catch (err) {
        console.error(`[P2P Socket] Listener error for "${event}":`, err);
      }
    }
  }
}

/**
 * Server-side socket shim passed into the existing Socket.IO handlers
 * when this browser tab is acting as the P2P room host.
 */
class VirtualServerSocket extends EventEmitter {
  public id: string;
  private outbound: (event: string, args: any[]) => void;

  constructor(id: string, outbound: (event: string, args: any[]) => void) {
    super();
    this.id = id;
    this.outbound = outbound;
  }

  join(_room: string): void {
    // No-op: socketHandlers broadcasts directly via io.to(socketId).emit(...)
  }

  leave(_room: string): void {
    // No-op
  }

  emit(event: string, ...args: any[]): boolean {
    this.outbound(event, args);
    return true;
  }
}

/**
 * Minimal Socket.IO Server shim matching everything used by socketHandlers.ts.
 */
class VirtualServer {
  private sockets = new Map<string, VirtualServerSocket>();

  addSocket(sock: VirtualServerSocket): void {
    this.sockets.set(sock.id, sock);
  }

  removeSocket(id: string): void {
    this.sockets.delete(id);
  }

  getSocket(id: string): VirtualServerSocket | undefined {
    return this.sockets.get(id);
  }

  to(targetId: string) {
    const target = this.sockets.get(targetId);
    return {
      emit: (event: string, ...args: any[]) => {
        target?.emit(event, ...args);
      },
    };
  }
}

/**
 * Browser-side Socket-compatible adapter powered by PeerJS (WebRTC).
 * - Host tab runs registerSocketHandlers() locally in memory.
 * - Guest tabs connect directly to the host peer via `bg-p2p-room-<ROOM_ID>`.
 */
export class PeerSocket {
  public id: string = makeLocalId();
  public connected: boolean = true;

  private clientEmitter = new EventEmitter();
  private localIo = new VirtualServer();
  private hostServerSocket: VirtualServerSocket | null = null;
  private hostedRoomId: string | null = null;

  private peerModulePromise: Promise<typeof import('peerjs')> | null = null;
  private hostPeer: PeerType | null = null;
  private guestPeer: PeerType | null = null;
  private guestConn: DataConnection | null = null;
  private guestRoomId: string | null = null;
  private guestConnecting: Promise<boolean> | null = null;
  private guestConnsById = new Map<string, DataConnection>();
  private createAttemptSeq = 0;

  private loadPeerJS(): Promise<typeof import('peerjs')> {
    if (!this.peerModulePromise) {
      this.peerModulePromise = import('peerjs').catch((err) => {
        // Clear cached rejection so a subsequent retry can re-attempt loading
        this.peerModulePromise = null;
        throw err;
      });
    }
    return this.peerModulePromise;
  }

  on(event: string, fn: Listener): this {
    this.clientEmitter.on(event, fn);
    return this;
  }

  off(event: string, fn?: Listener): this {
    this.clientEmitter.off(event, fn);
    return this;
  }

  emit(event: string, ...args: any[]): this {
    if (event === 'create_room') {
      void this.handleCreateRoom(args[0]);
      return this;
    }

    if (event === 'join_room') {
      void this.handleJoinRoom(args[0]);
      return this;
    }

    // If this tab is hosting a room, execute locally in the in-memory game engine
    if (this.hostServerSocket && this.hostedRoomId) {
      this.hostServerSocket.dispatch(event, ...args);
      return this;
    }

    // Otherwise, forward over WebRTC to the host peer
    if (this.guestConn && this.guestConn.open) {
      this.guestConn.send({ type: 'emit', event, args });
    } else if (this.guestConnecting) {
      this.guestConnecting.then((ok) => {
        if (ok && this.guestConn && this.guestConn.open) {
          this.guestConn.send({ type: 'emit', event, args });
        }
      });
    } else {
      console.warn(`[P2P Socket] Dropped "${event}" — not connected to any host.`);
    }

    return this;
  }

  private ensureHostServerSocket(): VirtualServerSocket {
    if (this.hostServerSocket) return this.hostServerSocket;

    const sock = new VirtualServerSocket(this.id, (ev, outArgs) => {
      // Deep-clone so React always sees a fresh object reference and re-renders
      // (matches real Socket.IO JSON serialization behavior)
      const cloned = cloneArgs(outArgs);
      queueMicrotask(() => {
        this.clientEmitter.dispatch(ev, ...cloned);
      });
    });

    this.hostServerSocket = sock;
    this.localIo.addSocket(sock);
    registerSocketHandlers(this.localIo as any, sock as any);
    return sock;
  }

  private async handleCreateRoom(payload: any): Promise<void> {
    const attemptId = ++this.createAttemptSeq;

    // Clean up any previous guest connection
    this.closeGuestConnection();
    // Clean up any previous host peer
    this.closeHostPeer();

    const sock = this.ensureHostServerSocket();

    // Intercept room_created once so we can register the PeerJS host ID first
    let createdPayload: any = null;
    const origEmit = sock.emit.bind(sock);
    sock.emit = (ev: string, ...evArgs: any[]) => {
      if (ev === 'room_created') {
        createdPayload = evArgs[0];
        return true;
      }
      return origEmit(ev, ...evArgs);
    };

    try {
      sock.dispatch('create_room', payload);
    } finally {
      sock.emit = origEmit;
    }

    if (!createdPayload) {
      if (attemptId === this.createAttemptSeq) {
        this.clientEmitter.dispatch('join_error', 'ไม่สามารถสร้างห้องได้ กรุณาลองใหม่');
      }
      return;
    }

    const roomId = typeof createdPayload === 'string' ? createdPayload : createdPayload.roomId;
    const formattedId = String(roomId).toUpperCase();
    this.hostedRoomId = formattedId;

    try {
      await this.startHostPeerWithRetry(formattedId, attemptId);
      if (attemptId !== this.createAttemptSeq) {
        return;
      }
      this.connected = true;
      this.clientEmitter.dispatch('connect');
      this.clientEmitter.dispatch('room_created', createdPayload);
    } catch (err: any) {
      if (attemptId !== this.createAttemptSeq) {
        return;
      }
      console.error('[P2P Host] Failed to open PeerJS host:', err);
      this.hostedRoomId = null;
      this.clientEmitter.dispatch('join_error', formatPeerErrorMessage(err, 'host'));
    }
  }

  private async startHostPeerWithRetry(roomId: string, attemptId: number): Promise<void> {
    const maxAttempts = 2;
    let lastError: any = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (attemptId !== this.createAttemptSeq) {
        throw new Error('Cancelled');
      }
      try {
        await this.startHostPeer(roomId);
        return;
      } catch (err: any) {
        lastError = err;
        const canRetry = attempt < maxAttempts && isTransientPeerError(err);
        if (!canRetry) {
          throw err;
        }
        console.warn(`[P2P Host] Transient error on attempt ${attempt}, retrying...`, err);
        await wait(600);
      }
    }

    throw lastError;
  }

  private async startHostPeer(roomId: string): Promise<void> {
    const { Peer } = await this.loadPeerJS();
    const peerId = `${PEER_PREFIX}${roomId.toUpperCase()}`;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const peer = new Peer(peerId, {
        debug: 1,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        },
      });

      const destroyQuietly = () => {
        try {
          if (!peer.destroyed) peer.destroy();
        } catch {}
      };

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        destroyQuietly();
        reject(new Error('PeerJS host open timeout'));
      }, 15000);

      peer.on('open', () => {
        if (settled) {
          destroyQuietly();
          return;
        }
        settled = true;
        clearTimeout(timer);
        this.hostPeer = peer;
        resolve();
      });

      peer.on('disconnected', () => {
        // Attempt automatic signaling reconnect if this peer is still active
        if (this.hostPeer === peer && !peer.destroyed) {
          try {
            peer.reconnect();
          } catch (err) {
            console.warn('[P2P Host] Failed to reconnect signaling server:', err);
          }
        }
      });

      peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          destroyQuietly();
          reject(err);
          return;
        }
        console.warn('[P2P Host] Runtime PeerJS error:', err);
      });

      peer.on('connection', (conn) => {
        this.attachGuestConnection(conn);
      });
    });
  }

  private attachGuestConnection(conn: DataConnection): void {
    const guestId = conn.peer;
    this.guestConnsById.set(guestId, conn);

    const guestServerSocket = new VirtualServerSocket(guestId, (ev, outArgs) => {
      if (conn.open) {
        conn.send({ type: 'emit', event: ev, args: outArgs });
      }
    });

    this.localIo.addSocket(guestServerSocket);
    registerSocketHandlers(this.localIo as any, guestServerSocket as any);

    conn.on('data', (raw: any) => {
      if (raw && raw.type === 'emit' && typeof raw.event === 'string') {
        const eventArgs = Array.isArray(raw.args) ? raw.args : [];
        guestServerSocket.dispatch(raw.event, ...eventArgs);
      }
    });

    const cleanup = () => {
      if (!this.guestConnsById.has(guestId)) return;
      this.guestConnsById.delete(guestId);
      guestServerSocket.dispatch('disconnect');
      this.localIo.removeSocket(guestId);
    };

    conn.on('close', cleanup);
    conn.on('error', (err) => {
      console.warn(`[P2P Host] Guest ${guestId} error:`, err);
      cleanup();
    });
  }

  private async handleJoinRoom(payload: any): Promise<void> {
    const rawRoomId = payload?.roomId;
    if (!rawRoomId) {
      this.clientEmitter.dispatch('join_error', 'กรุณากรอกรหัสห้อง');
      return;
    }

    const formattedId = String(rawRoomId).toUpperCase();

    // If this tab IS the host of this room, route join_room locally
    if (this.hostedRoomId === formattedId && this.hostServerSocket) {
      this.hostServerSocket.dispatch('join_room', payload);
      return;
    }

    // Already connected to this exact room host? Just send join_room again
    if (this.guestRoomId === formattedId && this.guestConn && this.guestConn.open) {
      this.guestConn.send({ type: 'emit', event: 'join_room', args: [payload] });
      return;
    }

    const ok = await this.connectToHost(formattedId);
    if (ok && this.guestConn && this.guestConn.open) {
      this.guestConn.send({ type: 'emit', event: 'join_room', args: [payload] });
    }
  }

  private async connectToHost(roomId: string): Promise<boolean> {
    this.closeGuestConnection();
    this.guestRoomId = roomId;

    const promise = (async () => {
      try {
        const { Peer } = await this.loadPeerJS();
        const hostPeerId = `${PEER_PREFIX}${roomId}`;

        const peer = new Peer({
          debug: 1,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' },
            ],
          },
        });
        this.guestPeer = peer;

        await new Promise<void>((resolve, reject) => {
          let settled = false;
          const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            reject(new Error('Peer open timeout'));
          }, 15000);

          const onOpen = (assignedId: string) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            peer.off('error', onError);
            this.id = assignedId;
            resolve();
          };

          const onError = (err: any) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            peer.off('open', onOpen);
            reject(err);
          };

          peer.on('open', onOpen);
          peer.on('error', onError);
        });

        const conn = peer.connect(hostPeerId, { reliable: true });
        this.guestConn = conn;

        await new Promise<void>((resolve, reject) => {
          let settled = false;
          const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            peer.off('error', onPeerError);
            reject(new Error('ไม่พบห้องนี้ หรือเจ้าของห้องปิดหน้าเว็บไปแล้ว'));
          }, 12000);

          const onConnOpen = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            peer.off('error', onPeerError);
            resolve();
          };

          const onConnError = (err: any) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            peer.off('error', onPeerError);
            reject(err);
          };

          const onPeerError = (err: any) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            peer.off('error', onPeerError);
            reject(err);
          };

          conn.on('open', onConnOpen);
          conn.on('error', onConnError);
          peer.on('error', onPeerError);
        });

        conn.on('data', (raw: any) => {
          if (raw && raw.type === 'emit' && typeof raw.event === 'string') {
            const eventArgs = Array.isArray(raw.args) ? raw.args : [];
            this.clientEmitter.dispatch(raw.event, ...eventArgs);
          }
        });

        conn.on('close', () => {
          this.connected = false;
          this.clientEmitter.dispatch('disconnect');
        });

        this.connected = true;
        this.clientEmitter.dispatch('connect');
        return true;
      } catch (err: any) {
        console.error('[P2P Guest] Failed to connect:', err);
        this.closeGuestConnection();
        this.clientEmitter.dispatch('join_error', formatPeerErrorMessage(err, 'guest'));
        return false;
      } finally {
        this.guestConnecting = null;
      }
    })();

    this.guestConnecting = promise;
    return promise;
  }

  private closeGuestConnection(): void {
    try {
      this.guestConn?.close();
    } catch {}
    try {
      this.guestPeer?.destroy();
    } catch {}
    this.guestConn = null;
    this.guestPeer = null;
    this.guestRoomId = null;
  }

  private closeHostPeer(): void {
    for (const [, conn] of this.guestConnsById) {
      try {
        conn.close();
      } catch {}
    }
    this.guestConnsById.clear();
    try {
      this.hostPeer?.destroy();
    } catch {}
    this.hostPeer = null;
    this.hostedRoomId = null;
  }
}
