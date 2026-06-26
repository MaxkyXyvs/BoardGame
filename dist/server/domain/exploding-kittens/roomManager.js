"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ekRooms = void 0;
exports.saveToRedis = saveToRedis;
exports.loadFromRedis = loadFromRedis;
exports.createRoom = createRoom;
exports.getRoom = getRoom;
exports.joinRoom = joinRoom;
exports.leaveRoom = leaveRoom;
exports.resetRoom = resetRoom;
exports.filterStateForPlayer = filterStateForPlayer;
const redisClient_1 = require("../../infrastructure/redisClient");
// In-memory store for Exploding Kittens rooms
exports.ekRooms = {};
async function saveToRedis(roomId) {
    if (!redisClient_1.redis)
        return;
    const room = exports.ekRooms[roomId];
    if (room) {
        try {
            await redisClient_1.redis.set(`ek_room:${roomId}`, JSON.stringify(room), 'EX', 86400); // 24h TTL
        }
        catch (err) {
            console.error(`Error saving Exploding Kittens room ${roomId} to Redis:`, err);
        }
    }
}
async function loadFromRedis(roomId) {
    if (!redisClient_1.redis)
        return false;
    try {
        const data = await redisClient_1.redis.get(`ek_room:${roomId}`);
        if (data) {
            exports.ekRooms[roomId] = JSON.parse(data);
            return true;
        }
    }
    catch (err) {
        console.error(`Error loading Exploding Kittens room ${roomId} from Redis:`, err);
    }
    return false;
}
function remapPlayerId(room, oldId, newId) {
    if (room.hostId === oldId)
        room.hostId = newId;
    if (room.defusingPlayerId === oldId)
        room.defusingPlayerId = newId;
    if (room.favorTargetId === oldId)
        room.favorTargetId = newId;
    if (room.favorRequesterId === oldId)
        room.favorRequesterId = newId;
    if (room.pendingAction && room.pendingAction.playerId === oldId) {
        room.pendingAction.playerId = newId;
    }
    if (room.pendingAction && room.pendingAction.targetId === oldId) {
        room.pendingAction.targetId = newId;
    }
    if (room.players[oldId]) {
        const player = room.players[oldId];
        player.id = newId;
        room.players[newId] = player;
        delete room.players[oldId];
    }
    room.playerOrder = room.playerOrder.map(id => id === oldId ? newId : id);
}
function createRoom(hostId) {
    const roomId = generateRoomId();
    const newRoom = {
        id: roomId,
        gameType: 'exploding_kittens',
        hostId,
        players: {},
        playerOrder: [],
        currentPlayerIndex: 0,
        deck: [],
        discardPile: [],
        phase: 'LOBBY',
        logs: ['ห้องถูกสร้างแล้ว'],
        turnsRemaining: 0,
        pendingAction: null,
        nopeCount: 0,
        nopeTimeoutAt: null,
        defusingPlayerId: null,
        drawnKitten: null,
        favorTargetId: null,
        favorRequesterId: null,
        winnerId: null,
    };
    exports.ekRooms[roomId] = newRoom;
    return newRoom;
}
function getRoom(roomId) {
    return exports.ekRooms[roomId];
}
function joinRoom(roomId, playerId, playerName) {
    const room = exports.ekRooms[roomId];
    if (!room)
        return false;
    // Check if player with same name already exists (reconnection)
    const existingPlayer = Object.values(room.players).find(p => p.name === playerName);
    if (existingPlayer) {
        const oldId = existingPlayer.id;
        if (oldId !== playerId) {
            remapPlayerId(room, oldId, playerId);
        }
        existingPlayer.isConnected = true;
        room.logs.push(`${playerName} เชื่อมต่อใหม่สำเร็จ`);
        return true;
    }
    if (room.phase !== 'LOBBY')
        return false; // Cannot join if game started
    if (Object.keys(room.players).length >= 5)
        return false; // Max 5 players
    room.players[playerId] = {
        id: playerId,
        name: playerName,
        hand: [],
        isAlive: true,
        isConnected: true,
    };
    room.logs.push(`${playerName} เข้าร่วมห้อง`);
    return true;
}
function leaveRoom(roomId, playerId) {
    const room = exports.ekRooms[roomId];
    if (!room)
        return;
    if (room.players[playerId]) {
        room.logs.push(`${room.players[playerId].name} ออกจากห้อง`);
        delete room.players[playerId];
        // If empty or host left
        if (Object.keys(room.players).length === 0) {
            delete exports.ekRooms[roomId];
        }
        else if (room.hostId === playerId) {
            // Reassign host
            room.hostId = Object.keys(room.players)[0];
            room.logs.push(`${room.players[room.hostId].name} กลายเป็นหัวหน้าห้อง`);
        }
    }
}
function resetRoom(room) {
    room.phase = 'LOBBY';
    room.currentPlayerIndex = 0;
    room.playerOrder = [];
    room.deck = [];
    room.discardPile = [];
    room.turnsRemaining = 0;
    room.pendingAction = null;
    room.nopeCount = 0;
    room.nopeTimeoutAt = null;
    room.defusingPlayerId = null;
    room.drawnKitten = null;
    room.favorTargetId = null;
    room.favorRequesterId = null;
    room.winnerId = null;
    room.logs = ['ห้องถูกรีเซ็ตใหม่กลับสู่หน้าล็อบบี้'];
    for (const pid of Object.keys(room.players)) {
        room.players[pid].hand = [];
        room.players[pid].isAlive = true;
    }
}
// Generate a random 4-character room code
function generateRoomId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = '';
    do {
        id = '';
        for (let i = 0; i < 6; i++) {
            id += chars.charAt(Math.floor(Math.random() * chars.length));
        }
    } while (exports.ekRooms[id] !== undefined);
    return id;
}
// Security: filter out private state
function filterStateForPlayer(room, playerId) {
    var _a, _b;
    // Clone state
    const state = JSON.parse(JSON.stringify(room));
    // Hide deck, but if See the Future is active for this player, send the top 3 cards
    state.deckCount = state.deck.length;
    if (room.phase === 'WAITING_FOR_NOPE' &&
        ((_a = room.pendingAction) === null || _a === void 0 ? void 0 : _a.cardPlayed.type) === 'SEE_THE_FUTURE' &&
        ((_b = room.pendingAction) === null || _b === void 0 ? void 0 : _b.playerId) === playerId) {
        state.futureCards = room.deck.slice(-3).reverse();
    }
    delete state.deck; // Client doesn't need to know the deck order!
    // Hide drawnKitten unless it's waiting for defuse
    if (state.phase !== 'WAITING_FOR_DEFUSE') {
        state.drawnKitten = null;
    }
    // Hide other players' hands
    for (const pid of Object.keys(state.players)) {
        if (pid !== playerId && state.hostId !== playerId) {
            // Opponent or not the host
            const p = state.players[pid];
            // Keep only count
            p.handCount = p.hand.length;
            p.hand = [];
        }
    }
    // Allow host to see all or maybe not? Host is just a moderator if not playing, 
    // but if host is playing, they shouldn't see others hands.
    // Actually, host is usually playing in EK. So hide it from host too unless it's their own.
    if (state.players[playerId]) {
        for (const pid of Object.keys(state.players)) {
            if (pid !== playerId) {
                state.players[pid].handCount = state.players[pid].hand.length;
                state.players[pid].hand = [];
            }
        }
    }
    return state;
}
