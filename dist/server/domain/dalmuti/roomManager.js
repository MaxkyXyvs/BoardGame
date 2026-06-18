"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dalmutiRooms = void 0;
exports.saveToRedis = saveToRedis;
exports.loadFromRedis = loadFromRedis;
exports.createRoom = createRoom;
exports.getRoom = getRoom;
exports.joinRoom = joinRoom;
exports.leaveRoom = leaveRoom;
exports.resetRoom = resetRoom;
exports.filterStateForPlayer = filterStateForPlayer;
const redisClient_1 = require("../../infrastructure/redisClient");
exports.dalmutiRooms = {};
async function saveToRedis(roomId) {
    if (!redisClient_1.redis)
        return;
    const room = exports.dalmutiRooms[roomId];
    if (room) {
        try {
            await redisClient_1.redis.set(`dalmuti_room:${roomId}`, JSON.stringify(room), 'EX', 86400); // 24h TTL
        }
        catch (err) {
            console.error(`Error saving Dalmuti room ${roomId} to Redis:`, err);
        }
    }
}
async function loadFromRedis(roomId) {
    if (!redisClient_1.redis)
        return false;
    try {
        const data = await redisClient_1.redis.get(`dalmuti_room:${roomId}`);
        if (data) {
            exports.dalmutiRooms[roomId] = JSON.parse(data);
            return true;
        }
    }
    catch (err) {
        console.error(`Error loading Dalmuti room ${roomId} from Redis:`, err);
    }
    return false;
}
function remapPlayerId(room, oldId, newId) {
    if (room.hostId === oldId)
        room.hostId = newId;
    if (room.players[oldId]) {
        const player = room.players[oldId];
        player.id = newId;
        room.players[newId] = player;
        delete room.players[oldId];
    }
    room.playerOrder = room.playerOrder.map(id => id === oldId ? newId : id);
    room.passedPlayers = room.passedPlayers.map(id => id === oldId ? newId : id);
    if (room.finishOrder) {
        room.finishOrder = room.finishOrder.map(id => id === oldId ? newId : id);
    }
}
function createRoom(hostId) {
    const roomId = generateRoomId();
    const newRoom = {
        id: roomId,
        gameType: 'dalmuti',
        hostId,
        players: {},
        playerOrder: [],
        currentPlayerIndex: 0,
        phase: 'LOBBY',
        roundNum: 0,
        pile: [],
        lastValidPlay: null,
        passedPlayers: [],
        logs: ['ห้องถูกสร้างแล้ว'],
        taxation: {
            greaterPeonToDalmuti: [],
            lesserPeonToDalmuti: [],
            greaterDalmutiToPeon: [],
            lesserDalmutiToPeon: [],
            isRevolution: false,
        },
        finishOrder: [],
    };
    exports.dalmutiRooms[roomId] = newRoom;
    return newRoom;
}
function getRoom(roomId) {
    return exports.dalmutiRooms[roomId];
}
function joinRoom(roomId, playerId, playerName) {
    const room = exports.dalmutiRooms[roomId];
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
        return true;
    }
    if (room.phase !== 'LOBBY' && !room.players[playerId])
        return false; // Cannot join new if game started
    if (Object.keys(room.players).length >= 8 && !room.players[playerId])
        return false; // Max 8 players
    if (!room.players[playerId]) {
        room.players[playerId] = {
            id: playerId,
            name: playerName,
            hand: [],
            position: null,
            hasFinishedRound: false,
            isConnected: true,
            score: 0,
        };
        room.logs.push(`${playerName} เข้าร่วมห้อง`);
    }
    else {
        // Reconnecting
        room.players[playerId].isConnected = true;
        room.players[playerId].name = playerName; // Update name just in case
    }
    return true;
}
function leaveRoom(roomId, playerId) {
    const room = exports.dalmutiRooms[roomId];
    if (!room)
        return;
    if (room.players[playerId]) {
        room.logs.push(`${room.players[playerId].name} ออกจากห้อง`);
        if (room.phase === 'LOBBY') {
            delete room.players[playerId];
        }
        else {
            // If game started, just mark as disconnected
            room.players[playerId].isConnected = false;
        }
        // If empty or host left in lobby
        if (Object.keys(room.players).filter(pid => room.players[pid].isConnected).length === 0) {
            delete exports.dalmutiRooms[roomId];
        }
        else if (room.hostId === playerId && room.phase === 'LOBBY') {
            // Reassign host
            const newHost = Object.keys(room.players).find(pid => room.players[pid].isConnected);
            if (newHost) {
                room.hostId = newHost;
                room.logs.push(`${room.players[room.hostId].name} กลายเป็นหัวหน้าห้อง`);
            }
        }
    }
}
function generateRoomId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = '';
    do {
        id = '';
        for (let i = 0; i < 6; i++) {
            id += chars.charAt(Math.floor(Math.random() * chars.length));
        }
    } while (exports.dalmutiRooms[id] !== undefined);
    return id;
}
function resetRoom(room) {
    room.phase = 'LOBBY';
    room.roundNum = 0;
    room.currentPlayerIndex = 0;
    room.playerOrder = [];
    room.pile = [];
    room.lastValidPlay = null;
    room.passedPlayers = [];
    room.finishOrder = [];
    room.logs = ['ห้องถูกรีเซ็ตใหม่กลับสู่หน้าล็อบบี้'];
    room.taxation = {
        greaterPeonToDalmuti: [],
        lesserPeonToDalmuti: [],
        greaterDalmutiToPeon: [],
        lesserDalmutiToPeon: [],
        isRevolution: false,
    };
    for (const pid of Object.keys(room.players)) {
        room.players[pid].hand = [];
        room.players[pid].position = null;
        room.players[pid].hasFinishedRound = false;
        room.players[pid].score = 0;
    }
}
function filterStateForPlayer(room, playerId) {
    // Deep clone
    const state = JSON.parse(JSON.stringify(room));
    // Hide other players' hands
    for (const pid of Object.keys(state.players)) {
        if (pid !== playerId) {
            state.players[pid].handCount = state.players[pid].hand.length;
            state.players[pid].hand = [];
        }
    }
    return state;
}
