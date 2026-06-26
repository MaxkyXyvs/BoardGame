"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.broadcastRoomUpdate = broadcastRoomUpdate;
exports.registerSocketHandlers = registerSocketHandlers;
const wwRoomManager = __importStar(require("../../application/repositories/InMemoryRoomRepository"));
const ekRoomManager = __importStar(require("../../domain/exploding-kittens/roomManager"));
const ekGameEngine = __importStar(require("../../domain/exploding-kittens/gameEngine"));
const filterState_1 = require("../security/filterState");
const gameEngine_1 = require("../../domain/services/gameEngine");
const dalmutiRoomManager = __importStar(require("../../domain/dalmuti/roomManager"));
const dalmutiGameEngine = __importStar(require("../../domain/dalmuti/gameEngine"));
const tienlenRoomManager = __importStar(require("../../domain/tienlen/roomManager"));
const tienlenGameEngine = __importStar(require("../../domain/tienlen/gameEngine"));
const activeBotTimers = {};
const hostMigrationTimers = {};
function broadcastRoomUpdate(io, room) {
    var _a, _b, _c;
    if ('gameType' in room) {
        if (room.gameType === 'exploding_kittens') {
            const ekRoom = room;
            ekRoomManager.saveToRedis(ekRoom.id).catch(err => console.error('Redis save error (EK):', err));
            for (const socketId of Object.keys(ekRoom.players)) {
                const filteredState = ekRoomManager.filterStateForPlayer(ekRoom, socketId);
                io.to(socketId).emit('room_update', filteredState);
            }
            const hostState = ekRoomManager.filterStateForPlayer(ekRoom, ekRoom.hostId);
            io.to(ekRoom.hostId).emit('room_update', hostState);
            // Check and schedule bot actions
            const roomId = ekRoom.id;
            const currentPid = ekRoom.phase === 'PLAYING'
                ? ekRoom.playerOrder[ekRoom.currentPlayerIndex]
                : ekRoom.phase === 'WAITING_FOR_DEFUSE'
                    ? ekRoom.defusingPlayerId
                    : ekRoom.phase === 'WAITING_FOR_FAVOR'
                        ? ekRoom.favorTargetId
                        : null;
            const isBotTurn = (currentPid === null || currentPid === void 0 ? void 0 : currentPid.startsWith('bot_')) || (ekRoom.phase === 'WAITING_FOR_NOPE' && Object.values(ekRoom.players).some(p => p.id.startsWith('bot_') && p.isAlive));
            if (isBotTurn && !activeBotTimers[roomId] && ekRoom.phase !== 'GAME_OVER') {
                activeBotTimers[roomId] = true;
                setTimeout(() => {
                    activeBotTimers[roomId] = false;
                    const currentRoom = ekRoomManager.getRoom(roomId);
                    if (currentRoom) {
                        ekGameEngine.processEKBotAction(currentRoom, () => {
                            broadcastRoomUpdate(io, currentRoom);
                        });
                    }
                }, 1800);
            }
        }
        else if (room.gameType === 'dalmuti') {
            const dalmutiRoom = room;
            dalmutiRoomManager.saveToRedis(dalmutiRoom.id).catch(err => console.error('Redis save error (Dalmuti):', err));
            for (const socketId of Object.keys(dalmutiRoom.players)) {
                const filteredState = dalmutiRoomManager.filterStateForPlayer(dalmutiRoom, socketId);
                io.to(socketId).emit('room_update', filteredState);
            }
            if (!dalmutiRoom.players[dalmutiRoom.hostId]) {
                const hostState = dalmutiRoomManager.filterStateForPlayer(dalmutiRoom, dalmutiRoom.hostId);
                io.to(dalmutiRoom.hostId).emit('room_update', hostState);
            }
            // Check and schedule bot actions
            const roomId = dalmutiRoom.id;
            const currentPid = dalmutiRoom.phase === 'PLAYING'
                ? dalmutiRoom.playerOrder[dalmutiRoom.currentPlayerIndex]
                : dalmutiRoom.phase === 'TAXATION'
                    ? (((_a = dalmutiRoom.playerOrder[0]) === null || _a === void 0 ? void 0 : _a.startsWith('bot_')) || ((_b = dalmutiRoom.playerOrder[1]) === null || _b === void 0 ? void 0 : _b.startsWith('bot_')) || ((_c = dalmutiRoom.playerOrder[dalmutiRoom.playerOrder.length - 1]) === null || _c === void 0 ? void 0 : _c.startsWith('bot_')))
                        ? 'taxation_bot'
                        : null
                    : null;
            const isBotTurn = currentPid && (currentPid === 'taxation_bot' || currentPid.startsWith('bot_'));
            if (isBotTurn && !activeBotTimers[roomId] && dalmutiRoom.phase !== 'GAME_OVER') {
                activeBotTimers[roomId] = true;
                setTimeout(() => {
                    activeBotTimers[roomId] = false;
                    const currentRoom = dalmutiRoomManager.getRoom(roomId);
                    if (currentRoom) {
                        dalmutiGameEngine.processDalmutiBotAction(currentRoom, () => {
                            broadcastRoomUpdate(io, currentRoom);
                        });
                    }
                }, 1800);
            }
        }
        else if (room.gameType === 'tienlen') {
            const tienlenRoom = room;
            tienlenRoomManager.saveToRedis(tienlenRoom.id).catch(err => console.error('Redis save error (TienLen):', err));
            for (const socketId of Object.keys(tienlenRoom.players)) {
                const filteredState = tienlenRoomManager.filterStateForPlayer(tienlenRoom, socketId);
                io.to(socketId).emit('room_update', filteredState);
            }
            if (!tienlenRoom.players[tienlenRoom.hostId]) {
                const hostState = tienlenRoomManager.filterStateForPlayer(tienlenRoom, tienlenRoom.hostId);
                io.to(tienlenRoom.hostId).emit('room_update', hostState);
            }
            // Check and schedule bot actions
            const roomId = tienlenRoom.id;
            const currentPid = tienlenRoom.phase === 'PLAYING'
                ? tienlenRoom.playerOrder[tienlenRoom.currentPlayerIndex]
                : null;
            const isBotTurn = currentPid && currentPid.startsWith('bot_');
            if (isBotTurn && !activeBotTimers[roomId] && tienlenRoom.phase !== 'GAME_OVER') {
                activeBotTimers[roomId] = true;
                setTimeout(() => {
                    activeBotTimers[roomId] = false;
                    const currentRoom = tienlenRoomManager.getRoom(roomId);
                    if (currentRoom) {
                        tienlenGameEngine.processTienLenBotAction(currentRoom, () => {
                            broadcastRoomUpdate(io, currentRoom);
                        });
                    }
                }, 2000);
            }
        }
    }
    else {
        const wwRoom = room;
        wwRoomManager.saveToRedis(wwRoom.id).catch(err => console.error('Redis save error (WW):', err));
        for (const socketId of Object.keys(wwRoom.players)) {
            const filteredState = (0, filterState_1.filterStateForPlayer)(wwRoom, socketId);
            io.to(socketId).emit('room_update', filteredState);
        }
        const hostState = (0, filterState_1.filterStateForPlayer)(wwRoom, wwRoom.hostId);
        io.to(wwRoom.hostId).emit('room_update', hostState);
    }
}
function registerSocketHandlers(io, socket) {
    // 1. Create Room (Host)
    socket.on('create_room', ({ gameType, name } = {}) => {
        gameType = gameType || 'werewolf';
        let room;
        if (gameType === 'exploding_kittens') {
            room = ekRoomManager.createRoom(socket.id);
            if (name) {
                ekRoomManager.joinRoom(room.id, socket.id, name);
            }
        }
        else if (gameType === 'dalmuti') {
            room = dalmutiRoomManager.createRoom(socket.id);
            if (name) {
                dalmutiRoomManager.joinRoom(room.id, socket.id, name);
            }
        }
        else if (gameType === 'tienlen') {
            room = tienlenRoomManager.createRoom(socket.id);
            if (name) {
                tienlenRoomManager.joinRoom(room.id, socket.id, name);
            }
        }
        else {
            room = wwRoomManager.createRoom(socket.id);
        }
        socket.join(room.id);
        socket.emit('room_created', { roomId: room.id, gameType });
        broadcastRoomUpdate(io, room);
    });
    // 2. Join Room (Player)
    socket.on('join_room', async ({ roomId, name }) => {
        const formattedId = roomId.toUpperCase();
        let room = wwRoomManager.getRoom(formattedId);
        let gameType = 'werewolf';
        if (!room) {
            room = ekRoomManager.getRoom(formattedId);
            if (room)
                gameType = 'exploding_kittens';
        }
        if (!room) {
            room = dalmutiRoomManager.getRoom(formattedId);
            if (room)
                gameType = 'dalmuti';
        }
        if (!room) {
            room = tienlenRoomManager.getRoom(formattedId);
            if (room)
                gameType = 'tienlen';
        }
        // Try loading from Redis if not found in RAM
        if (!room) {
            const wwRestored = await wwRoomManager.loadFromRedis(formattedId);
            if (wwRestored) {
                room = wwRoomManager.getRoom(formattedId);
                gameType = 'werewolf';
            }
        }
        if (!room) {
            const ekRestored = await ekRoomManager.loadFromRedis(formattedId);
            if (ekRestored) {
                room = ekRoomManager.getRoom(formattedId);
                gameType = 'exploding_kittens';
            }
        }
        if (!room) {
            const dalmutiRestored = await dalmutiRoomManager.loadFromRedis(formattedId);
            if (dalmutiRestored) {
                room = dalmutiRoomManager.getRoom(formattedId);
                gameType = 'dalmuti';
            }
        }
        if (!room) {
            const tienlenRestored = await tienlenRoomManager.loadFromRedis(formattedId);
            if (tienlenRestored) {
                room = tienlenRoomManager.getRoom(formattedId);
                gameType = 'tienlen';
            }
        }
        console.log(`[join_room] socket=${socket.id}, roomId=${formattedId}, name=${name}, roomExists=${!!room}, gameType=${gameType}`);
        if (name === 'ผู้ดำเนินรายการ') {
            if (room) {
                room.hostId = socket.id;
                socket.join(formattedId);
                socket.emit('join_success', formattedId);
                if (hostMigrationTimers[formattedId]) {
                    clearTimeout(hostMigrationTimers[formattedId]);
                    delete hostMigrationTimers[formattedId];
                    room.logs.push(`⚡ ผู้ดำเนินรายการเชื่อมต่อกลับเข้ามาแล้ว ยกเลิกการโอนสิทธิ์`);
                    console.log(`[Host Migration] Cancelled host migration for room ${formattedId} because moderator reconnected.`);
                }
                broadcastRoomUpdate(io, room);
            }
            else {
                socket.emit('join_error', 'ไม่พบห้องนี้ หรือห้องถูกลบไปแล้ว');
            }
            return;
        }
        let success = false;
        if (gameType === 'exploding_kittens') {
            success = ekRoomManager.joinRoom(formattedId, socket.id, name);
        }
        else if (gameType === 'dalmuti') {
            success = dalmutiRoomManager.joinRoom(formattedId, socket.id, name);
        }
        else if (gameType === 'tienlen') {
            success = tienlenRoomManager.joinRoom(formattedId, socket.id, name);
        }
        else {
            success = wwRoomManager.joinRoom(formattedId, socket.id, name);
        }
        console.log(`[join_room] joinRoom result: ${success}`);
        if (success) {
            socket.join(formattedId);
            socket.emit('join_success', { roomId: formattedId, gameType });
            room = gameType === 'exploding_kittens'
                ? ekRoomManager.getRoom(formattedId)
                : gameType === 'dalmuti'
                    ? dalmutiRoomManager.getRoom(formattedId)
                    : gameType === 'tienlen'
                        ? tienlenRoomManager.getRoom(formattedId)
                        : wwRoomManager.getRoom(formattedId);
            if (room) {
                // Cancel host migration if host reconnected
                if (room.hostId === socket.id && hostMigrationTimers[formattedId]) {
                    clearTimeout(hostMigrationTimers[formattedId]);
                    delete hostMigrationTimers[formattedId];
                    room.logs.push(`⚡ หัวหน้าห้องเชื่อมต่อกลับเข้ามาแล้ว ยกเลิกการโอนสิทธิ์`);
                    console.log(`[Host Migration] Cancelled host migration for room ${formattedId} because host reconnected.`);
                }
                broadcastRoomUpdate(io, room);
            }
        }
        else {
            const reason = !room
                ? 'ไม่พบห้องนี้'
                : room.status && room.status !== 'lobby'
                    ? 'เกมเริ่มไปแล้ว ไม่สามารถเข้าร่วมได้'
                    : room.phase && room.phase !== 'LOBBY'
                        ? 'เกมเริ่มไปแล้ว ไม่สามารถเข้าร่วมได้'
                        : room.phase && room.phase !== 'LOBBY'
                            ? 'เกมเริ่มไปแล้ว ไม่สามารถเข้าร่วมได้'
                            : 'ไม่สามารถเข้าร่วมห้องได้';
            console.log(`[join_room] Failed: ${reason}`);
            socket.emit('join_error', reason);
        }
    });
    // 3. Update Roles (Host in Lobby) - WW Only
    socket.on('update_roles', ({ roomId, roles }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId) {
            wwRoomManager.updateSelectedRoles(roomId, roles);
            broadcastRoomUpdate(io, room);
        }
    });
    // 4. Start Game (Host)
    socket.on('start_game', ({ roomId }) => {
        let room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId) {
            const success = wwRoomManager.startGame(roomId);
            if (success) {
                broadcastRoomUpdate(io, room);
            }
            else {
                socket.emit('game_error', 'จำนวนผู้เล่นไม่เพียงพอ หรือสัดส่วนบทบาทไม่ถูกต้อง');
            }
            return;
        }
        room = ekRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId) {
            const success = ekGameEngine.startGame(room);
            if (success) {
                broadcastRoomUpdate(io, room);
            }
            else {
                socket.emit('game_error', 'ผู้เล่นต้องอยู่ระหว่าง 2-5 คน');
            }
            return;
        }
        room = dalmutiRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId) {
            const success = dalmutiGameEngine.startGame(room);
            if (success) {
                broadcastRoomUpdate(io, room);
            }
            else {
                socket.emit('game_error', 'ผู้เล่นต้องอยู่ระหว่าง 4-8 คน');
            }
            return;
        }
        room = tienlenRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId) {
            const success = tienlenGameEngine.startGame(room);
            if (success) {
                broadcastRoomUpdate(io, room);
            }
            else {
                socket.emit('game_error', 'ผู้เล่นต้องอยู่ระหว่าง 2-4 คน');
            }
        }
    });
    // 5. Submit Night Action (Player) - WW Only
    socket.on('submit_night_action', ({ roomId, roleId, targetId1, targetId2 }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && room.status === 'night') {
            const result = wwRoomManager.submitNightAction(roomId, roleId, targetId1, targetId2);
            if (result.success) {
                // Tell client action is received
                socket.emit('night_action_submitted');
                if (result.feedback) {
                    socket.emit('night_action_feedback', result.feedback);
                }
                // Update host with latest night selections
                broadcastRoomUpdate(io, room);
            }
        }
    });
    // 6. Next Phase / Advance Night (Host) - WW Only
    socket.on('next_night_phase', ({ roomId }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.status === 'night') {
            wwRoomManager.advanceNightPhase(roomId);
            broadcastRoomUpdate(io, room);
        }
    });
    socket.on('start_first_night', ({ roomId }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.status === 'role_reveal') {
            wwRoomManager.startFirstNight(roomId);
            broadcastRoomUpdate(io, room);
        }
    });
    // 7. Start Discussion (Host) - WW Only
    socket.on('start_discussion', ({ roomId }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.status === 'day_intro') {
            room.status = 'day_discussion';
            room.discussionEndsAt = Date.now() + 60000; // 60 seconds
            room.logs.push('เริ่มช่วงเวลาปรึกษาหารือกลางวันเพื่อจับตัวหมาป่า');
            broadcastRoomUpdate(io, room);
        }
    });
    // 8. Start Voting (Host) - WW Only
    socket.on('start_voting', ({ roomId }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.status === 'day_discussion') {
            room.status = 'day_voting';
            room.votes = {};
            room.logs.push('เปิดโหวตแขวนคอผู้ต้องสงสัยกลางวัน');
            (0, gameEngine_1.processBotsDayVotes)(room);
            broadcastRoomUpdate(io, room);
        }
    });
    // 9. Submit Vote (Player during Day Voting) - WW Only
    socket.on('submit_vote', ({ roomId, targetId }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && room.status === 'day_voting') {
            const success = wwRoomManager.submitVote(roomId, socket.id, targetId);
            if (success) {
                socket.emit('vote_submitted');
                broadcastRoomUpdate(io, room);
            }
        }
    });
    // 10. End Voting (Host) - WW Only
    socket.on('end_voting', ({ roomId }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.status === 'day_voting') {
            wwRoomManager.resolveDayVotes(roomId);
            broadcastRoomUpdate(io, room);
        }
    });
    // 11. Reset Game (Host)
    socket.on('reset_game', ({ roomId }) => {
        // Werewolf
        const wwRoom = wwRoomManager.getRoom(roomId);
        if (wwRoom && socket.id === wwRoom.hostId) {
            wwRoom.status = 'lobby';
            wwRoom.logs = ['ผู้ดูแลสั่งรีเซ็ตห้องกลับสู่หน้าล็อบบี้'];
            wwRoom.nightActions = {};
            wwRoom.votes = {};
            wwRoom.winner = null;
            wwRoom.cupidUsed = false;
            wwRoom.witchSaveUsed = false;
            wwRoom.witchPoisonUsed = false;
            wwRoom.bodyguardLastTargetId = null;
            for (const player of Object.values(wwRoom.players)) {
                player.role = null;
                player.isAlive = true;
                player.isHypnotized = false;
                player.isCult = false;
                player.loverId = null;
                player.isSilverBullet = false;
                player.isMuted = false;
                player.diseasedActive = false;
                player.toughGuyBitten = false;
                player.toughGuyBiteNight = null;
                player.isReady = false;
            }
            broadcastRoomUpdate(io, wwRoom);
            return;
        }
        // Exploding Kittens
        const ekRoom = ekRoomManager.getRoom(roomId);
        if (ekRoom && socket.id === ekRoom.hostId) {
            ekRoomManager.resetRoom(ekRoom);
            broadcastRoomUpdate(io, ekRoom);
            return;
        }
        // Dalmuti
        const dalmutiRoom = dalmutiRoomManager.getRoom(roomId);
        if (dalmutiRoom && socket.id === dalmutiRoom.hostId) {
            dalmutiRoomManager.resetRoom(dalmutiRoom);
            broadcastRoomUpdate(io, dalmutiRoom);
            return;
        }
        // Tien Len
        const tienlenRoom = tienlenRoomManager.getRoom(roomId);
        if (tienlenRoom && socket.id === tienlenRoom.hostId) {
            tienlenRoomManager.resetRoom(tienlenRoom);
            broadcastRoomUpdate(io, tienlenRoom);
            return;
        }
    });
    // 12. Add Bot for testing (Host) - Supported for all games
    socket.on('add_bot', ({ roomId }) => {
        // 12.1 Werewolf
        let room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.status === 'lobby') {
            const botCount = Object.values(room.players).filter((p) => p.id.startsWith('bot_')).length;
            const botId = `bot_${Date.now()}_${botCount}`;
            const botName = `🤖 บอททดสอบ ${botCount + 1}`;
            wwRoomManager.joinRoom(roomId, botId, botName);
            broadcastRoomUpdate(io, room);
            return;
        }
        // 12.2 Exploding Kittens
        room = ekRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
            const botCount = Object.values(room.players).filter((p) => p.id.startsWith('bot_')).length;
            const botId = `bot_${Date.now()}_${botCount}`;
            const botName = `🤖 บอทแมว ${botCount + 1}`;
            ekRoomManager.joinRoom(roomId, botId, botName);
            broadcastRoomUpdate(io, room);
            return;
        }
        // 12.3 Dalmuti
        room = dalmutiRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
            const botCount = Object.values(room.players).filter((p) => p.id.startsWith('bot_')).length;
            const botId = `bot_${Date.now()}_${botCount}`;
            const botName = `🤖 บอทคนขยัน ${botCount + 1}`;
            dalmutiRoomManager.joinRoom(roomId, botId, botName);
            broadcastRoomUpdate(io, room);
            return;
        }
        // 12.4 Tien Len
        room = tienlenRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
            const botCount = Object.values(room.players).filter((p) => p.id.startsWith('bot_')).length;
            const botId = `bot_${Date.now()}_${botCount}`;
            const botName = `🤖 บอทสิบสาม ${botCount + 1}`;
            tienlenRoomManager.joinRoom(roomId, botId, botName);
            broadcastRoomUpdate(io, room);
            return;
        }
    });
    socket.on('kick_player', ({ roomId, playerId }) => {
        let room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.status === 'lobby') {
            wwRoomManager.leaveRoom(roomId, playerId);
            broadcastRoomUpdate(io, room);
            return;
        }
        room = ekRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
            ekRoomManager.leaveRoom(roomId, playerId);
            broadcastRoomUpdate(io, room);
            return;
        }
        room = dalmutiRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
            dalmutiRoomManager.leaveRoom(roomId, playerId);
            broadcastRoomUpdate(io, room);
            return;
        }
        room = tienlenRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
            tienlenRoomManager.leaveRoom(roomId, playerId);
            broadcastRoomUpdate(io, room);
        }
    });
    // 12.5. Moderator overrides - WW Only
    socket.on('mod_kill_player', ({ roomId, playerId }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId) {
            wwRoomManager.modKillPlayer(roomId, playerId);
            broadcastRoomUpdate(io, room);
        }
    });
    socket.on('mod_revive_player', ({ roomId, playerId }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId) {
            wwRoomManager.modRevivePlayer(roomId, playerId);
            broadcastRoomUpdate(io, room);
        }
    });
    socket.on('mod_mute_player', ({ roomId, playerId }) => {
        const room = wwRoomManager.getRoom(roomId);
        if (room && socket.id === room.hostId) {
            wwRoomManager.modMutePlayer(roomId, playerId);
            broadcastRoomUpdate(io, room);
        }
    });
    // --- Exploding Kittens Specific Handlers ---
    socket.on('ek_draw_card', ({ roomId }) => {
        const room = ekRoomManager.getRoom(roomId);
        if (room) {
            const success = ekGameEngine.drawCard(room, socket.id);
            if (success)
                broadcastRoomUpdate(io, room);
        }
    });
    socket.on('ek_play_card', ({ roomId, cardIds, targetId }) => {
        var _a;
        const room = ekRoomManager.getRoom(roomId);
        if (room) {
            const success = ekGameEngine.playCard(room, socket.id, cardIds, targetId);
            if (success) {
                broadcastRoomUpdate(io, room);
                // Setup timeout for nope if it's waiting
                if (room.phase === 'WAITING_FOR_NOPE') {
                    const actionId = (_a = room.pendingAction) === null || _a === void 0 ? void 0 : _a.id;
                    setTimeout(() => {
                        var _a;
                        const currentRoom = ekRoomManager.getRoom(roomId);
                        if (currentRoom && currentRoom.phase === 'WAITING_FOR_NOPE' && ((_a = currentRoom.pendingAction) === null || _a === void 0 ? void 0 : _a.id) === actionId) {
                            // Only resolve if current time has passed the nopeTimeoutAt
                            if (Date.now() >= (currentRoom.nopeTimeoutAt || 0) - 50) {
                                ekGameEngine.resolvePendingAction(currentRoom);
                                broadcastRoomUpdate(io, currentRoom); // triggers bot chain if bot's turn next
                            }
                        }
                    }, 3200); // 3.2 seconds window for NOPE (slightly after nopeTimeoutAt)
                }
            }
        }
    });
    socket.on('ek_nope', ({ roomId, cardId }) => {
        var _a;
        const room = ekRoomManager.getRoom(roomId);
        if (room) {
            const success = ekGameEngine.playNope(room, socket.id, cardId);
            if (success) {
                broadcastRoomUpdate(io, room);
                // Schedule new timeout to check if it should resolve after extension
                const actionId = (_a = room.pendingAction) === null || _a === void 0 ? void 0 : _a.id;
                setTimeout(() => {
                    var _a;
                    const currentRoom = ekRoomManager.getRoom(roomId);
                    if (currentRoom && currentRoom.phase === 'WAITING_FOR_NOPE' && ((_a = currentRoom.pendingAction) === null || _a === void 0 ? void 0 : _a.id) === actionId) {
                        // Only resolve if current time has passed the nopeTimeoutAt
                        if (Date.now() >= (currentRoom.nopeTimeoutAt || 0) - 50) {
                            ekGameEngine.resolvePendingAction(currentRoom);
                            broadcastRoomUpdate(io, currentRoom); // triggers bot chain if bot's turn next
                        }
                    }
                }, 3200);
            }
        }
    });
    socket.on('ek_defuse_kitten', ({ roomId, insertIndex }) => {
        const room = ekRoomManager.getRoom(roomId);
        if (room) {
            const success = ekGameEngine.defuseKitten(room, socket.id, insertIndex);
            if (success)
                broadcastRoomUpdate(io, room);
        }
    });
    socket.on('ek_give_favor', ({ roomId, cardId }) => {
        const room = ekRoomManager.getRoom(roomId);
        if (room) {
            const success = ekGameEngine.giveFavor(room, socket.id, cardId);
            if (success)
                broadcastRoomUpdate(io, room);
        }
    });
    // --- Dalmuti Specific Handlers ---
    socket.on('dalmuti_play_cards', ({ roomId, cardIds }) => {
        const room = dalmutiRoomManager.getRoom(roomId);
        if (room) {
            const success = dalmutiGameEngine.playCards(room, socket.id, cardIds);
            if (success) {
                broadcastRoomUpdate(io, room);
            }
            else {
                // Notify client the play was rejected so it can unlock and restore the card
                socket.emit('dalmuti_play_rejected');
            }
        }
    });
    socket.on('dalmuti_pass', ({ roomId }) => {
        const room = dalmutiRoomManager.getRoom(roomId);
        if (room) {
            const success = dalmutiGameEngine.passTurn(room, socket.id);
            if (success) {
                broadcastRoomUpdate(io, room);
            }
            else {
                socket.emit('dalmuti_play_rejected');
            }
        }
    });
    socket.on('dalmuti_revolution', ({ roomId, useJesters }) => {
        const room = dalmutiRoomManager.getRoom(roomId);
        if (room) {
            const success = dalmutiGameEngine.callRevolution(room, socket.id, useJesters);
            if (success)
                broadcastRoomUpdate(io, room);
        }
    });
    socket.on('dalmuti_submit_taxes', ({ roomId }) => {
        // Client telling server to auto-submit taxes (usually called automatically, but good to have)
        const room = dalmutiRoomManager.getRoom(roomId);
        if (room) {
            dalmutiGameEngine.submitTaxes(room);
            broadcastRoomUpdate(io, room);
        }
    });
    socket.on('dalmuti_return_taxes', ({ roomId, cardIds }) => {
        const room = dalmutiRoomManager.getRoom(roomId);
        if (room) {
            const success = dalmutiGameEngine.returnTaxes(room, socket.id, cardIds);
            if (success) {
                broadcastRoomUpdate(io, room);
            }
            else {
                socket.emit('dalmuti_play_rejected');
            }
        }
    });
    // --- Tien Len Specific Handlers ---
    socket.on('tienlen_play_cards', ({ roomId, cardIds }) => {
        const room = tienlenRoomManager.getRoom(roomId);
        if (room) {
            const res = tienlenGameEngine.playCards(room, socket.id, cardIds);
            if (res.success) {
                broadcastRoomUpdate(io, room);
            }
            else {
                socket.emit('game_error', res.error || 'ไม่สามารถลงไพ่ได้');
            }
        }
    });
    socket.on('tienlen_pass', ({ roomId }) => {
        const room = tienlenRoomManager.getRoom(roomId);
        if (room) {
            const success = tienlenGameEngine.passTurn(room, socket.id);
            if (success) {
                broadcastRoomUpdate(io, room);
            }
        }
    });
    socket.on('tienlen_cut', ({ roomId, cardIds }) => {
        const room = tienlenRoomManager.getRoom(roomId);
        if (room) {
            const res = tienlenGameEngine.cutBomb(room, socket.id, cardIds);
            if (res.success) {
                broadcastRoomUpdate(io, room);
            }
            else {
                socket.emit('game_error', res.error || 'ไม่สามารถบอมบ์ตัดได้');
            }
        }
    });
    // 13. Handle Disconnection & Host Migration
    socket.on('disconnect', () => {
        const socketId = socket.id;
        console.log(`[disconnect] socketId=${socketId}`);
        const triggerHostMigration = (room, gameType) => {
            const roomId = room.id;
            if (hostMigrationTimers[roomId]) {
                clearTimeout(hostMigrationTimers[roomId]);
            }
            hostMigrationTimers[roomId] = setTimeout(() => {
                delete hostMigrationTimers[roomId];
                let currentRoom;
                if (gameType === 'werewolf')
                    currentRoom = wwRoomManager.getRoom(roomId);
                else if (gameType === 'exploding_kittens')
                    currentRoom = ekRoomManager.getRoom(roomId);
                else if (gameType === 'dalmuti')
                    currentRoom = dalmutiRoomManager.getRoom(roomId);
                else if (gameType === 'tienlen')
                    currentRoom = tienlenRoomManager.getRoom(roomId);
                if (currentRoom && currentRoom.hostId === socketId) {
                    // Find first active connected player
                    const nextHost = Object.values(currentRoom.players).find((p) => p.isConnected && !p.id.startsWith('bot_'));
                    if (nextHost) {
                        currentRoom.hostId = nextHost.id;
                        currentRoom.logs.push(`👑 หัวหน้าห้องขาดการเชื่อมต่อ สิทธิ์หัวหน้าห้องถูกโอนไปให้ ${nextHost.name}`);
                        broadcastRoomUpdate(io, currentRoom);
                    }
                }
            }, 15000); // 15 seconds
        };
        // Werewolf
        if (wwRoomManager.rooms) {
            for (const room of Object.values(wwRoomManager.rooms)) {
                if (room.players[socketId]) {
                    room.players[socketId].isConnected = false;
                }
                if (room.hostId === socketId) {
                    triggerHostMigration(room, 'werewolf');
                }
            }
        }
        // Exploding Kittens
        if (ekRoomManager.ekRooms) {
            for (const room of Object.values(ekRoomManager.ekRooms)) {
                const player = room.players[socketId];
                if (player) {
                    player.isConnected = false;
                    room.logs.push(`${player.name} ขาดการเชื่อมต่อ`);
                    broadcastRoomUpdate(io, room);
                }
                if (room.hostId === socketId) {
                    triggerHostMigration(room, 'exploding_kittens');
                }
            }
        }
        // Dalmuti
        if (dalmutiRoomManager.dalmutiRooms) {
            for (const room of Object.values(dalmutiRoomManager.dalmutiRooms)) {
                const player = room.players[socketId];
                if (player) {
                    player.isConnected = false;
                    room.logs.push(`${player.name} ขาดการเชื่อมต่อ`);
                    broadcastRoomUpdate(io, room);
                }
                if (room.hostId === socketId) {
                    triggerHostMigration(room, 'dalmuti');
                }
            }
        }
        // Tien Len
        if (tienlenRoomManager.rooms) {
            for (const room of Object.values(tienlenRoomManager.rooms)) {
                const player = room.players[socketId];
                if (player) {
                    player.isConnected = false;
                    room.logs.push(`${player.name} ขาดการเชื่อมต่อ`);
                    broadcastRoomUpdate(io, room);
                }
                if (room.hostId === socketId) {
                    triggerHostMigration(room, 'tienlen');
                }
            }
        }
    });
}
