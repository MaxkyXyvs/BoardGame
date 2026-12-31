import { CodenamesGameState, CodenamesPlayer } from './types';

export const codenamesRooms: Record<string, CodenamesGameState> = {};

function generateRoomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  do {
    id = '';
    for (let i = 0; i < 6; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (codenamesRooms[id]);
  return id;
}

export function createRoom(hostId: string): CodenamesGameState {
  const roomId = generateRoomId();
  const room: CodenamesGameState = {
    id: roomId,
    gameType: 'codenames',
    hostId,
    phase: 'LOBBY',
    players: {},
    board: [],
    currentTeam: 'red',
    startingTeam: 'red',
    currentClue: null,
    redRemaining: 9,
    blueRemaining: 8,
    winner: null,
    logs: [`ห้อง Codenames ${roomId} ถูกสร้างขึ้นแล้ว`],
    roundNumber: 0,
  };
  codenamesRooms[roomId] = room;
  return room;
}

export function getRoom(roomId: string): CodenamesGameState | undefined {
  return codenamesRooms[roomId.toUpperCase()];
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
      delete room.players[oldId];
      player.id = playerId;
      player.isConnected = true;
      room.players[playerId] = player;
      if (room.hostId === oldId) room.hostId = playerId;
      room.logs.push(`${name} เชื่อมต่อกลับเข้ามาใหม่`);
      return true;
    }
  }

  if (room.phase !== 'LOBBY') return false;
  if (Object.keys(room.players).length >= 16) return false;

  const existingPlayers = Object.values(room.players);
  const redCount = existingPlayers.filter((p) => p.team === 'red').length;
  const blueCount = existingPlayers.filter((p) => p.team === 'blue').length;
  const defaultTeam = redCount <= blueCount ? 'red' : 'blue';

  const newPlayer: CodenamesPlayer = {
    id: playerId,
    name,
    isHost: playerId === room.hostId,
    isBot,
    isConnected: true,
    team: defaultTeam,
    isSpymaster: false,
  };

  room.players[playerId] = newPlayer;
  room.logs.push(`${name} เข้าร่วมห้อง (ทีม${defaultTeam === 'red' ? 'แดง' : 'น้ำเงิน'})`);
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
      delete codenamesRooms[roomId.toUpperCase()];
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
  room.board = [];
  room.currentClue = null;
  room.winner = null;
  room.redRemaining = 9;
  room.blueRemaining = 8;
  room.logs.push('รีเซ็ตห้องกลับสู่ล็อบบี้แล้ว');
}

/**
 * Spymasters see all card colors.
 * Operatives see color ONLY for revealed cards.
 * Everyone sees all colors on GAME_OVER.
 */
export function filterStateForPlayer(
  room: CodenamesGameState,
  playerId: string
): CodenamesGameState {
  const state: CodenamesGameState = JSON.parse(JSON.stringify(room));

  if (state.phase === 'GAME_OVER') {
    return state;
  }

  const viewer = state.players[playerId];
  const canSeeAllColors = viewer?.isSpymaster === true;

  if (!canSeeAllColors) {
    state.board = state.board.map((card) => ({
      ...card,
      color: card.revealed ? card.color : null,
    }));
  }

  return state;
}
