import { GameRoom, Player } from './types';
import { redis } from '../../infrastructure/redisClient';

export const rooms: Record<string, GameRoom> = {};

export async function saveToRedis(roomId: string): Promise<void> {
  if (!redis) return;
  const room = rooms[roomId];
  if (room) {
    try {
      await redis.set(`tienlen_room:${roomId}`, JSON.stringify(room), 'EX', 86400); // 24h TTL
    } catch (err) {
      console.error(`Error saving Tien Len room ${roomId} to Redis:`, err);
    }
  }
}

export async function loadFromRedis(roomId: string): Promise<boolean> {
  if (!redis) return false;
  try {
    const data = await redis.get(`tienlen_room:${roomId}`);
    if (data) {
      rooms[roomId] = JSON.parse(data);
      return true;
    }
  } catch (err) {
    console.error(`Error loading Tien Len room ${roomId} from Redis:`, err);
  }
  return false;
}

function remapPlayerId(room: GameRoom, oldId: string, newId: string) {
  if (room.hostId === oldId) room.hostId = newId;
  if (room.previousWinnerId === oldId) room.previousWinnerId = newId;
  if (room.collusionTriggeredBy === oldId) room.collusionTriggeredBy = newId;
  if (room.instantWinWinnerId === oldId) room.instantWinWinnerId = newId;

  if (room.players[oldId]) {
    const player = room.players[oldId];
    player.id = newId;
    room.players[newId] = player;
    delete room.players[oldId];
  }

  room.playerOrder = room.playerOrder.map(id => id === oldId ? newId : id);
  room.passedPlayers = room.passedPlayers.map(id => id === oldId ? newId : id);
  
  if (room.pile && (room.pile as any).playerId === oldId) {
    (room.pile as any).playerId = newId;
  }
}


export function createRoom(hostId: string): GameRoom {
  const roomId = generateRoomId();
  const newRoom: GameRoom = {
    id: roomId,
    gameType: 'tienlen',
    hostId,
    players: {},
    playerOrder: [],
    currentPlayerIndex: 0,
    phase: 'LOBBY',
    pile: null,
    passedPlayers: [],
    logs: ['ห้องถูกสร้างแล้ว'],
    roundHistory: [],
    previousWinnerId: null,
    collusionTriggeredBy: null,
    isFirstGame: true,
    instantWinWinnerId: null,
    instantWinReason: null,
  };
  rooms[roomId] = newRoom;
  return newRoom;
}

export function getRoom(roomId: string): GameRoom | undefined {
  return rooms[roomId];
}

export function joinRoom(roomId: string, playerId: string, playerName: string): boolean {
  const room = rooms[roomId];
  if (!room) return false;

  // Check if player with same name already exists (reconnection)
  const existingPlayer = Object.values(room.players).find(p => p.name === playerName);
  if (existingPlayer) {
    const oldId = existingPlayer.id;
    if (oldId !== playerId) {
      remapPlayerId(room, oldId, playerId);
    }
    existingPlayer.isConnected = true;
    room.logs.push(`${playerName} เชื่อมต่อใหม่สำเร็จ`);
    return true;
  }

  // Cannot join if game is playing and they are not already in it (reconnection check)
  if (room.phase !== 'LOBBY' && !room.players[playerId]) return false;
  if (Object.keys(room.players).length >= 4 && !room.players[playerId]) return false; // Max 4 players

  if (!room.players[playerId]) {
    room.players[playerId] = {
      id: playerId,
      name: playerName,
      hand: [],
      passed: false,
      chipBalance: 100, // starting balance
      isConnected: true,
    };
    room.playerOrder.push(playerId);
    room.logs.push(`${playerName} เข้าร่วมห้อง`);
  } else {
    // Reconnection
    room.players[playerId].isConnected = true;
    room.players[playerId].name = playerName;
    room.logs.push(`${playerName} เชื่อมต่อใหม่สำเร็จ`);
  }
  return true;
}

export function leaveRoom(roomId: string, playerId: string) {
  const room = rooms[roomId];
  if (!room) return;

  if (room.players[playerId]) {
    const playerName = room.players[playerId].name;
    room.logs.push(`${playerName} ออกจากห้อง`);

    if (room.phase === 'LOBBY') {
      delete room.players[playerId];
      room.playerOrder = room.playerOrder.filter(pid => pid !== playerId);
    } else {
      // Game has started: mark as disconnected
      room.players[playerId].isConnected = false;
    }

    // Clean up empty room
    const activeConnected = Object.values(room.players).filter(p => p.isConnected).length;
    if (activeConnected === 0) {
      delete rooms[roomId];
    } else if (room.hostId === playerId && room.phase === 'LOBBY') {
      // Reassign host
      const firstActive = Object.keys(room.players).find(pid => room.players[pid].isConnected);
      if (firstActive) {
        room.hostId = firstActive;
        room.logs.push(`${room.players[firstActive].name} ได้เป็นหัวหน้าห้องแทน`);
      }
    }
  }
}

export function resetRoom(room: GameRoom) {
  room.phase = 'LOBBY';
  room.pile = null;
  room.passedPlayers = [];
  room.currentPlayerIndex = 0;
  room.logs = ['ห้องถูกรีเซ็ตใหม่กลับสู่หน้าล็อบบี้'];
  room.roundHistory = [];
  room.collusionTriggeredBy = null;
  room.isFirstGame = true;
  room.instantWinWinnerId = null;
  room.instantWinReason = null;

  for (const pid of Object.keys(room.players)) {
    room.players[pid].hand = [];
    room.players[pid].passed = false;
  }
}

export function filterStateForPlayer(room: GameRoom, playerId: string): any {
  // Deep clone state
  const state = JSON.parse(JSON.stringify(room));

  // Hide hands of other players
  for (const pid of Object.keys(state.players)) {
    if (pid !== playerId) {
      state.players[pid].handCount = state.players[pid].hand.length;
      state.players[pid].hand = [];
    }
  }

  return state;
}

function generateRoomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  do {
    id = '';
    for (let i = 0; i < 6; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (rooms[id] !== undefined);
  return id;
}
