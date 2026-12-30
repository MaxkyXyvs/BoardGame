import { SpyfallGameState } from './types';
import { getLocationById, getRandomLocation } from './locations';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function setDuration(room: SpyfallGameState, seconds: number): boolean {
  if (room.phase !== 'LOBBY') return false;
  if (![180, 300, 480, 600].includes(seconds)) return false;
  room.durationSeconds = seconds;
  return true;
}

export function startGame(room: SpyfallGameState): { ok: boolean; error?: string } {
  const playerIds = Object.keys(room.players);
  if (playerIds.length < 3) {
    return { ok: false, error: 'ต้องมีผู้เล่นอย่างน้อย 3 คนเพื่อเริ่มเกม Spyfall' };
  }
  if (playerIds.length > 12) {
    return { ok: false, error: 'รองรับผู้เล่นสูงสุด 12 คน' };
  }

  const location = getRandomLocation();
  const spyIdx = Math.floor(Math.random() * playerIds.length);
  const spyId = playerIds[spyIdx];
  const shuffledRoles = shuffle(location.roles);
  const firstAskerId = playerIds[Math.floor(Math.random() * playerIds.length)];

  let roleCursor = 0;
  for (const pid of playerIds) {
    const p = room.players[pid];
    p.votedFor = null;
    if (pid === spyId) {
      p.isSpy = true;
      p.role = 'สายลับ';
    } else {
      p.isSpy = false;
      p.role = shuffledRoles[roleCursor % shuffledRoles.length];
      roleCursor++;
    }
  }

  room.phase = 'PLAYING';
  room.locationId = location.id;
  room.locationName = location.name;
  room.locationEmoji = location.emoji;
  room.spyId = spyId;
  room.firstAskerId = firstAskerId;
  room.roundEndsAt = Date.now() + room.durationSeconds * 1000;
  room.voteCallerId = null;
  room.accusedPlayerId = null;
  room.winner = null;
  room.roundNumber += 1;
  room.logs.push(`=== รอบที่ ${room.roundNumber} เริ่มต้นแล้ว! ===`);
  room.logs.push(`ผู้เริ่มถามคำถามคนแรก: ${room.players[firstAskerId]?.name || '-'}`);
  return { ok: true };
}

export function startVoting(room: SpyfallGameState, callerId: string): boolean {
  if (room.phase !== 'PLAYING') return false;
  if (!room.players[callerId]) return false;

  room.phase = 'VOTING';
  room.voteCallerId = callerId;
  for (const p of Object.values(room.players)) {
    p.votedFor = null;
  }

  // Bots vote randomly for someone else
  const allIds = Object.keys(room.players);
  for (const p of Object.values(room.players)) {
    if (p.isBot) {
      const candidates = allIds.filter((id) => id !== p.id);
      if (candidates.length > 0) {
        p.votedFor = candidates[Math.floor(Math.random() * candidates.length)];
      }
    }
  }

  room.logs.push(`${room.players[callerId].name} ขอเปิดโหวตจับสายลับ!`);
  return true;
}

export function cancelVoting(room: SpyfallGameState): boolean {
  if (room.phase !== 'VOTING') return false;
  room.phase = 'PLAYING';
  room.voteCallerId = null;
  for (const p of Object.values(room.players)) {
    p.votedFor = null;
  }
  room.logs.push('ยกเลิกการโหวต กลับไปซักถามกันต่อ');
  return true;
}

export function castVote(room: SpyfallGameState, voterId: string, targetId: string): boolean {
  if (room.phase !== 'VOTING') return false;
  const voter = room.players[voterId];
  if (!voter || !room.players[targetId] || voterId === targetId) return false;

  voter.votedFor = targetId;
  room.logs.push(`${voter.name} โหวตแล้ว`);

  // Check if all connected players have voted
  const voters = Object.values(room.players).filter((p) => p.isConnected || p.isBot);
  const allVoted = voters.every((p) => p.votedFor !== null);
  if (allVoted) {
    resolveVotes(room);
  }
  return true;
}

export function resolveVotes(room: SpyfallGameState): void {
  const counts: Record<string, number> = {};
  for (const p of Object.values(room.players)) {
    if (p.votedFor) {
      counts[p.votedFor] = (counts[p.votedFor] || 0) + 1;
    }
  }

  let maxVotes = 0;
  let topIds: string[] = [];
  for (const [pid, c] of Object.entries(counts)) {
    if (c > maxVotes) {
      maxVotes = c;
      topIds = [pid];
    } else if (c === maxVotes) {
      topIds.push(pid);
    }
  }

  if (topIds.length !== 1) {
    room.logs.push('คะแนนโหวตเสมอกัน! กลับไปซักถามกันต่อ');
    room.phase = 'PLAYING';
    for (const p of Object.values(room.players)) p.votedFor = null;
    return;
  }

  const accusedId = topIds[0];
  const accused = room.players[accusedId];
  room.accusedPlayerId = accusedId;

  if (accusedId === room.spyId) {
    room.phase = 'SPY_GUESS';
    room.logs.push(`จับได้แล้ว! ${accused.name} คือสายลับ — แต่ยังเหลือโอกาสสุดท้ายในการทายสถานที่!`);
  } else {
    room.phase = 'GAME_OVER';
    room.winner = {
      team: 'spy',
      reason: `ทุกคนโหวตผิดไปจับ ${accused.name} ซึ่งไม่ใช่สายลับ!`,
    };
    room.logs.push(`โหวตผิด! ${accused.name} ไม่ใช่สายลับ — สายลับชนะ!`);
  }
}

export function spyGuessLocation(
  room: SpyfallGameState,
  playerId: string,
  guessedLocationId: string
): boolean {
  if (room.phase !== 'PLAYING' && room.phase !== 'SPY_GUESS' && room.phase !== 'VOTING') {
    return false;
  }
  if (playerId !== room.spyId) return false;

  const guessedLoc = getLocationById(guessedLocationId);
  if (!guessedLoc) return false;

  const isCorrect = guessedLocationId === room.locationId;
  room.phase = 'GAME_OVER';
  room.winner = isCorrect
    ? {
        team: 'spy',
        reason: `สายลับทายสถานที่ "${guessedLoc.name}" ถูกต้อง!`,
        spyGuessedLocation: guessedLoc.name,
      }
    : {
        team: 'villagers',
        reason: `สายลับทายผิดเป็น "${guessedLoc.name}"! (เฉลยคือ "${room.locationName}")`,
        spyGuessedLocation: guessedLoc.name,
      };
  room.logs.push(
    isCorrect
      ? `สายลับทายสถานที่ "${guessedLoc.name}" ถูกต้อง — สายลับชนะ!`
      : `สายลับทายผิดเป็น "${guessedLoc.name}" — ฝ่ายชาวบ้านชนะ!`
  );
  return true;
}

export function endTimer(room: SpyfallGameState): void {
  if (room.phase !== 'PLAYING') return;
  room.phase = 'SPY_GUESS';
  room.logs.push('หมดเวลา! สายลับต้องทายสถานที่เดี๋ยวนี้');
}
