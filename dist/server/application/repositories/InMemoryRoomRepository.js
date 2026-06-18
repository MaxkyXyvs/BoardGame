"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rooms = void 0;
exports.saveToRedis = saveToRedis;
exports.loadFromRedis = loadFromRedis;
exports.createRoom = createRoom;
exports.getRoom = getRoom;
exports.deleteRoom = deleteRoom;
exports.joinRoom = joinRoom;
exports.leaveRoom = leaveRoom;
exports.updateSelectedRoles = updateSelectedRoles;
exports.startGame = startGame;
exports.startFirstNight = startFirstNight;
exports.submitNightAction = submitNightAction;
exports.advanceNightPhase = advanceNightPhase;
exports.submitVote = submitVote;
exports.resolveDayVotes = resolveDayVotes;
exports.modKillPlayer = modKillPlayer;
exports.modRevivePlayer = modRevivePlayer;
exports.modMutePlayer = modMutePlayer;
const gameEngine_1 = require("../../domain/services/gameEngine");
const roles_1 = require("../../domain/entities/roles");
const redisClient_1 = require("../../infrastructure/redisClient");
exports.rooms = {};
async function saveToRedis(roomId) {
    if (!redisClient_1.redis)
        return;
    const room = exports.rooms[roomId.toUpperCase()];
    if (room) {
        try {
            await redisClient_1.redis.set(`ww_room:${roomId.toUpperCase()}`, JSON.stringify(room), 'EX', 86400); // 24h TTL
        }
        catch (err) {
            console.error(`Error saving Werewolf room ${roomId} to Redis:`, err);
        }
    }
}
async function loadFromRedis(roomId) {
    if (!redisClient_1.redis)
        return false;
    const key = `ww_room:${roomId.toUpperCase()}`;
    try {
        const data = await redisClient_1.redis.get(key);
        if (data) {
            exports.rooms[roomId.toUpperCase()] = JSON.parse(data);
            return true;
        }
    }
    catch (err) {
        console.error(`Error loading Werewolf room ${roomId} from Redis:`, err);
    }
    return false;
}
function remapPlayerId(room, oldId, newId) {
    if (room.hostId === oldId)
        room.hostId = newId;
    if (room.spellcasterTargetId === oldId)
        room.spellcasterTargetId = newId;
    if (room.bodyguardLastTargetId === oldId)
        room.bodyguardLastTargetId = newId;
    for (const player of Object.values(room.players)) {
        if (player.id === oldId)
            player.id = newId;
        if (player.loverId === oldId)
            player.loverId = newId;
        if (player.wildChildHeroId === oldId)
            player.wildChildHeroId = newId;
        if (player.doppelgangerTargetId === oldId)
            player.doppelgangerTargetId = newId;
        if (player.hoodlumTargetIds) {
            player.hoodlumTargetIds = player.hoodlumTargetIds.map(id => id === oldId ? newId : id);
        }
        if (player.pirateTreasurePlayerId === oldId)
            player.pirateTreasurePlayerId = newId;
    }
    for (const action of Object.values(room.nightActions)) {
        if (action.targetId1 === oldId)
            action.targetId1 = newId;
        if (action.targetId2 === oldId)
            action.targetId2 = newId;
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
function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}
function createRoom(hostId) {
    let roomId = '';
    do {
        roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    } while (exports.rooms[roomId]);
    const room = {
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
    exports.rooms[roomId] = room;
    return room;
}
function getRoom(roomId) {
    return exports.rooms[roomId.toUpperCase()];
}
function deleteRoom(roomId) {
    delete exports.rooms[roomId.toUpperCase()];
}
function joinRoom(roomId, playerId, name) {
    const room = getRoom(roomId);
    if (!room)
        return false;
    // Check if this player already exists with the same socket ID (page refresh with same socket)
    if (room.players[playerId]) {
        // Same socket reconnecting, just update name if changed
        room.players[playerId].name = name;
        return true;
    }
    // Check if a player with the same name already exists (reconnection with new socket ID)
    const existingEntry = Object.entries(room.players).find(([, p]) => p.name === name && !p.id.startsWith('bot_'));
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
    if (room.status !== 'lobby')
        return false;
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
function leaveRoom(roomId, playerId) {
    const room = getRoom(roomId);
    if (!room)
        return;
    const player = room.players[playerId];
    if (player) {
        room.logs.push(`${player.name} ออกจากห้อง`);
        delete room.players[playerId];
    }
}
function updateSelectedRoles(roomId, roles) {
    const room = getRoom(roomId);
    if (room) {
        room.selectedRoles = roles;
    }
}
function startGame(roomId) {
    const room = getRoom(roomId);
    if (!room)
        return false;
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
    const masons = players.filter(p => { var _a; return ((_a = p.role) === null || _a === void 0 ? void 0 : _a.id) === 'mason'; });
    if (masons.length > 0) {
        room.logs.push(`มีช่างอิฐ (Mason) ในหมู่บ้าน ได้แก่: ${masons.map(m => m.name).join(', ')}`);
    }
    // Build night timeline
    room.nightTimeline = (0, gameEngine_1.buildNightTimeline)(room.players, room.nightCount);
    room.status = 'role_reveal';
    room.phaseIndex = 0;
    room.logs.push('ทุกคนได้รับบทบาทแล้ว กรุณาตรวจสอบบทบาทของตัวเองบนหน้าจอ');
    return true;
}
function startFirstNight(roomId) {
    const room = getRoom(roomId);
    if (!room || room.status !== 'role_reveal')
        return false;
    room.status = 'night';
    room.logs.push('=== ค่ำคืนที่ 1 เริ่มต้นขึ้นแล้ว ===');
    room.logs.push('กรุณาหลับตาทุกคน...');
    (0, gameEngine_1.processBotsNightActions)(room);
    return true;
}
function submitNightAction(roomId, roleId, targetId1, targetId2) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j;
    const room = getRoom(roomId);
    if (!room || room.status !== 'night')
        return { success: false };
    room.nightActions[roleId] = { targetId1, targetId2 };
    let feedback = undefined;
    const target1 = targetId1 ? room.players[targetId1] : null;
    const target2 = targetId2 ? room.players[targetId2] : null;
    switch (roleId) {
        case 'seer':
            if (target1) {
                if (((_a = target1.role) === null || _a === void 0 ? void 0 : _a.id) === 'lycanthrope') {
                    feedback = `เป้าหมายที่ตรวจสอบคือ หมาป่า 🐺`;
                }
                else if (((_b = target1.role) === null || _b === void 0 ? void 0 : _b.id) === 'wolf_man' || ((_c = target1.role) === null || _c === void 0 ? void 0 : _c.id) === 'fruit_wolf') {
                    feedback = `เป้าหมายที่ตรวจสอบคือ ชาวบ้าน 🧑‍🌾`;
                }
                else if (((_d = target1.role) === null || _d === void 0 ? void 0 : _d.team) === 'werewolf') {
                    feedback = `เป้าหมายที่ตรวจสอบคือ หมาป่า 🐺`;
                }
                else {
                    feedback = `เป้าหมายที่ตรวจสอบคือ ชาวบ้าน 🧑‍🌾`;
                }
            }
            break;
        case 'mystic_wolf':
            if (target1) {
                feedback = `บทบาทที่แท้จริงคือ: ${((_e = target1.role) === null || _e === void 0 ? void 0 : _e.nameTh) || 'ไม่ทราบ'} 👁️`;
            }
            break;
        case 'sorcerer':
            if (target1) {
                if (((_f = target1.role) === null || _f === void 0 ? void 0 : _f.id) === 'seer') {
                    feedback = `เป้าหมายที่พบคือ หมอดู (Seer) 🔮`;
                }
                else if (((_g = target1.role) === null || _g === void 0 ? void 0 : _g.team) === 'werewolf') {
                    feedback = `เป้าหมายที่พบคือ หมาป่า 🐺`;
                }
                else {
                    feedback = `เป้าหมายที่พบไม่ใช่ทั้งหมอดูและหมาป่า`;
                }
            }
            break;
        case 'detective':
            if (target1 && target2) {
                if (((_h = target1.role) === null || _h === void 0 ? void 0 : _h.team) === ((_j = target2.role) === null || _j === void 0 ? void 0 : _j.team)) {
                    feedback = `ผู้เล่นทั้งสองคน อยู่ทีมเดียวกัน 🤝`;
                }
                else {
                    feedback = `ผู้เล่นทั้งสองคน อยู่คนละทีม ⚔️`;
                }
            }
            break;
        case 'mentalist':
            if (target1 && target2) {
                let count = 0;
                const checkWolf = (r) => {
                    if (!r)
                        return false;
                    if (r.id === 'lycanthrope')
                        return true;
                    if (r.id === 'wolf_man' || r.id === 'fruit_wolf')
                        return false;
                    return r.team === 'werewolf';
                };
                if (checkWolf(target1.role))
                    count++;
                if (checkWolf(target2.role))
                    count++;
                feedback = `ใน 2 คนนี้ มีหมาป่าซ่อนอยู่จำนวน: ${count} ตัว 🐺`;
            }
            break;
        case 'investigator':
            if (target1 && target1.role) {
                const otherRoles = roles_1.ROLES.filter(r => r.id !== target1.role.id);
                const shuffled = shuffle(otherRoles);
                const finalRoles = shuffle([target1.role, shuffled[0], shuffled[1]]);
                feedback = `บทบาทที่เป็นไปได้ได้แก่: ${finalRoles.map(r => r.nameTh).join(', ')} 📜`;
            }
            break;
    }
    return { success: true, feedback };
}
function advanceNightPhase(roomId) {
    var _a;
    const room = getRoom(roomId);
    if (!room || room.status !== 'night')
        return false;
    // If there are more phases left, advance
    if (room.phaseIndex < room.nightTimeline.length - 1) {
        room.phaseIndex++;
        (0, gameEngine_1.processBotsNightActions)(room);
        return true;
    }
    // Last phase completed, resolve the night!
    const logs = (0, gameEngine_1.resolveNightActions)(room);
    room.logs.push(...logs);
    // Check tough guy delayed death
    for (const player of Object.values(room.players)) {
        if (((_a = player.role) === null || _a === void 0 ? void 0 : _a.id) === 'tough_guy' && player.toughGuyBitten && player.isAlive) {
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
    }
    else {
        room.logs.push(`เช้าวันใหม่เริ่มต้นขึ้น... เมื่อคืนนี้มีผู้เสียชีวิต: ${deadThisNight.map(p => p.name).join(', ')}`);
    }
    // Check win conditions after night actions
    const winner = (0, gameEngine_1.checkWinConditions)(room);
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
    room.votes = {};
    return true;
}
function submitVote(roomId, voterId, targetPlayerId) {
    const room = getRoom(roomId);
    if (!room || room.status !== 'day_voting')
        return false;
    room.votes[voterId] = targetPlayerId;
    return true;
}
function resolveDayVotes(roomId) {
    var _a, _b, _c, _d, _e, _f, _g;
    const room = getRoom(roomId);
    if (!room || room.status !== 'day_voting')
        return false;
    const voteCounts = {};
    // Calculate votes (Mayor counts twice)
    for (const [voterId, targetId] of Object.entries(room.votes)) {
        const voter = room.players[voterId];
        if (!voter || !voter.isAlive)
            continue;
        const voteWeight = ((_a = voter.role) === null || _a === void 0 ? void 0 : _a.id) === 'mayor' ? 2 : 1;
        voteCounts[targetId] = (voteCounts[targetId] || 0) + voteWeight;
    }
    // Find max votes
    let maxVotes = 0;
    let candidates = [];
    for (const [playerId, count] of Object.entries(voteCounts)) {
        if (count > maxVotes) {
            maxVotes = count;
            candidates = [playerId];
        }
        else if (count === maxVotes) {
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
        const noble = Object.values(room.players).find(p => { var _a; return ((_a = p.role) === null || _a === void 0 ? void 0 : _a.id) === 'noble' && p.isAlive; });
        if (noble) {
            // Noble decides or we take noble's vote
            const nobleVote = room.votes[noble.id];
            if (nobleVote && candidates.includes(nobleVote)) {
                hungPlayerId = nobleVote;
                room.logs.push(`[ขุนนาง] ${noble.name} ชี้ขาดผลโหวตที่เสมอกันเพื่อประหารชีวิต ${room.players[nobleVote].name}`);
            }
        }
        else {
            // 2. Scapegoat check
            const scapegoat = Object.values(room.players).find(p => { var _a; return ((_a = p.role) === null || _a === void 0 ? void 0 : _a.id) === 'scapegoat' && p.isAlive; });
            if (scapegoat) {
                hungPlayerId = scapegoat.id;
                room.logs.push(`[แพะรับบาป] คะแนนโหวตเสมอกัน! ${scapegoat.name} โดนรับโทษประหารแทนทันที`);
            }
            else {
                room.logs.push('คะแนนโหวตเสมอกันและไม่มีตัวช่วยประหารชีวิต จึงไม่มีใครโดนแขวนคอในวันนี้');
                advanceToNight(room);
                return true;
            }
        }
    }
    const victim = room.players[hungPlayerId];
    if (victim) {
        // Prince check
        if (((_b = victim.role) === null || _b === void 0 ? void 0 : _b.id) === 'prince') {
            room.logs.push(`[เจ้าชาย] ${victim.name} แสดงตนและได้รับอภัยโทษจากชาวบ้าน ไม่โดนแขวนคอ!`);
        }
        // Idiot check
        else if (((_c = victim.role) === null || _c === void 0 ? void 0 : _c.id) === 'idiot') {
            victim.isReady = false; // flag as unable to vote
            room.logs.push(`[คนเขลา] ${victim.name} เผยบทบาทออกมา! ชาวบ้านปล่อยตัวแต่เขาสูญเสียสิทธิ์โหวตตลอดทั้งเกม`);
        }
        // Normal death
        else {
            victim.isAlive = false;
            room.logs.push(`ชาวบ้านร่วมใจโหวตแขวนคอ ${victim.name} (บทบาทจริงคือ: ${(_d = victim.role) === null || _d === void 0 ? void 0 : _d.nameTh})`);
            // Tanner check
            if (((_e = victim.role) === null || _e === void 0 ? void 0 : _e.id) === 'tanner') {
                room.tannerHung = true;
            }
            // Gravedigger track
            room.gravediggerTarget = victim;
            // Wild Child hero death check
            for (const player of Object.values(room.players)) {
                if (((_f = player.role) === null || _f === void 0 ? void 0 : _f.id) === 'wild_child' && player.wildChildHeroId === victim.id && player.isAlive) {
                    const wolfRole = roles_1.ROLES.find(r => r.id === 'werewolf');
                    if (wolfRole) {
                        player.role = { ...wolfRole };
                        room.logs.push(`[เด็กป่า] ฮีโร่ของเด็กป่า (${victim.name}) ถูกชาวบ้านโหวตแขวนคอ! ${player.name} เจ็บปวดทรมานและกลายร่างเป็นหมาป่าเพื่อแก้แค้น 🐺`);
                    }
                }
            }
            // Doppelganger target death check
            for (const player of Object.values(room.players)) {
                if (((_g = player.role) === null || _g === void 0 ? void 0 : _g.id) === 'doppelganger' && player.doppelgangerTargetId === victim.id && player.isAlive) {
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
    const winner = (0, gameEngine_1.checkWinConditions)(room);
    if (winner) {
        room.winner = winner;
        room.status = 'game_over';
        room.logs.push(`=== จบเกม! === \n${winner.messageTh}`);
        return true;
    }
    advanceToNight(room);
    return true;
}
function advanceToNight(room) {
    // Clear voter details
    room.votes = {};
    room.spellcasterTargetId = null;
    // Increment night counter
    room.nightCount++;
    // Re-build night timeline
    room.nightTimeline = (0, gameEngine_1.buildNightTimeline)(room.players, room.nightCount);
    room.status = 'night';
    room.phaseIndex = 0;
    room.logs.push(`=== ค่ำคืนที่ ${room.nightCount} เริ่มต้นขึ้นแล้ว ===`);
    room.logs.push('กรุณาหลับตาทุกคน...');
    (0, gameEngine_1.processBotsNightActions)(room);
}
function modKillPlayer(roomId, playerId) {
    var _a, _b;
    const room = getRoom(roomId);
    if (!room)
        return false;
    const player = room.players[playerId];
    if (!player || !player.isAlive)
        return false;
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
        if (((_a = p.role) === null || _a === void 0 ? void 0 : _a.id) === 'wild_child' && p.wildChildHeroId === playerId && p.isAlive) {
            const wolfRole = roles_1.ROLES.find(r => r.id === 'werewolf');
            if (wolfRole) {
                p.role = { ...wolfRole };
                room.logs.push(`[เด็กป่า] ฮีโร่ของเด็กป่า (${player.name}) ถูกผู้ดูแลประหารชีวิต! ${p.name} จึงกลายร่างเป็นหมาป่า 🐺`);
            }
        }
    }
    // Doppelganger target death check
    for (const p of Object.values(room.players)) {
        if (((_b = p.role) === null || _b === void 0 ? void 0 : _b.id) === 'doppelganger' && p.doppelgangerTargetId === playerId && p.isAlive) {
            const targetPlayer = room.players[playerId];
            if (targetPlayer && targetPlayer.role) {
                p.role = { ...targetPlayer.role };
                room.logs.push(`[ร่างทรงฝาแฝด] เป้าหมายเลียนแบบ (${targetPlayer.name}) ถูกผู้ดูแลประหารชีวิต! ${p.name} สืบทอดบทบาทเป็น ${p.role.nameTh} ทันที 👥`);
            }
        }
    }
    // Check win conditions
    const winner = (0, gameEngine_1.checkWinConditions)(room);
    if (winner) {
        room.winner = winner;
        room.status = 'game_over';
        room.logs.push(`=== จบเกม! === \n${winner.messageTh}`);
    }
    return true;
}
function modRevivePlayer(roomId, playerId) {
    const room = getRoom(roomId);
    if (!room)
        return false;
    const player = room.players[playerId];
    if (!player || player.isAlive)
        return false;
    player.isAlive = true;
    room.logs.push(`[ผู้ดูแล] ทำการชุบชีวิต ${player.name}`);
    // If game was over, resume it
    if (room.status === 'game_over') {
        room.winner = null;
        room.status = 'day_discussion';
        room.logs.push(`[ผู้ดูแล] ทำการดำเนินเกมต่อจากสถานะสิ้นสุดเกม`);
    }
    return true;
}
function modMutePlayer(roomId, playerId) {
    const room = getRoom(roomId);
    if (!room)
        return false;
    const player = room.players[playerId];
    if (!player)
        return false;
    player.isMuted = !player.isMuted;
    if (player.isMuted) {
        room.logs.push(`[ผู้ดูแล] ทำการสั่งใบ้ ${player.name}`);
    }
    else {
        room.logs.push(`[ผู้ดูแล] ยกเลิกการสั่งใบ้ ${player.name}`);
    }
    return true;
}
