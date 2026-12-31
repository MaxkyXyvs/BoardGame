import { ForbiddenGameState, ForbiddenPlayer } from './types';

export const forbiddenRooms: Record<string, ForbiddenGameState> = {};

function generateRoomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  do {
    id = '';
    for (let i = 0; i < 6; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (forbiddenRooms[id]);
  return id;
}

export function createRoom(hostId: string): ForbiddenGameState {
  const roomId = generateRoomId();
  const room: ForbiddenGameState = {
    id: roomId,
    gameType: 'forbidden',
    hostId,
    phase: 'LOBBY',
    players: {},
    startingLives: 3,
    usedWords: [],
    history: [],
    winnerId: null,
    winnerName: null,
    logs: [`ຫ້ອງຄຳຕ້ອງຫ້າມ ${roomId} ຖືກສ້າງຂຶ້ນແລ້ວ`],
    roundNumber: 0,
  };
  forbiddenRooms[roomId] = room;
  return room;
}

export function getRoom(roomId: string): ForbiddenGameState | undefined {
  return forbiddenRooms[roomId.toUpperCase()];
}

export function joinRoom(roomId: string, playerId: string, name: string): boolean {
  const room = getRoom(roomId);
  if (!room) return false;

  const isBot = playerId.startsWith('bot_');

  if (room.players[playerId]) {
    room.players[playerId].name = name;
    room.players[playerId].isConnected = true;
    return true;
  }

  if (!isBot) {
    const existing = Object.entries(room.players).find(
      ([, p]) => p.name === name && !p.isBot
    );
    if (existing) {
      const [oldId, player] = existing;
      // Only treat as a reconnect if the previous socket is disconnected;
      // otherwise reject duplicate active names so a guest cannot hijack hostId.
      if (player.isConnected) {
        return false;
      }
      delete room.players[oldId];
      player.id = playerId;
      player.isConnected = true;
      room.players[playerId] = player;
      if (room.hostId === oldId) room.hostId = playerId;
      room.logs.push(`${name} ເຊື່ອມຕໍ່ກັບເຂົ້າມາໃໝ່`);
      return true;
    }
  }

  if (room.phase !== 'LOBBY') return false;
  if (Object.keys(room.players).length >= 16) return false;

  const newPlayer: ForbiddenPlayer = {
    id: playerId,
    name,
    isHost: playerId === room.hostId,
    isBot,
    isConnected: true,
    word: null,
    lives: room.startingLives,
    hits: 0,
    isEliminated: false,
  };

  room.players[playerId] = newPlayer;
  room.logs.push(`${name} ເຂົ້າຮ່ວມຫ້ອງແລ້ວ`);
  return true;
}

export function leaveRoom(roomId: string, playerId: string): void {
  const room = getRoom(roomId);
  if (!room) return;
  const player = room.players[playerId];
  if (!player) return;

  room.logs.push(`${player.name} ອອກຈາກຫ້ອງ`);
  if (room.phase === 'LOBBY') {
    delete room.players[playerId];
    if (Object.keys(room.players).length === 0) {
      delete forbiddenRooms[roomId.toUpperCase()];
    } else if (room.hostId === playerId) {
      const nextHost = Object.keys(room.players)[0];
      room.hostId = nextHost;
      room.players[nextHost].isHost = true;
    }
  } else {
    player.isConnected = false;
  }
}

export function resetRoom(roomId: string): void {
  const room = getRoom(roomId);
  if (!room) return;
  room.phase = 'LOBBY';
  room.winnerId = null;
  room.winnerName = null;
  room.history = [];
  for (const p of Object.values(room.players)) {
    p.word = null;
    p.lives = room.startingLives;
    p.hits = 0;
    p.isEliminated = false;
  }
  room.logs.push('ຣີເຊັດຫ້ອງກັບໄປໜ້າລໍຖ້າແລ້ວ');
}

/**
 * Crucial rule of Word-on-Head Forbidden Word:
 * EVERYONE sees every OTHER player's forbidden word,
 * EXCEPT their OWN word (hidden as null during PLAYING)!
 */
export function filterStateForPlayer(
  room: ForbiddenGameState,
  playerId: string
): ForbiddenGameState {
  const state: ForbiddenGameState = JSON.parse(JSON.stringify(room));

  if (state.phase === 'PLAYING' && state.players[playerId]) {
    state.players[playerId].word = null;
  }

  return state;
}
