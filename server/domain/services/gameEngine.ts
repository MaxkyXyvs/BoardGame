import { Player, Role, GameRoom, NightPhase, WinResult } from '../value-objects/types';
import { ROLES } from '../entities/roles';

// List of roles that belong to the main Werewolf pack (wake up together)
export const WOLF_PACK_ROLES = [
  'werewolf',
  'alpha_wolf',
  'wolf_cub',
  'fruit_wolf',
  'big_bad_wolf',
  'wolf_man',
  'vampire_wolf',
  'ghost_wolf'
];

/**
 * Builds the ordered night timeline of phases that need to be processed.
 * Wakes up roles in priority order.
 */
export function buildNightTimeline(players: Record<string, Player>, nightCount: number): NightPhase[] {
  const timeline: NightPhase[] = [];
  const activeRoles = new Set<string>();

  // Find all roles held by alive players
  for (const player of Object.values(players)) {
    if (player.role && (player.isAlive || player.role.id === 'ghost_wolf')) {
      activeRoles.add(player.role.id);
    }
  }

  // Sort all available roles by nightPriority
  const sortedRoles = [...ROLES].sort((a, b) => a.nightPriority - b.nightPriority);

  // Track if we added the main Werewolf pack already
  let wolfPackAdded = false;

  for (const role of sortedRoles) {
    if (role.nightPriority === -1) continue; // Doesn't wake
    if (role.onlyFirstNight && nightCount > 1) continue; // Wakes on night 1 only

    // Special case: Werewolf pack wakes up together
    if (WOLF_PACK_ROLES.includes(role.id)) {
      if (activeRoles.has(role.id)) {
        if (!wolfPackAdded) {
          // Add single "werewolf" phase for the pack
          timeline.push({
            roleId: 'werewolf',
            nameTh: 'ฝูงหมาป่า',
            descriptionTh: 'ตื่นขึ้นมาเลือกโหวตผู้เล่นที่จะฆ่า 1 คน',
            targetType: 'single'
          });
          wolfPackAdded = true;
        }
      }
      continue;
    }

    // Normal role wake-up check
    if (activeRoles.has(role.id)) {
      timeline.push({
        roleId: role.id,
        nameTh: role.nameTh,
        descriptionTh: role.descriptionTh,
        targetType: role.targetType
      });
    }
  }

  return timeline;
}

/**
 * Checks if the game has ended and returns the WinResult.
 */
