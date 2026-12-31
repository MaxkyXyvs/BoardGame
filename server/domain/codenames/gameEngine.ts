import { CardColor, CodenamesGameState, Team } from './types';
import { pickRandomWords } from './words';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function joinTeam(room: CodenamesGameState, playerId: string, team: Team): boolean {
  if (room.phase !== 'LOBBY') return false;
  const player = room.players[playerId];
  if (!player) return false;
  player.team = team;
  player.isSpymaster = false;
  return true;
}

export function toggleSpymaster(room: CodenamesGameState, playerId: string): boolean {
  if (room.phase !== 'LOBBY') return false;
  const player = room.players[playerId];
  if (!player || !player.team) return false;

  if (player.isSpymaster) {
    player.isSpymaster = false;
    return true;
  }

  // Only 1 spymaster per team
  for (const p of Object.values(room.players)) {
    if (p.team === player.team) {
      p.isSpymaster = false;
    }
  }
  player.isSpymaster = true;
  return true;
}

export function randomizeTeams(room: CodenamesGameState): boolean {
  if (room.phase !== 'LOBBY') return false;
  const ids = shuffle(Object.keys(room.players));
  ids.forEach((id, idx) => {
    room.players[id].team = idx % 2 === 0 ? 'red' : 'blue';
    room.players[id].isSpymaster = false;
  });

  const reds = ids.filter((id) => room.players[id].team === 'red');
  const blues = ids.filter((id) => room.players[id].team === 'blue');
  const redSpymaster = reds.find((id) => !room.players[id].isBot);
  const blueSpymaster = blues.find((id) => !room.players[id].isBot);
  if (redSpymaster) room.players[redSpymaster].isSpymaster = true;
  if (blueSpymaster) room.players[blueSpymaster].isSpymaster = true;

  room.logs.push('สุ่มแบ่งทีมและหัวหน้าทีมเรียบร้อยแล้ว');
  return true;
}

export function startGame(room: CodenamesGameState): { ok: boolean; error?: string } {
  const players = Object.values(room.players);
  if (players.length < 4) {
    return { ok: false, error: 'ต้องมีผู้เล่นอย่างน้อย 4 คน (ทีมละ 2 คนขึ้นไป)' };
  }

  const reds = players.filter((p) => p.team === 'red');
  const blues = players.filter((p) => p.team === 'blue');
  if (reds.length < 2 || blues.length < 2) {
    return { ok: false, error: 'แต่ละทีมต้องมีผู้เล่นอย่างน้อย 2 คน (หัวหน้า 1 + ลูกทีม 1)' };
  }

  const humanReds = reds.filter((p) => !p.isBot);
  const humanBlues = blues.filter((p) => !p.isBot);
  if (humanReds.length < 2 || humanBlues.length < 2) {
    return {
      ok: false,
      error:
        'แต่ละทีมต้องมีผู้เล่นจริงอย่างน้อย 2 คน (หัวหน้าทีม 1 + ลูกทีม 1) เนื่องจากบอทยังไม่สามารถใบ้คำหรือทายคำแทนได้',
    };
  }

  // Ensure each team's spymaster is a real (non-bot) player
  if (!humanReds.some((p) => p.isSpymaster)) {
    for (const p of reds) p.isSpymaster = false;
    humanReds[0].isSpymaster = true;
  }
  if (!humanBlues.some((p) => p.isSpymaster)) {
    for (const p of blues) p.isSpymaster = false;
    humanBlues[0].isSpymaster = true;
  }

  const startingTeam: Team = Math.random() < 0.5 ? 'red' : 'blue';
  const otherTeam: Team = startingTeam === 'red' ? 'blue' : 'red';

  const words = pickRandomWords(25);
  const colors: CardColor[] = shuffle([
    ...Array(9).fill(startingTeam),
    ...Array(8).fill(otherTeam),
    ...Array(7).fill('neutral'),
    'assassin',
  ]);

  room.board = words.map((word, index) => ({
    index,
    word,
    color: colors[index],
    revealed: false,
  }));

  room.startingTeam = startingTeam;
  room.currentTeam = startingTeam;
  room.redRemaining = startingTeam === 'red' ? 9 : 8;
  room.blueRemaining = startingTeam === 'blue' ? 9 : 8;
  room.currentClue = null;
  room.winner = null;
  room.phase = 'PLAYING';
  room.roundNumber += 1;
  room.logs.push(
    `=== รอบที่ ${room.roundNumber} เริ่มต้น! ทีม${startingTeam === 'red' ? 'แดง' : 'น้ำเงิน'} เริ่มก่อน (9 คำ) ===`
  );
  return { ok: true };
}

