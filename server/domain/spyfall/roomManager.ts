import { SpyfallGameState, SpyfallPlayer } from './types';

export const spyfallRooms: Record<string, SpyfallGameState> = {};

function generateRoomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  do {
    id = '';
    for (let i = 0; i < 6; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (spyfallRooms[id]);
  return id;
}

export function createRoom(hostId: string): SpyfallGameState {
  const roomId = generateRoomId();
  const room: SpyfallGameState = {
    id: roomId,
    gameType: 'spyfall',
    hostId,
    phase: 'LOBBY',
    players: {},
    locationId: null,
    locationName: null,
    locationEmoji: null,
    spyId: null,
    firstAskerId: null,
    durationSeconds: 480, // 8 minutes default
    roundEndsAt: null,
    voteCallerId: null,
    accusedPlayerId: null,
    winner: null,
    logs: [`ห้อง Spyfall ${roomId} ถูกสร้างขึ้นแล้ว`],
    roundNumber: 0,
  };
  spyfallRooms[roomId] = room;
  return room;
}

export function getRoom(roomId: string): SpyfallGameState | undefined {
  return spyfallRooms[roomId.toUpperCase()];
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

  // Reconnect by name for non-bot players
  if (!isBot) {
    const existing = Object.entries(room.players).find(
      ([, p]) => p.name === name && !p.isBot
    );
    if (existing) {
      const [oldId, player] = existing;
      delete room.players[oldId];
      player.id = playerId;
      player.isConnected = true;
      room.players[playerId] = player;
      if (room.hostId === oldId) room.hostId = playerId;
      if (room.spyId === oldId) room.spyId = playerId;
      if (room.firstAskerId === oldId) room.firstAskerId = playerId;
      if (room.voteCallerId === oldId) room.voteCallerId = playerId;
      if (room.accusedPlayerId === oldId) room.accusedPlayerId = playerId;
      room.logs.push(`${name} เชื่อมต่อกลับเข้ามาใหม่`);
      return true;
    }
  }

  if (room.phase !== 'LOBBY') return false;
  if (Object.keys(room.players).length >= 12) return false;

  const newPlayer: SpyfallPlayer = {
    id: playerId,
    name,
    isHost: playerId === room.hostId,
    isBot,
    isConnected: true,
    role: null,
    isSpy: false,
    votedFor: null,
  };

  room.players[playerId] = newPlayer;
  room.logs.push(`${name} เข้าร่วมห้องแล้ว`);
  return true;
}

export function leaveRoom(roomId: string, playerId: string): void {
  const room = getRoom(roomId);
  if (!room) return;
  const player = room.players[playerId];
  if (!player) return;

  room.logs.push(`${player.name} ออกจากห้อง`);
  if (room.phase === 'LOBBY') {
    delete room.players[playerId];
    if (Object.keys(room.players).length === 0) {
      delete spyfallRooms[roomId.toUpperCase()];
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
  room.locationId = null;
  room.locationName = null;
  room.locationEmoji = null;
  room.spyId = null;
  room.firstAskerId = null;
  room.roundEndsAt = null;
  room.voteCallerId = null;
  room.accusedPlayerId = null;
  room.winner = null;
  for (const p of Object.values(room.players)) {
    p.role = null;
    p.isSpy = false;
    p.votedFor = null;
  }
  room.logs.push('รีเซ็ตห้องกลับสู่ล็อบบี้แล้ว');
}

/**
 * Hides the spy identity and location from the wrong players.
 * Host is a normal player and sees ONLY their own role/location.
 * Reveals everything ONLY when phase === 'GAME_OVER'.
 */
export function filterStateForPlayer(room: SpyfallGameState, playerId: string): SpyfallGameState {
  const state: SpyfallGameState = JSON.parse(JSON.stringify(room));

  if (state.phase === 'GAME_OVER') {
    return state;
  }

  const viewer = state.players[playerId];
  const isViewerSpy = viewer?.isSpy === true;

  // Hide who the spy is during active game
  state.spyId = isViewerSpy ? playerId : null;

  // Hide location from the spy!
  if (isViewerSpy) {
    state.locationId = null;
    state.locationName = null;
    state.locationEmoji = null;
  }

  // Hide other players' roles and spy flags
  for (const pid of Object.keys(state.players)) {
    if (pid !== playerId) {
      state.players[pid].role = null;
      state.players[pid].isSpy = false;
    }
  }

  return state;
}