export function checkWinConditions(room: GameRoom): WinResult | null {
  const players = Object.values(room.players);
  const alivePlayers = players.filter(p => p.isAlive);
  const deadPlayers = players.filter(p => !p.isAlive);

  if (players.length === 0) return null;

  // 1. Tanner Win Condition: Tanner got hung during the day
  if (room.tannerHung) {
    const tanners = players.filter(p => p.role?.id === 'tanner');
    return {
      winnerTeam: 'neutral',
      winnerRoleId: 'tanner',
      messageTh: 'คนอยากตาย (Tanner) โดนแขวนคอสำเร็จ! ชนะเกมไปคนเดียวโดยสมบูรณ์',
      playerIds: tanners.map(p => p.id)
    };
  }

  // 2. Pied Piper Win Condition: All living players except Pied Piper are hypnotized
  const pipers = alivePlayers.filter(p => p.role?.id === 'pied_piper');
  if (pipers.length > 0) {
    const nonPipersAlive = alivePlayers.filter(p => p.role?.id !== 'pied_piper');
    const allHypnotized = nonPipersAlive.every(p => p.isHypnotized);
    if (allHypnotized && nonPipersAlive.length > 0) {
      return {
        winnerTeam: 'neutral',
        winnerRoleId: 'pied_piper',
        messageTh: 'นักเป่าปี่ (Pied Piper) สะกดจิตคนรอดชีวิตได้ครบทุกคนแล้ว! ชนะเดี่ยว',
        playerIds: pipers.map(p => p.id)
      };
    }
  }

  // 3. Cult Leader Win Condition: All living players except Cult Leader are in the Cult
  const cultLeaders = alivePlayers.filter(p => p.role?.id === 'cult_leader');
  if (cultLeaders.length > 0) {
    const nonLeadersAlive = alivePlayers.filter(p => p.role?.id !== 'cult_leader');
    const allCult = nonLeadersAlive.every(p => p.isCult);
    if (allCult && nonLeadersAlive.length > 0) {
      return {
        winnerTeam: 'neutral',
        winnerRoleId: 'cult_leader',
        messageTh: 'ลัทธิล้างสมอง (Cult Leader) ครอบงำคนรอดชีวิตทุกคนสำเร็จ! ชนะเดี่ยว',
        playerIds: cultLeaders.map(p => p.id)
      };
    }
  }

  // 4. Zombie Win Condition: All living players are Zombies
  const zombies = alivePlayers.filter(p => p.role?.id === 'zombie');
  // If everyone alive is infected/zombie (or just zombies themselves)
  const isEveryoneZombie = alivePlayers.every(p => p.role?.id === 'zombie' || p.isHypnotized); // Zombie logic
  // Let's assume zombie team wins when there are alive zombies and non-zombies are infected or dead
  // Simplification: if more than 0 zombies alive and everyone alive is a zombie
  if (zombies.length > 0 && zombies.length === alivePlayers.length) {
    return {
      winnerTeam: 'neutral',
      winnerRoleId: 'zombie',
      messageTh: 'ซอมบี้ (Zombie) แพร่เชื้อให้คนเป็นทั้งหมดสำเร็จแล้ว! ซอมบี้ครองเมือง',
      playerIds: zombies.map(p => p.id)
    };
  }

  // 5. Serial Killer Win Condition: Serial Killer is the last player alive (or with dead lovers)
  const serialKillers = alivePlayers.filter(p => p.role?.id === 'serial_killer');
  if (serialKillers.length === 1 && alivePlayers.length === 1) {
    return {
      winnerTeam: 'neutral',
      winnerRoleId: 'serial_killer',
      messageTh: 'ฆาตกรต่อเนื่อง (Serial Killer) รอดชีวิตเป็นคนสุดท้าย! ชนะเกมเดี่ยว',
      playerIds: serialKillers.map(p => p.id)
    };
  }

  // Count wolf team vs villager/neutral team
  const wolves = alivePlayers.filter(p => p.role?.team === 'werewolf');
  const wolfCount = wolves.length;
  const nonWolfCount = alivePlayers.length - wolfCount;

  // 6. Werewolf Team Win Condition: Wolf team >= Villager/Neutral team
  // and no active killer neutrals (like serial killer) that override it
  const serialKillerAlive = alivePlayers.some(p => p.role?.id === 'serial_killer');
  const vampireAlive = alivePlayers.some(p => p.role?.id === 'vampire');

  if (wolfCount >= nonWolfCount && !serialKillerAlive && !vampireAlive) {
    // Werewolf wins!
    return {
      winnerTeam: 'werewolf',
      messageTh: 'ฝั่งหมาป่าชนะ! จำนวนหมาป่าเท่ากับหรือมากกว่าชาวบ้านที่เหลือรอด',
      playerIds: alivePlayers.filter(p => p.role?.team === 'werewolf').map(p => p.id)
    };
  }

  // 7. Villager Team Win Condition: No wolves alive and no neutral killer threats
  if (wolfCount === 0 && !serialKillerAlive && !vampireAlive) {
    // Villagers win!
    return {
      winnerTeam: 'villager',
      messageTh: 'ฝั่งชาวบ้านชนะ! กำจัดหมาป่าและภัยคุกคามภายนอกทั้งหมดได้สำเร็จ',
      playerIds: alivePlayers.filter(p => p.role?.team === 'villager').map(p => p.id)
    };
  }

  // 8. Alchemist Win Condition: Game lasts 6+ nights and Alchemist is alive
  const alchemists = alivePlayers.filter(p => p.role?.id === 'alchemist');
  if (room.nightCount >= 6 && alchemists.length > 0 && (wolfCount === 0 || wolfCount >= nonWolfCount)) {
    return {
      winnerTeam: 'neutral',
      winnerRoleId: 'alchemist',
      messageTh: 'นักเล่นแร่แปรธาตุ (Alchemist) ยืดเยื้อเกมยาวนานถึง 6 คืนสำเร็จ! ชนะเกมเดี่ยว',
      playerIds: alchemists.map(p => p.id)
    };
  }

  return null; // Game continues
}

/**
 * Resolves the night actions and computes who died/changed roles.
 * Modifies the room object in place and returns logs of what happened.
 */
