import { ForbiddenGameState } from './types';
import { pickRandomLaoWord } from './words';

export function setStartingLives(room: ForbiddenGameState, lives: number): boolean {
  if (room.phase !== 'LOBBY') return false;
  if (![1, 2, 3, 5].includes(lives)) return false;
  room.startingLives = lives;
  for (const p of Object.values(room.players)) {
    p.lives = lives;
  }
  return true;
}

export function startGame(room: ForbiddenGameState): { ok: boolean; error?: string } {
  const players = Object.values(room.players);
  if (players.length < 2) {
    return { ok: false, error: 'ຕ້ອງມີຜູ້ຫຼິ້ນຢ່າງໜ້ອຍ 2 ຄົນເພື່ອເລີ່ມເກມ' };
  }

  const assigned: string[] = [];
  for (const p of players) {
    const word = pickRandomLaoWord([...room.usedWords, ...assigned]);
    assigned.push(word);
    p.word = word;
    p.lives = room.startingLives;
    p.hits = 0;
    p.isEliminated = false;
  }

  room.usedWords = [...room.usedWords, ...assigned].slice(-120);
  room.history = [];
  room.winnerId = null;
  room.winnerName = null;
  room.phase = 'PLAYING';
  room.roundNumber += 1;
  room.logs.push(`=== ຮອບທີ ${room.roundNumber} ເລີ່ມຕົ້ນແລ້ວ! ລະວັງຄຳຕ້ອງຫ້າມຂອງຕົວເອງ ===`);
  return { ok: true };
}

export function callHit(
  room: ForbiddenGameState,
  callerId: string,
  targetId: string
): boolean {
  if (room.phase !== 'PLAYING') return false;
  if (callerId === targetId) return false; // cannot call yourself without knowing

  const caller = room.players[callerId];
  const target = room.players[targetId];
  if (!caller || !target || target.isEliminated || !target.word) return false;

  const spokenWord = target.word;
  target.hits += 1;
  target.lives = Math.max(0, target.lives - 1);

  room.history.unshift({
    playerId: target.id,
    playerName: target.name,
    word: spokenWord,
    calledBy: caller.name,
    timestamp: Date.now(),
  });
  room.history = room.history.slice(0, 30);

  room.logs.push(`💥 ${target.name} ເຜີເວົ້າ "${spokenWord}" (${caller.name} ຈັບໄດ້!)`);

  if (target.lives <= 0) {
    target.isEliminated = true;
    room.logs.push(`☠️ ${target.name} ໝົດຊີວິດ ແລະ ຕົກຮອບແລ້ວ!`);
  } else {
    // Give a fresh forbidden word for their next life
    const activeWords = Object.values(room.players)
      .map((p) => p.word)
      .filter((w): w is string => Boolean(w));
    const newWord = pickRandomLaoWord([...room.usedWords, ...activeWords]);
    target.word = newWord;
    room.usedWords = [...room.usedWords, newWord].slice(-120);
  }

  // Check if only 1 player survives
  const alive = Object.values(room.players).filter((p) => !p.isEliminated);
  if (alive.length <= 1) {
    room.phase = 'GAME_OVER';
    if (alive.length === 1) {
      room.winnerId = alive[0].id;
      room.winnerName = alive[0].name;
      room.logs.push(`🏆 ${alive[0].name} ຄືຜູ້ຊະນະ!`);
    }
  }

  return true;
}

export function rerollPlayerWord(room: ForbiddenGameState, callerId: string, targetId: string): boolean {
  if (room.phase !== 'PLAYING') return false;
  if (callerId === targetId) return false;
  const target = room.players[targetId];
  if (!target || target.isEliminated) return false;

  const activeWords = Object.values(room.players)
    .map((p) => p.word)
    .filter((w): w is string => Boolean(w));
  const newWord = pickRandomLaoWord([...room.usedWords, ...activeWords]);
  target.word = newWord;
  room.usedWords = [...room.usedWords, newWord].slice(-120);
  room.logs.push(`🔄 ປ່ຽນຄຳຕ້ອງຫ້າມໃໝ່ໃຫ້ ${target.name} ແລ້ວ`);
  return true;
}