export function giveClue(
  room: CodenamesGameState,
  playerId: string,
  rawWord: string,
  rawNumber: number
): { ok: boolean; error?: string } {
  if (room.phase !== 'PLAYING') return { ok: false, error: 'เกมยังไม่เริ่ม' };
  const player = room.players[playerId];
  if (!player || !player.isSpymaster || player.team !== room.currentTeam) {
    return { ok: false, error: 'เฉพาะหัวหน้าทีมเจ้าของตาเท่านั้นที่ให้คำใบ้ได้' };
  }
  if (room.currentClue) {
    return { ok: false, error: 'ให้คำใบ้ในตานี้ไปแล้ว' };
  }

  const word = rawWord.trim();
  if (!word) {
    return { ok: false, error: 'กรุณากรอกคำใบ้' };
  }
  const number = Math.max(0, Math.min(9, Math.floor(Number(rawNumber) || 0)));

  room.currentClue = {
    team: room.currentTeam,
    word,
    number,
    remainingGuesses: number === 0 ? -1 : number + 1,
  };
  room.logs.push(
    `หัวหน้าทีม${room.currentTeam === 'red' ? 'แดง' : 'น้ำเงิน'} ใบ้ว่า: "${word} ${number}"`
  );
  return { ok: true };
}

export function guessCard(
  room: CodenamesGameState,
  playerId: string,
  cardIndex: number
): { ok: boolean; error?: string } {
  if (room.phase !== 'PLAYING') return { ok: false, error: 'เกมยังไม่เริ่ม' };
  const player = room.players[playerId];
  if (!player || player.team !== room.currentTeam || player.isSpymaster) {
    return { ok: false, error: 'เฉพาะลูกทีมเจ้าของตาเท่านั้นที่กดทายได้' };
  }
  if (!room.currentClue) {
    return { ok: false, error: 'รอหัวหน้าทีมให้คำใบ้ก่อน' };
  }

  const card = room.board[cardIndex];
  if (!card || card.revealed || !card.color) {
    return { ok: false, error: 'เลือกการ์ดนี้ไม่ได้' };
  }

  card.revealed = true;
  const teamLabel = room.currentTeam === 'red' ? 'แดง' : 'น้ำเงิน';
  const otherTeam: Team = room.currentTeam === 'red' ? 'blue' : 'red';

  if (card.color === 'red') room.redRemaining -= 1;
  if (card.color === 'blue') room.blueRemaining -= 1;

  // Assassin => instant loss for guessing team!
  if (card.color === 'assassin') {
    room.phase = 'GAME_OVER';
    room.winner = {
      team: otherTeam,
      reason: `ทีม${teamLabel} กดโดนคำมือสังหาร "${card.word}" ☠️`,
    };
    room.logs.push(`☠️ ทีม${teamLabel} กดโดนคำต้องห้าม "${card.word}" — ทีม${otherTeam === 'red' ? 'แดง' : 'น้ำเงิน'} ชนะ!`);
    return { ok: true };
  }

  // Check if either team cleared all their cards
  if (room.redRemaining === 0) {
    room.phase = 'GAME_OVER';
    room.winner = { team: 'red', reason: 'ทีมแดงเปิดคำครบทั้ง 9/8 คำก่อน!' };
    room.logs.push('🎉 ทีมแดงชนะ!');
    return { ok: true };
  }
  if (room.blueRemaining === 0) {
    room.phase = 'GAME_OVER';
    room.winner = { team: 'blue', reason: 'ทีมน้ำเงินเปิดคำครบทั้ง 9/8 คำก่อน!' };
    room.logs.push('🎉 ทีมน้ำเงินชนะ!');
    return { ok: true };
  }

  // Wrong guess => end turn
  if (card.color !== room.currentTeam) {
    const colorName =
      card.color === 'neutral'
        ? 'คนทั่วไป (สีเทา)'
        : card.color === 'red'
        ? 'ทีมแดง'
        : 'ทีมน้ำเงิน';
    room.logs.push(`ทีม${teamLabel} เปิด "${card.word}" → เจอ${colorName} จบตา!`);
    switchTurn(room);
    return { ok: true };
  }

  // Correct guess!
  room.logs.push(`ทีม${teamLabel} เปิด "${card.word}" → ถูกต้อง!`);
  if (room.currentClue.remainingGuesses > 0) {
    room.currentClue.remainingGuesses -= 1;
    if (room.currentClue.remainingGuesses === 0) {
      room.logs.push(`ทีม${teamLabel} ใช้สิทธิ์ทายครบแล้ว สลับตา!`);
      switchTurn(room);
    }
  }
  return { ok: true };
}

export function endTurn(room: CodenamesGameState, playerId: string): boolean {
  if (room.phase !== 'PLAYING') return false;
  const player = room.players[playerId];
  if (!player || player.team !== room.currentTeam) return false;
  room.logs.push(`ทีม${room.currentTeam === 'red' ? 'แดง' : 'น้ำเงิน'} กดจบตา`);
  switchTurn(room);
  return true;
}

function switchTurn(room: CodenamesGameState): void {
  room.currentTeam = room.currentTeam === 'red' ? 'blue' : 'red';
  room.currentClue = null;
}