export function resolveNightActions(room: GameRoom): string[] {
  const logs: string[] = [];
  const players = room.players;
  const actions = room.nightActions;

  // Track protection, targets of attacks, etc.
  const protectedPlayers = new Set<string>();
  const wolfTargets = new Set<string>();
  const skTargets = new Set<string>();
  const vampireTargets = new Set<string>();
  const witchSaveId = actions['witch']?.targetId1;
  const witchPoisonId = actions['witch']?.targetId2;

  // 1. Spellcaster (mute)
  const spellcasterTarget = actions['spellcaster']?.targetId1;
  if (spellcasterTarget && players[spellcasterTarget]) {
    players[spellcasterTarget].isMuted = true;
    room.spellcasterTargetId = spellcasterTarget;
    logs.push(`[จอมเวทย์ใบ้] ร่ายมนตร์สะกดใบ้ใส่ ${players[spellcasterTarget].name}`);
  }

  // 2. Bodyguard (protection)
  const bgTarget = actions['bodyguard']?.targetId1;
  if (bgTarget && players[bgTarget]) {
    if (bgTarget === room.bodyguardLastTargetId) {
      logs.push(`[ทหารยาม] การคุ้มครอง ${players[bgTarget].name} ล้มเหลว เนื่องจากไม่สามารถคุ้มครองคนเดิมซ้ำสองคืนติดต่อกันได้ 🛡️❌`);
    } else {
      protectedPlayers.add(bgTarget);
      room.bodyguardLastTargetId = bgTarget;
      logs.push(`[ทหารยาม] คุ้มครอง ${players[bgTarget].name} ในคืนนี้ 🛡️`);
    }
  } else {
    // If bodyguard didn't protect anyone (or is dead), clear last target
    room.bodyguardLastTargetId = null;
  }

  // 3. Appalachian (protection)
  const appTarget = actions['appalachian']?.targetId1; // locks himself/someone
  const appPlayer = Object.values(players).find(p => p.role?.id === 'appalachian' && p.isAlive);
  if (appPlayer) {
    protectedPlayers.add(appPlayer.id);
    logs.push(`[พรานป่าภูเขา] ล็อคบ้านป้องกันการโจมตีให้ตัวเอง`);
  }

  // 4. Beast Hunter (trap)
  const beastHunterTarget = actions['beast_hunter']?.targetId1;
  let beastHunterTrapTripped = false;

  // 5. Werewolves attack
  const wolfTarget = actions['werewolf']?.targetId1;
  if (wolfTarget && players[wolfTarget]) {
    // If Diseased was eaten previous night, werewolf cannot attack
    const diseasedEffect = Object.values(players).some(p => p.role?.id === 'diseased' && p.diseasedActive);
    if (diseasedEffect) {
      logs.push(`[ฝูงหมาป่า] ติดโรคระบาดจากคนอมโรค ทำให้ไม่สามารถล่าได้ในคืนนี้`);
    } else {
      wolfTargets.add(wolfTarget);
      logs.push(`[ฝูงหมาป่า] เล็งโจมตี ${players[wolfTarget].name}`);

      // Double kill if Wolf Cub died
      if (room.wolfCubDied) {
        const wolfTarget2 = actions['werewolf']?.targetId2;
        if (wolfTarget2 && players[wolfTarget2]) {
          wolfTargets.add(wolfTarget2);
          logs.push(`[ฝูงหมาป่า] โจมตีเป้าหมายที่สอง ${players[wolfTarget2].name} เนื่องจากลูกหมาป่าตาย`);
        }
      }
    }
  }

  // 6. Serial Killer attack
  const skTarget = actions['serial_killer']?.targetId1;
  if (skTarget && players[skTarget]) {
    skTargets.add(skTarget);
    logs.push(`[ฆาตกรต่อเนื่อง] โจมตี ${players[skTarget].name}`);
  }

  // 7. Vampire attack (vampire bite delays 1 night, or classic bite)
  const vampireTarget = actions['vampire']?.targetId1;
  if (vampireTarget && players[vampireTarget]) {
    vampireTargets.add(vampireTarget);
    logs.push(`[แวมไพร์] กัด ${players[vampireTarget].name} (จะตายในคืนถัดไป)`);
  }

  // 8. Priest splash
  const priestTarget = actions['priest']?.targetId1;
  if (priestTarget && players[priestTarget]) {
    if (players[priestTarget].role?.team === 'werewolf') {
      players[priestTarget].isAlive = false;
      logs.push(`[บาทหลวง] สาดน้ำมนต์ใส่ ${players[priestTarget].name} ซึ่งเป็นหมาป่า! ส่งผลให้หมาป่าสลายไปทันที`);
    } else {
      logs.push(`[บาทหลวง] สาดน้ำมนต์ใส่ ${players[priestTarget].name} แต่ไม่มีผลเพราะไม่ใช่หมาป่า`);
    }
  }

  // 9. Leprechaun redirection
  const lepTarget1 = actions['leprechaun']?.targetId1;
  const lepTarget2 = actions['leprechaun']?.targetId2;
  if (lepTarget1 && lepTarget2 && players[lepTarget1] && players[lepTarget2]) {
    // Redirect werewolf attacks from lepTarget1 to lepTarget2
    if (wolfTargets.has(lepTarget1)) {
      wolfTargets.delete(lepTarget1);
      wolfTargets.add(lepTarget2);
      logs.push(`[เลเปรคอน] เบี่ยงเบนเป้าหมายจาก ${players[lepTarget1].name} ไปที่ ${players[lepTarget2].name}`);
    }
  }

  // 10. Witch actions
  let witchSaved = false;
  if (witchSaveId && players[witchSaveId]) {
    if (room.witchSaveUsed) {
      logs.push(`[แม่มด] การใช้ยาชุบชีวิตล้มเหลว! ยานี้ถูกใช้หมดไปแล้ว 🧪❌`);
    } else if (wolfTargets.has(witchSaveId)) {
      wolfTargets.delete(witchSaveId);
      witchSaved = true;
      room.witchSaveUsed = true;
      logs.push(`[แม่มด] ใช้ยาชุบชีวิตช่วยเหลือ ${players[witchSaveId].name} 🧪💚`);
    } else {
      logs.push(`[แม่มด] พยายามใช้ยาชุบชีวิตช่วย ${players[witchSaveId].name} แต่เป้าหมายไม่โดนโจมตี ยาจึงไม่ถูกใช้งาน`);
    }
  }
  if (witchPoisonId && players[witchPoisonId]) {
    if (room.witchPoisonUsed) {
      logs.push(`[แม่มด] การใช้ยาพิษล้มเหลว! ยานี้ถูกใช้หมดไปแล้ว 🧪❌`);
    } else {
      players[witchPoisonId].isAlive = false;
      room.witchPoisonUsed = true;
      logs.push(`[แม่มด] ใช้ยาพิษสังหาร ${players[witchPoisonId].name} 🧪💜`);
    }
  }

  // 11. Beast Hunter check
  if (beastHunterTarget && players[beastHunterTarget] && wolfTargets.has(beastHunterTarget)) {
    // Trap activated! Werewolf dies instead.
    // Find one werewolf player to kill
    const livingWolves = Object.values(players).filter(p => p.role?.team === 'werewolf' && p.isAlive);
    if (livingWolves.length > 0) {
      const luckyWolf = livingWolves[Math.floor(Math.random() * livingWolves.length)];
      luckyWolf.isAlive = false;
      beastHunterTrapTripped = true;
      wolfTargets.delete(beastHunterTarget);
      logs.push(`[นายพรานล่าอสูร] กับดักทำงาน! ป้องกัน ${players[beastHunterTarget].name} และสังหารหมาป่า ${luckyWolf.name} แทน`);
    }
  }

  // 12. Apply Deaths
  const deaths = new Set<string>();

  // Resolve wolf attacks
  for (const targetId of Array.from(wolfTargets)) {
    if (!protectedPlayers.has(targetId)) {
      const p = players[targetId];
      if (p) {
        // Tough Guy delayed death check
        if (p.role?.id === 'tough_guy') {
          p.toughGuyBitten = true;
          p.toughGuyBiteNight = room.nightCount;
          logs.push(`[ชายผู้แข็งแกร่ง] ${p.name} ถูกหมาป่ากัด แต่ยังทนพิษบาดแผลไหว`);
        } else if (p.role?.id === 'cursed_wolf') {
          // Converts to wolf!
          const wolfRole = ROLES.find(r => r.id === 'werewolf');
          if (wolfRole) {
            p.role = wolfRole;
            logs.push(`[หมาป่าต้องสาป] ${p.name} ถูกหมาป่ากัดและกลายร่างเป็นหมาป่าเต็มตัว!`);
          }
        } else if (p.role?.id === 'knight') {
          // Knight reflect
          p.isAlive = false;
          deaths.add(targetId);
          const livingWolves = Object.values(players).filter(w => w.role?.team === 'werewolf' && w.isAlive);
          if (livingWolves.length > 0) {
            const chosenWolf = livingWolves[0];
            chosenWolf.isAlive = false;
            deaths.add(chosenWolf.id);
            logs.push(`[อัศวิน] ${p.name} เสียชีวิต แต่ได้ใช้ดาบแทงหมาป่า ${chosenWolf.name} ตายตามไปด้วย`);
          }
        } else {
          p.isAlive = false;
          deaths.add(targetId);
        }
      }
    } else {
      logs.push(`[ระบบ] การโจมตีเป้าหมายได้รับการปกป้องสำเร็จ`);
    }
  }

  // Resolve Serial Killer attacks
  for (const targetId of skTargets) {
    if (!protectedPlayers.has(targetId)) {
      const p = players[targetId];
      if (p) {
        p.isAlive = false;
        deaths.add(targetId);
      }
    }
  }

  // Reset Diseased effect from past night
  for (const p of Object.values(players)) {
    if (p.role?.id === 'diseased' && p.diseasedActive) {
      p.diseasedActive = false;
    }
  }

  // Trigger special check if Diseased died tonight
  for (const deadId of deaths) {
    const p = players[deadId];
    if (p?.role?.id === 'diseased') {
      p.diseasedActive = true;
      logs.push(`[คนอมโรค] ${p.name} เสียชีวิตในคืนนี้! คืนถัดไปหมาป่าจะป่วยหนักและล่าไม่ได้`);
    }
    if (p?.role?.id === 'wolf_cub') {
      room.wolfCubDied = true;
      logs.push(`[ลูกหมาป่า] ${p.name} เสียชีวิตลง! คืนถัดไปฝูงหมาป่าจะออกล่าได้ถึง 2 ศพ`);
    }
    
    // Wild Child hero death check
    for (const player of Object.values(players)) {
      if (player.role?.id === 'wild_child' && player.wildChildHeroId === deadId && player.isAlive) {
        const wolfRole = ROLES.find(r => r.id === 'werewolf');
        if (wolfRole) {
          player.role = { ...wolfRole };
          logs.push(`[เด็กป่า] ฮีโร่ของเด็กป่า (${p?.name}) เสียชีวิตลง! ${player.name} จึงกลายร่างเป็นหมาป่าเพื่อแก้แค้น 🐺`);
        }
      }
    }

    // Doppelganger target death check
    for (const player of Object.values(players)) {
      if (player.role?.id === 'doppelganger' && player.doppelgangerTargetId === deadId && player.isAlive) {
        const targetPlayer = players[deadId];
        if (targetPlayer && targetPlayer.role) {
          player.role = { ...targetPlayer.role };
          logs.push(`[ร่างทรงฝาแฝด] เป้าหมายเลียนแบบ (${targetPlayer.name}) เสียชีวิตลง! ${player.name} สืบทอดบทบาทเป็น ${player.role.nameTh} ทันที 👥`);
        }
      }
    }
  }

  // 13. Cult recruitment
  const cultTarget = actions['cult_leader']?.targetId1;
  if (cultTarget && players[cultTarget] && players[cultTarget].isAlive && players[cultTarget].role?.id !== 'cult_leader') {
    players[cultTarget].isCult = true;
    logs.push(`[ลัทธิล้างสมอง] ชักจูง ${players[cultTarget].name} สำเร็จและนำเข้าลัทธิ`);
  }

  // 14. Pied Piper hypnosis
  const piperTarget1 = actions['pied_piper']?.targetId1;
  const piperTarget2 = actions['pied_piper']?.targetId2;
  if (piperTarget1 && players[piperTarget1] && players[piperTarget1].isAlive) {
    players[piperTarget1].isHypnotized = true;
    logs.push(`[นักเป่าปี่] สะกดจิต ${players[piperTarget1].name} สำเร็จ`);
  }
  if (piperTarget2 && players[piperTarget2] && players[piperTarget2].isAlive) {
    players[piperTarget2].isHypnotized = true;
    logs.push(`[นักเป่าปี่] สะกดจิต ${players[piperTarget2].name} สำเร็จ`);
  }

  // 15. Zombie infection
  const zombieTarget = actions['zombie']?.targetId1;
  if (zombieTarget && players[zombieTarget] && players[zombieTarget].isAlive) {
    const zombieRole = ROLES.find(r => r.id === 'zombie');
    if (zombieRole) {
      players[zombieTarget].role = zombieRole;
      logs.push(`[ซอมบี้] แพร่เชื้อสำเร็จ! ${players[zombieTarget].name} กลายเป็นซอมบี้แล้ว`);
    }
  }

  // 16. Cupid pairing (Only on night 1)
  const cupidAction = actions['cupid'];
  if (cupidAction && cupidAction.targetId1 && cupidAction.targetId2 && !room.cupidUsed) {
    const p1 = players[cupidAction.targetId1];
    const p2 = players[cupidAction.targetId2];
    if (p1 && p2) {
      p1.loverId = p2.id;
      p2.loverId = p1.id;
      room.cupidUsed = true;
      logs.push(`[คิวปิด] ผูกสัมพันธ์รักแท้ระหว่าง ${p1.name} และ ${p2.name} ❤️`);
    }
  }

  // 17. Wild Child pairing (Only on night 1)
  const wildChildAction = actions['wild_child'];
  const wildChildPlayer = Object.values(players).find(p => p.role?.id === 'wild_child' && p.isAlive);
  if (wildChildAction && wildChildAction.targetId1 && wildChildPlayer) {
    wildChildPlayer.wildChildHeroId = wildChildAction.targetId1;
    logs.push(`[เด็กป่า] เลือกฮีโร่ผู้พิทักษ์ต้นแบบเป็น ${players[wildChildAction.targetId1].name}`);
  }

  // 18. Doppelganger pairing (Only on night 1)
  const dgAction = actions['doppelganger'];
  const dgPlayer = Object.values(players).find(p => p.role?.id === 'doppelganger' && p.isAlive);
  if (dgAction && dgAction.targetId1 && dgPlayer) {
    dgPlayer.doppelgangerTargetId = dgAction.targetId1;
    logs.push(`[ร่างทรงฝาแฝด] เลือกเป้าหมายการเลียนแบบเป็น ${players[dgAction.targetId1].name}`);
  }

  // 19. Lover death check
  for (const deadId of deaths) {
    const loverId = players[deadId]?.loverId;
    if (loverId && players[loverId] && players[loverId].isAlive) {
      players[loverId].isAlive = false;
      logs.push(`[คู่รักคิวปิด] ${players[loverId].name} ทนความเสียใจไม่ไหว ตรอมใจตายตามคู่รักของตนไป`);
    }
  }

  // Clear night actions
  room.nightActions = {};

  return logs;
}

