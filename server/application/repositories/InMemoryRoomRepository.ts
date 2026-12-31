import { GameRoom, Player, Role } from '../../domain/value-objects/types';
import { buildNightTimeline, resolveNightActions, checkWinConditions, processBotsNightActions } from '../../domain/services/gameEngine';
import { ROLES } from '../../domain/entities/roles';
import { redis } from '../../infrastructure/redisClient';

export const rooms: Record<string, GameRoom> = {};

export async function saveToRedis(roomId: string): Promise<void> {
  if (!redis) return;
  const room = rooms[roomId.toUpperCase()];
  if (room) {
    try {
      await redis.set(`ww_room:${roomId.toUpperCase()}`, JSON.stringify(room), 'EX', 86400); // 24h TTL
    } catch (err) {
      console.error(`Error saving Werewolf room ${roomId} to Redis:`, err);
    }
  }
}

export async function loadFromRedis(roomId: string): Promise<boolean> {
  if (!redis) return false;
  const key = `ww_room:${roomId.toUpperCase()}`;
  try {
    const data = await redis.get(key);
    if (data) {
      rooms[roomId.toUpperCase()] = JSON.parse(data);
      return true;
    }
  } catch (err) {
    console.error(`Error loading Werewolf room ${roomId} from Redis:`, err);
  }
  return false;
}

function remapPlayerId(room: GameRoom, oldId: string, newId: string) {
  if (room.hostId === oldId) room.hostId = newId;
  if (room.spellcasterTargetId === oldId) room.spellcasterTargetId = newId;
  if (room.bodyguardLastTargetId === oldId) room.bodyguardLastTargetId = newId;

  for (const player of Object.values(room.players)) {
    if (player.id === oldId) player.id = newId;
    if (player.loverId === oldId) player.loverId = newId;
    if (player.wildChildHeroId === oldId) player.wildChildHeroId = newId;
    if (player.doppelgangerTargetId === oldId) player.doppelgangerTargetId = newId;
    if (player.hoodlumTargetIds) {
      player.hoodlumTargetIds = player.hoodlumTargetIds.map(id => id === oldId ? newId : id);
    }
    if (player.pirateTreasurePlayerId === oldId) player.pirateTreasurePlayerId = newId;
  }

  for (const action of Object.values(room.nightActions)) {
    if (action.targetId1 === oldId) action.targetId1 = newId;
    if (action.targetId2 === oldId) action.targetId2 = newId;
  }

  if (room.votes[oldId] !== undefined) {
    room.votes[newId] = room.votes[oldId];
    delete room.votes[oldId];
  }
  for (const [voterId, targetId] of Object.entries(room.votes)) {
    if (targetId === oldId) {
      room.votes[voterId] = newId;
    }
  }
}


