import { EKGameState, EKPlayer } from './types';
import { redis } from '../../infrastructure/redisClient';

// In-memory store for Exploding Kittens rooms
export const ekRooms: Record<string, EKGameState> = {};

export async function saveToRedis(roomId: string): Promise<void> {
  if (!redis) return;
  const room = ekRooms[roomId];
  if (room) {
    try {
      await redis.set(`ek_room:${roomId}`, JSON.stringify(room), 'EX', 86400); // 24h TTL
    } catch (err) {
      console.error(`Error saving Exploding Kittens room ${roomId} to Redis:`, err);
    }
  }
}

export async function loadFromRedis(roomId: string): Promise<boolean> {
  if (!redis) return false;
  try {
    const data = await redis.get(`ek_room:${roomId}`);
    if (data) {
      ekRooms[roomId] = JSON.parse(data);
      return true;
    }
  } catch (err) {
    console.error(`Error loading Exploding Kittens room ${roomId} from Redis:`, err);
  }
  return false;
}

function remapPlayerId(room: EKGameState, oldId: string, newId: string) {
  if (room.hostId === oldId) room.hostId = newId;
  if (room.defusingPlayerId === oldId) room.defusingPlayerId = newId;
  if (room.favorTargetId === oldId) room.favorTargetId = newId;
  if (room.favorRequesterId === oldId) room.favorRequesterId = newId;
  
  if (room.pendingAction && room.pendingAction.playerId === oldId) {
    room.pendingAction.playerId = newId;
  }
  if (room.pendingAction && room.pendingAction.targetId === oldId) {
    room.pendingAction.targetId = newId;
  }

  if (room.players[oldId]) {
    const player = room.players[oldId];
    player.id = newId;
    room.players[newId] = player;
    delete room.players[oldId];
  }

  room.playerOrder = room.playerOrder.map(id => id === oldId ? newId : id);
}


export function createRoom(hostId: string): EKGameState {
  const roomId = generateRoomId();
  const newRoom: EKGameState = {
    id: roomId,
    gameType: 'exploding_kittens',
    hostId,
    players: {},
    playerOrder: [],
    currentPlayerIndex: 0,
    deck: [],
    discardPile: [],
    phase: 'LOBBY',
    logs: ['ห้องถูกสร้างแล้ว'],
    turnsRemaining: 0,
    pendingAction: null,
    nopeCount: 0,
    nopeTimeoutAt: null,
    defusingPlayerId: null,
    drawnKitten: null,
    favorTargetId: null,
    favorRequesterId: null,
    winnerId: null,
  };
  ekRooms[roomId] = newRoom;
  return newRoom;
}

export function getRoom(roomId: string): EKGameState | undefined {
  return ekRooms[roomId];
}

export function joinRoom(roomId: string, playerId: string, playerName: string): boolean {
  const room = ekRooms[roomId];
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

  if (room.phase !== 'LOBBY') return false; // Cannot join if game started
  if (Object.keys(room.players).length >= 5) return false; // Max 5 players

  room.players[playerId] = {
    id: playerId,
    name: playerName,
    hand: [],
    isAlive: true,
    isConnected: true,
  };
  room.logs.push(`${playerName} เข้าร่วมห้อง`);
  return true;
}

export function leaveRoom(roomId: string, playerId: string) {
  const room = ekRooms[roomId];
  if (!room) return;
  
  if (room.players[playerId]) {
    room.logs.push(`${room.players[playerId].name} ออกจากห้อง`);
    delete room.players[playerId];
    
    // If empty or host left
    if (Object.keys(room.players).length === 0) {
      delete ekRooms[roomId];
    } else if (room.hostId === playerId) {
      // Reassign host
      room.hostId = Object.keys(room.players)[0];
      room.logs.push(`${room.players[room.hostId].name} กลายเป็นหัวหน้าห้อง`);
    }
  }
}

export function resetRoom(room: EKGameState) {
  room.phase = 'LOBBY';
  room.currentPlayerIndex = 0;
  room.playerOrder = [];
  room.deck = [];
  room.discardPile = [];
  room.turnsRemaining = 0;
  room.pendingAction = null;
  room.nopeCount = 0;
  room.nopeTimeoutAt = null;
  room.futurePeek = null;
  room.defusingPlayerId = null;
  room.drawnKitten = null;
  room.favorTargetId = null;
  room.favorRequesterId = null;
  room.winnerId = null;
  room.logs = ['ห้องถูกรีเซ็ตใหม่กลับสู่หน้าล็อบบี้'];

  for (const pid of Object.keys(room.players)) {
    room.players[pid].hand = [];
    room.players[pid].isAlive = true;
  }
}

// Generate a random 6-character room code
function generateRoomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  do {
    id = '';
    for (let i = 0; i < 6; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (ekRooms[id] !== undefined);
  return id;
}

// Security: filter out private state
export function filterStateForPlayer(room: EKGameState, playerId: string): any {
  // Clone state
  const state = JSON.parse(JSON.stringify(room));
  
  // Hide deck; only send top 3 cards AFTER See the Future passes the Nope window
  state.deckCount = state.deck.length;
  if (
    room.phase === 'PLAYING' &&
    room.futurePeek &&
    room.futurePeek.playerId === playerId
  ) {
    state.futureCards = room.futurePeek.cards;
    state.futureRevealId = room.futurePeek.revealId;
  }
  delete state.futurePeek;
  delete state.deck; // Client doesn't need to know the deck order!

  // Hide drawnKitten unless it's waiting for defuse
  if (state.phase !== 'WAITING_FOR_DEFUSE') {
    state.drawnKitten = null;
  }

  // Hide other players' hands
  for (const pid of Object.keys(state.players)) {
    if (pid !== playerId && state.hostId !== playerId) {
      // Opponent or not the host
      const p = state.players[pid];
      // Keep only count
      p.handCount = p.hand.length;
      p.hand = []; 
    }
  }

  // Allow host to see all or maybe not? Host is just a moderator if not playing, 
  // but if host is playing, they shouldn't see others hands.
  // Actually, host is usually playing in EK. So hide it from host too unless it's their own.
  if (state.players[playerId]) {
    for (const pid of Object.keys(state.players)) {
      if (pid !== playerId) {
        state.players[pid].handCount = state.players[pid].hand.length;
        state.players[pid].hand = [];
      }
    }
  }

  return state;
}