/**
 * Automatically process bot actions during the night phase.
 */
export function processBotsNightActions(room: GameRoom) {
  if (room.status !== 'night') return;
  const currentPhase = room.nightTimeline[room.phaseIndex];
  if (!currentPhase) return;

  const bots = Object.values(room.players).filter(p => p.id.startsWith('bot_') && p.isAlive);
  if (bots.length === 0) return;

  // Find which bot needs to act in this phase
  const actingBots = bots.filter(b => {
    if (currentPhase.roleId === 'werewolf') {
      return b.role?.team === 'werewolf' && b.role?.id !== 'dream_wolf';
    }
    return b.role?.id === currentPhase.roleId;
  });

  if (actingBots.length === 0) return;

  const bot = actingBots[0]; // Let the first active bot make the decision
  
  // Select valid targets
  const validTargets = Object.values(room.players).filter(p => p.isAlive && p.id !== bot.id);
  
  // If it's a wolf pack, they shouldn't target other wolves
  let selectableTargets = validTargets;
  if (currentPhase.roleId === 'werewolf') {
    selectableTargets = validTargets.filter(p => p.role?.team !== 'werewolf');
  }

  // Shuffle targets
  const shuffled = [...selectableTargets].sort(() => Math.random() - 0.5);

  let targetId1 = undefined;
  let targetId2 = undefined;

  if (currentPhase.targetType === 'single' || currentPhase.targetType === 'double') {
    if (shuffled.length > 0) targetId1 = shuffled[0].id;
  }
  if (currentPhase.targetType === 'double') {
    if (shuffled.length > 1) targetId2 = shuffled[1].id;
  }

  // Record action
  room.nightActions[currentPhase.roleId] = { targetId1, targetId2 };
}

/**
 * Automatically process bot votes during the day voting phase.
 */
export function processBotsDayVotes(room: GameRoom) {
  if (room.status !== 'day_voting') return;

  const bots = Object.values(room.players).filter(p => p.id.startsWith('bot_') && p.isAlive && p.isReady !== false);
  const livingPlayers = Object.values(room.players).filter(p => p.isAlive);

  for (const bot of bots) {
    const selectableTargets = livingPlayers.filter(p => p.id !== bot.id);
    if (selectableTargets.length > 0) {
      const target = selectableTargets[Math.floor(Math.random() * selectableTargets.length)];
      room.votes[bot.id] = target.id;
    }
  }
}