// Helper to shuffle an array
function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createRoom(hostId: string): GameRoom {
  let roomId = '';
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  do {
    roomId = '';
    for (let i = 0; i < 6; i++) {
      roomId += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (rooms[roomId]);

  const room: GameRoom = {
    id: roomId,
    hostId,
    status: 'lobby',
    players: {},
    selectedRoles: [],
    phaseIndex: 0,
    nightTimeline: [],
    logs: [`ห้อง ${roomId} ถูกสร้างขึ้นโดยผู้ดูแล`],
    nightActions: {},
    votes: {},
    nightCount: 1,
    winner: null,
    gravediggerTarget: null,
    wolfCubDied: false,
    diseasedDied: false,
    tannerHung: false,
    cupidUsed: false,
    spellcasterTargetId: null,
    witchSaveUsed: false,
    witchPoisonUsed: false,
    bodyguardLastTargetId: null
  };

  rooms[roomId] = room;
  return room;
}

export function getRoom(roomId: string): GameRoom | undefined {
  return rooms[roomId.toUpperCase()];
}

export function deleteRoom(roomId: string): void {
  delete rooms[roomId.toUpperCase()];
}

export function joinRoom(roomId: string, playerId: string, name: string): boolean {
  const room = getRoom(roomId);
  if (!room) return false;

  // Check if this player already exists with the same socket ID (page refresh with same socket)
  if (room.players[playerId]) {
    // Same socket reconnecting, just update name if changed
    room.players[playerId].name = name;
    return true;
  }

  // Check if a player with the same name already exists (reconnection with new socket ID)
  const existingEntry = Object.entries(room.players).find(
    ([, p]) => p.name === name && !p.id.startsWith('bot_')
  );
  if (existingEntry) {
    const [oldSocketId, oldPlayer] = existingEntry;
    
    // Transfer player socket ID and properties
    remapPlayerId(room, oldSocketId, playerId);
    
    delete room.players[oldSocketId];
    oldPlayer.id = playerId;
    room.players[playerId] = oldPlayer;
    room.logs.push(`${name} เชื่อมต่อกลับเข้ามาใหม่`);
    return true;
  }

  // ONLY block joining if they are a NEW player AND the game has already started
  if (room.status !== 'lobby') return false;

  room.players[playerId] = {
    id: playerId,
    name,
    role: null,
    isAlive: true,
    isHypnotized: false,
    isCult: false,
    loverId: null,
    isSilverBullet: false,
    isMuted: false,
    diseasedActive: false,
    toughGuyBitten: false,
    toughGuyBiteNight: null,
    isReady: false,
    wildChildHeroId: null,
    doppelgangerTargetId: null,
    hoodlumTargetIds: [],
    pirateTreasurePlayerId: null,
    piratePoints: 0,
    sociopathKills: 0,
  };

  room.logs.push(`${name} เข้าร่วมห้องแล้ว`);
  return true;
}

export function leaveRoom(roomId: string, playerId: string): void {
  const room = getRoom(roomId);
  if (!room) return;

  const player = room.players[playerId];
  if (player) {
    room.logs.push(`${player.name} ออกจากห้อง`);
    delete room.players[playerId];
  }
}

export function updateSelectedRoles(roomId: string, roles: Role[]): void {
  const room = getRoom(roomId);
  if (room) {
    room.selectedRoles = roles;
  }
}

export function startGame(roomId: string): boolean {
  const room = getRoom(roomId);
  if (!room) return false;

  const players = Object.values(room.players);
  if (players.length < 5) {
    room.logs.push('ต้องการผู้เล่นอย่างน้อย 5 คนเพื่อเริ่มเกม');
    return false;
  }

  if (room.selectedRoles.length !== players.length) {
    room.logs.push(`จำนวนการเลือกบทบาท (${room.selectedRoles.length}) ไม่ตรงกับจำนวนผู้เล่น (${players.length})`);
    return false;
  }

  // Shuffle and assign roles
  const shuffledRoles = shuffle(room.selectedRoles);
  players.forEach((player, index) => {
    player.role = shuffledRoles[index];
    player.isAlive = true;
    player.isReady = true;
  });

  room.nightCount = 1;
  room.wolfCubDied = false;
  room.diseasedDied = false;
  room.tannerHung = false;
  room.gravediggerTarget = null;
  room.spellcasterTargetId = null;
  room.witchSaveUsed = false;
  room.witchPoisonUsed = false;
  room.bodyguardLastTargetId = null;
  
  // Set up Masons
  const masons = players.filter(p => p.role?.id === 'mason');
  if (masons.length > 0) {
    room.logs.push(`มีช่างอิฐ (Mason) ในหมู่บ้าน ได้แก่: ${masons.map(m => m.name).join(', ')}`);
  }

  // Build night timeline
  room.nightTimeline = buildNightTimeline(room.players, room.nightCount);
  room.status = 'role_reveal';
  room.phaseIndex = 0;
  room.logs.push('ทุกคนได้รับบทบาทแล้ว กรุณาตรวจสอบบทบาทของตัวเองบนหน้าจอ');

  return true;
}

export function startFirstNight(roomId: string): boolean {
  const room = getRoom(roomId);
  if (!room || room.status !== 'role_reveal') return false;

  room.status = 'night';
  room.logs.push('=== ค่ำคืนที่ 1 เริ่มต้นขึ้นแล้ว ===');
  room.logs.push('กรุณาหลับตาทุกคน...');

  processBotsNightActions(room);

  return true;
}

export function submitNightAction(
  roomId: string,
  roleId: string,
  targetId1?: string,
  targetId2?: string
): { success: boolean; feedback?: string } {
  const room = getRoom(roomId);
  if (!room || room.status !== 'night') return { success: false };

  room.nightActions[roleId] = { targetId1, targetId2 };

  let feedback: string | undefined = undefined;
  
  const target1 = targetId1 ? room.players[targetId1] : null;
  const target2 = targetId2 ? room.players[targetId2] : null;

  switch (roleId) {
    case 'seer':
      if (target1) {
        if (target1.role?.id === 'lycanthrope') {
          feedback = `เป้าหมายที่ตรวจสอบคือ หมาป่า 🐺`;
        } else if (target1.role?.id === 'wolf_man' || target1.role?.id === 'fruit_wolf') {
          feedback = `เป้าหมายที่ตรวจสอบคือ ชาวบ้าน 🧑‍🌾`;
        } else if (target1.role?.team === 'werewolf') {
          feedback = `เป้าหมายที่ตรวจสอบคือ หมาป่า 🐺`;
        } else {
          feedback = `เป้าหมายที่ตรวจสอบคือ ชาวบ้าน 🧑‍🌾`;
        }
      }
      break;
    case 'mystic_wolf':
      if (target1) {
        feedback = `บทบาทที่แท้จริงคือ: ${target1.role?.nameTh || 'ไม่ทราบ'} 👁️`;
      }
      break;
    case 'sorcerer':
      if (target1) {
        if (target1.role?.id === 'seer') {
          feedback = `เป้าหมายที่พบคือ หมอดู (Seer) 🔮`;
        } else if (target1.role?.team === 'werewolf') {
          feedback = `เป้าหมายที่พบคือ หมาป่า 🐺`;
        } else {
          feedback = `เป้าหมายที่พบไม่ใช่ทั้งหมอดูและหมาป่า`;
        }
      }
      break;
    case 'detective':
      if (target1 && target2) {
        if (target1.role?.team === target2.role?.team) {
          feedback = `ผู้เล่นทั้งสองคน อยู่ทีมเดียวกัน 🤝`;
        } else {
          feedback = `ผู้เล่นทั้งสองคน อยู่คนละทีม ⚔️`;
        }
      }
      break;
    case 'mentalist':
      if (target1 && target2) {
        let count = 0;
        const checkWolf = (r?: Role | null) => {
          if (!r) return false;
          if (r.id === 'lycanthrope') return true;
          if (r.id === 'wolf_man' || r.id === 'fruit_wolf') return false;
          return r.team === 'werewolf';
        };
        if (checkWolf(target1.role)) count++;
        if (checkWolf(target2.role)) count++;
        feedback = `ใน 2 คนนี้ มีหมาป่าซ่อนอยู่จำนวน: ${count} ตัว 🐺`;
      }
      break;
    case 'investigator':
      if (target1 && target1.role) {
        const otherRoles = ROLES.filter(r => r.id !== target1.role!.id);
        const shuffled = shuffle(otherRoles);
        const finalRoles = shuffle([target1.role, shuffled[0], shuffled[1]]);
        feedback = `บทบาทที่เป็นไปได้ได้แก่: ${finalRoles.map(r => r.nameTh).join(', ')} 📜`;
      }
      break;
  }

  return { success: true, feedback };
}

export function advanceNightPhase(roomId: string): boolean {
  const room = getRoom(roomId);
  if (!room || room.status !== 'night') return false;

  // If there are more phases left, advance
  if (room.phaseIndex < room.nightTimeline.length - 1) {
    room.phaseIndex++;
    processBotsNightActions(room);
    return true;
  }

  // Last phase completed, resolve the night!
  const logs = resolveNightActions(room);
  room.logs.push(...logs);

  // Check tough guy delayed death
  for (const player of Object.values(room.players)) {
    if (player.role?.id === 'tough_guy' && player.toughGuyBitten && player.isAlive) {
      // Bitten on some night, check if it's the following day (which starts now)
      if (player.toughGuyBiteNight !== null && room.nightCount > player.toughGuyBiteNight) {
        player.isAlive = false;
        room.logs.push(`[ชายผู้แข็งแกร่ง] ${player.name} ทนพิษบาดแผลไม่ไหว เสียชีวิตลงแล้ว`);
      }
    }
  }

  // Announce deaths
  const deadThisNight = Object.values(room.players).filter(p => !p.isAlive && !room.logs.some(l => l.includes(`${p.name} เสียชีวิต`)));
  if (deadThisNight.length === 0) {
    room.logs.push('เช้าวันใหม่เริ่มต้นขึ้น... เมื่อคืนนี้ไม่มีใครเสียชีวิต');
  } else {
    room.logs.push(`เช้าวันใหม่เริ่มต้นขึ้น... เมื่อคืนนี้มีผู้เสียชีวิต: ${deadThisNight.map(p => p.name).join(', ')}`);
  }

  // Check win conditions after night actions
  const winner = checkWinConditions(room);
  if (winner) {
    room.winner = winner;
    room.status = 'game_over';
    room.logs.push(`=== จบเกม! === \n${winner.messageTh}`);
    return true;
  }

  // Unmute everyone for the day (except Spellcaster target)
  for (const player of Object.values(room.players)) {
    if (player.id !== room.spellcasterTargetId) {
      player.isMuted = false;
    }
  }

  // Transition to day
  room.status = 'day_discussion';
  room.discussionEndsAt = Date.now() + 60000; // 60 seconds
  room.votes = {};
  return true;
}

export function submitVote(roomId: string, voterId: string, targetPlayerId: string): boolean {
  const room = getRoom(roomId);
  if (!room || room.status !== 'day_voting') return false;

  room.votes[voterId] = targetPlayerId;
  return true;
}

export function resolveDayVotes(roomId: string): boolean {
  const room = getRoom(roomId);
  if (!room || room.status !== 'day_voting') return false;

  const voteCounts: Record<string, number> = {};
  
  // Calculate votes (Mayor counts twice)
  for (const [voterId, targetId] of Object.entries(room.votes)) {
    const voter = room.players[voterId];
    if (!voter || !voter.isAlive) continue;

    const voteWeight = voter.role?.id === 'mayor' ? 2 : 1;
    voteCounts[targetId] = (voteCounts[targetId] || 0) + voteWeight;
  }

  // Find max votes
  let maxVotes = 0;
  let candidates: string[] = [];

  for (const [playerId, count] of Object.entries(voteCounts)) {
    if (count > maxVotes) {
      maxVotes = count;
      candidates = [playerId];
    } else if (count === maxVotes) {
      candidates.push(playerId);
    }
  }

  if (candidates.length === 0 || maxVotes === 0) {
    room.logs.push('ผลโหวตกลางวัน: มติเอกฉันท์ไม่มีการแขวนคอผู้ใดในวันนี้');
    advanceToNight(room);
    return true;
  }

  let hungPlayerId = candidates[0];

  // Tie resolution
  if (candidates.length > 1) {
    // 1. Noble check
    const noble = Object.values(room.players).find(p => p.role?.id === 'noble' && p.isAlive);
    if (noble) {
      // Noble decides or we take noble's vote
      const nobleVote = room.votes[noble.id];
      if (nobleVote && candidates.includes(nobleVote)) {
        hungPlayerId = nobleVote;
        room.logs.push(`[ขุนนาง] ${noble.name} ชี้ขาดผลโหวตที่เสมอกันเพื่อประหารชีวิต ${room.players[nobleVote].name}`);
      }
    } else {
      // 2. Scapegoat check
      const scapegoat = Object.values(room.players).find(p => p.role?.id === 'scapegoat' && p.isAlive);
      if (scapegoat) {
        hungPlayerId = scapegoat.id;
        room.logs.push(`[แพะรับบาป] คะแนนโหวตเสมอกัน! ${scapegoat.name} โดนรับโทษประหารแทนทันที`);
      } else {
        room.logs.push('คะแนนโหวตเสมอกันและไม่มีตัวช่วยประหารชีวิต จึงไม่มีใครโดนแขวนคอในวันนี้');
        advanceToNight(room);
        return true;
      }
    }
  }

  const victim = room.players[hungPlayerId];
  if (victim) {
    // Prince check
    if (victim.role?.id === 'prince') {
      room.logs.push(`[เจ้าชาย] ${victim.name} แสดงตนและได้รับอภัยโทษจากชาวบ้าน ไม่โดนแขวนคอ!`);
    }
    // Idiot check
    else if (victim.role?.id === 'idiot') {
      victim.isReady = false; // flag as unable to vote
      room.logs.push(`[คนเขลา] ${victim.name} เผยบทบาทออกมา! ชาวบ้านปล่อยตัวแต่เขาสูญเสียสิทธิ์โหวตตลอดทั้งเกม`);
    }
    // Normal death
    else {
      victim.isAlive = false;
      room.logs.push(`ชาวบ้านร่วมใจโหวตแขวนคอ ${victim.name} (บทบาทจริงคือ: ${victim.role?.nameTh})`);

      // Tanner check
      if (victim.role?.id === 'tanner') {
        room.tannerHung = true;
      }

      // Gravedigger track
      room.gravediggerTarget = victim;

      // Wild Child hero death check
      for (const player of Object.values(room.players)) {
        if (player.role?.id === 'wild_child' && player.wildChildHeroId === victim.id && player.isAlive) {
          const wolfRole = ROLES.find(r => r.id === 'werewolf');
          if (wolfRole) {
            player.role = { ...wolfRole };
            room.logs.push(`[เด็กป่า] ฮีโร่ของเด็กป่า (${victim.name}) ถูกชาวบ้านโหวตแขวนคอ! ${player.name} เจ็บปวดทรมานและกลายร่างเป็นหมาป่าเพื่อแก้แค้น 🐺`);
          }
        }
      }

      // Doppelganger target death check
      for (const player of Object.values(room.players)) {
        if (player.role?.id === 'doppelganger' && player.doppelgangerTargetId === victim.id && player.isAlive) {
          const targetPlayer = room.players[victim.id];
          if (targetPlayer && targetPlayer.role) {
            player.role = { ...targetPlayer.role };
            room.logs.push(`[ร่างทรงฝาแฝด] เป้าหมายเลียนแบบ (${targetPlayer.name}) เสียชีวิตลง! ${player.name} สืบทอดบทบาทเป็น ${player.role.nameTh} ทันที 👥`);
          }
        }
      }
    }
  }

  // Check win conditions
  const winner = checkWinConditions(room);
  if (winner) {
    room.winner = winner;
    room.status = 'game_over';
    room.logs.push(`=== จบเกม! === \n${winner.messageTh}`);
    return true;
  }

  advanceToNight(room);
  return true;
}

function advanceToNight(room: GameRoom) {
  // Clear voter details
  room.votes = {};
  room.spellcasterTargetId = null;

  // Increment night counter
  room.nightCount++;
  
  // Re-build night timeline
  room.nightTimeline = buildNightTimeline(room.players, room.nightCount);
  room.status = 'night';
  room.phaseIndex = 0;
  room.logs.push(`=== ค่ำคืนที่ ${room.nightCount} เริ่มต้นขึ้นแล้ว ===`);
  room.logs.push('กรุณาหลับตาทุกคน...');
  
  processBotsNightActions(room);
}

export function modKillPlayer(roomId: string, playerId: string): boolean {
  const room = getRoom(roomId);
  if (!room) return false;

  const player = room.players[playerId];
  if (!player || !player.isAlive) return false;

  player.isAlive = false;
  room.logs.push(`[ผู้ดูแล] ทำการประหารชีวิต ${player.name}`);

  // Cupid lover death check
  if (player.loverId) {
    const lover = room.players[player.loverId];
    if (lover && lover.isAlive) {
      lover.isAlive = false;
      room.logs.push(`[คู่รักคิวปิด] ${lover.name} ตรอมใจตายตามคู่รักของตนไป`);
    }
  }

  // Wild Child hero death check
  for (const p of Object.values(room.players)) {
    if (p.role?.id === 'wild_child' && p.wildChildHeroId === playerId && p.isAlive) {
      const wolfRole = ROLES.find(r => r.id === 'werewolf');
      if (wolfRole) {
        p.role = { ...wolfRole };
        room.logs.push(`[เด็กป่า] ฮีโร่ของเด็กป่า (${player.name}) ถูกผู้ดูแลประหารชีวิต! ${p.name} จึงกลายร่างเป็นหมาป่า 🐺`);
      }
    }
  }

  // Doppelganger target death check
  for (const p of Object.values(room.players)) {
    if (p.role?.id === 'doppelganger' && p.doppelgangerTargetId === playerId && p.isAlive) {
      const targetPlayer = room.players[playerId];
      if (targetPlayer && targetPlayer.role) {
        p.role = { ...targetPlayer.role };
        room.logs.push(`[ร่างทรงฝาแฝด] เป้าหมายเลียนแบบ (${targetPlayer.name}) ถูกผู้ดูแลประหารชีวิต! ${p.name} สืบทอดบทบาทเป็น ${p.role.nameTh} ทันที 👥`);
      }
    }
  }

  // Check win conditions
  const winner = checkWinConditions(room);
  if (winner) {
    room.winner = winner;
    room.status = 'game_over';
    room.logs.push(`=== จบเกม! === \n${winner.messageTh}`);
  }

  return true;
}

export function modRevivePlayer(roomId: string, playerId: string): boolean {
  const room = getRoom(roomId);
  if (!room) return false;

  const player = room.players[playerId];
  if (!player || player.isAlive) return false;

  player.isAlive = true;
  room.logs.push(`[ผู้ดูแล] ทำการชุบชีวิต ${player.name}`);

  // If game was over, resume it
  if (room.status === 'game_over') {
    room.winner = null;
    room.status = 'day_discussion';
    room.discussionEndsAt = Date.now() + 60000; // 60 seconds
    room.logs.push(`[ผู้ดูแล] ทำการดำเนินเกมต่อจากสถานะสิ้นสุดเกม`);
  }

  return true;
}

export function modMutePlayer(roomId: string, playerId: string): boolean {
  const room = getRoom(roomId);
  if (!room) return false;

  const player = room.players[playerId];
  if (!player) return false;

  player.isMuted = !player.isMuted;
  if (player.isMuted) {
    room.logs.push(`[ผู้ดูแล] ทำการสั่งใบ้ ${player.name}`);
  } else {
    room.logs.push(`[ผู้ดูแล] ยกเลิกการสั่งใบ้ ${player.name}`);
  }

  return true;
}

