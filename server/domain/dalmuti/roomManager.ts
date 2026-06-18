import { DalmutiGameState, DalmutiPlayer, Card } from './types';
import { redis } from '../../infrastructure/redisClient';

export const dalmutiRooms: Record<string, DalmutiGameState> = {};

export async function saveToRedis(roomId: string): Promise<void> {
  if (!redis) return;
  const room = dalmutiRooms[roomId];
  if (room) {
    try {
      await redis.set(`dalmuti_room:${roomId}`, JSON.stringify(room), 'EX', 86400); // 24h TTL
    } catch (err) {
      console.error(`Error saving Dalmuti room ${roomId} to Redis:`, err);
    }
  }
}

export async function loadFromRedis(roomId: string): Promise<boolean> {
  if (!redis) return false;
  try {
    const data = await redis.get(`dalmuti_room:${roomId}`);
    if (data) {
      dalmutiRooms[roomId] = JSON.parse(data);
      return true;
    }
  } catch (err) {
    console.error(`Error loading Dalmuti room ${roomId} from Redis:`, err);
  }
  return false;
}

function remapPlayerId(room: DalmutiGameState, oldId: string, newId: string) {
  if (room.hostId === oldId) room.hostId = newId;

  if (room.players[oldId]) {
    const player = room.players[oldId];
    player.id = newId;
    room.players[newId] = player;
    delete room.players[oldId];
  }

  room.playerOrder = room.playerOrder.map(id => id === oldId ? newId : id);
  room.passedPlayers = room.passedPlayers.map(id => id === oldId ? newId : id);
  if (room.finishOrder) {
    room.finishOrder = room.finishOrder.map(id => id === oldId ? newId : id);
  }
}


export function createRoom(hostId: string): DalmutiGameState {
  const roomId = generateRoomId();
  const newRoom: DalmutiGameState = {
    id: roomId,
    gameType: 'dalmuti',
    hostId,
    players: {},
    playerOrder: [],
    currentPlayerIndex: 0,
    phase: 'LOBBY',
    roundNum: 0,
    pile: [],
    lastValidPlay: null,
    passedPlayers: [],
    logs: ['ห้องถูกสร้างแล้ว'],
    taxation: {
      greaterPeonToDalmuti: [],
      lesserPeonToDalmuti: [],
      greaterDalmutiToPeon: [],
      lesserDalmutiToPeon: [],
      isRevolution: false,
    },
    finishOrder: [],
  };
  dalmutiRooms[roomId] = newRoom;
  return newRoom;
}

export function getRoom(roomId: string): DalmutiGameState | undefined {
  return dalmutiRooms[roomId];
}

export function joinRoom(roomId: string, playerId: string, playerName: string): boolean {
  const room = dalmutiRooms[roomId];
  if (!room) return false;

  // Check if player with same name already exists (reconnection)
  const existingPlayer = Object.values(room.players).find(p => p.name === playerName);
  if (existingPlayer) {
    const oldId = existingPlayer.id;
    if (oldId !== playerId) {
      remapPlayerId(room, oldId, playerId);
    }
    existingPlayer.isConnected = true;
    return true;
  }

  if (room.phase !== 'LOBBY' && !room.players[playerId]) return false; // Cannot join new if game started
  if (Object.keys(room.players).length >= 8 && !room.players[playerId]) return false; // Max 8 players

  if (!room.players[playerId]) {
    room.players[playerId] = {
      id: playerId,
      name: playerName,
      hand: [],
      position: null,
      hasFinishedRound: false,
      isConnected: true,
      score: 0,
    };
    room.logs.push(`${playerName} เข้าร่วมห้อง`);
  } else {
    // Reconnecting
    room.players[playerId].isConnected = true;
    room.players[playerId].name = playerName; // Update name just in case
  }
  return true;
}

export function leaveRoom(roomId: string, playerId: string) {
  const room = dalmutiRooms[roomId];
  if (!room) return;
  
  if (room.players[playerId]) {
    room.logs.push(`${room.players[playerId].name} ออกจากห้อง`);
    
    if (room.phase === 'LOBBY') {
      delete room.players[playerId];
    } else {
      // If game started, just mark as disconnected
      room.players[playerId].isConnected = false;
    }
    
    // If empty or host left in lobby
    if (Object.keys(room.players).filter(pid => room.players[pid].isConnected).length === 0) {
      delete dalmutiRooms[roomId];
    } else if (room.hostId === playerId && room.phase === 'LOBBY') {
      // Reassign host
      const newHost = Object.keys(room.players).find(pid => room.players[pid].isConnected);
      if (newHost) {
        room.hostId = newHost;
        room.logs.push(`${room.players[room.hostId].name} กลายเป็นหัวหน้าห้อง`);
      }
    }
  }
}

function generateRoomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  do {
    id = '';
    for (let i = 0; i < 6; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (dalmutiRooms[id] !== undefined);
  return id;
}

export function resetRoom(room: DalmutiGameState) {
  room.phase = 'LOBBY';
  room.roundNum = 0;
  room.currentPlayerIndex = 0;
  room.playerOrder = [];
  room.pile = [];
  room.lastValidPlay = null;
  room.passedPlayers = [];
  room.finishOrder = [];
  room.logs = ['ห้องถูกรีเซ็ตใหม่กลับสู่หน้าล็อบบี้'];
  room.taxation = {
    greaterPeonToDalmuti: [],
    lesserPeonToDalmuti: [],
    greaterDalmutiToPeon: [],
    lesserDalmutiToPeon: [],
    isRevolution: false,
  };
  
  for (const pid of Object.keys(room.players)) {
    room.players[pid].hand = [];
    room.players[pid].position = null;
    room.players[pid].hasFinishedRound = false;
    room.players[pid].score = 0;
  }
}

export function filterStateForPlayer(room: DalmutiGameState, playerId: string): any {
  // Deep clone
  const state = JSON.parse(JSON.stringify(room));

  // Hide other players' hands
  for (const pid of Object.keys(state.players)) {
    if (pid !== playerId) {
      state.players[pid].handCount = state.players[pid].hand.length;
      state.players[pid].hand = [];
    }
  }

  return state;
}
