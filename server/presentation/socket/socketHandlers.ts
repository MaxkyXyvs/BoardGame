import { Server, Socket } from 'socket.io';
import * as wwRoomManager from '../../application/repositories/InMemoryRoomRepository';
import * as ekRoomManager from '../../domain/exploding-kittens/roomManager';
import * as ekGameEngine from '../../domain/exploding-kittens/gameEngine';
import { filterStateForPlayer as wwFilterState } from '../security/filterState';
import { GameRoom } from '../../domain/value-objects/types';
import { EKGameState } from '../../domain/exploding-kittens/types';
import { processBotsDayVotes } from '../../domain/services/gameEngine';
import * as dalmutiRoomManager from '../../domain/dalmuti/roomManager';
import * as dalmutiGameEngine from '../../domain/dalmuti/gameEngine';
import { DalmutiGameState } from '../../domain/dalmuti/types';
import * as tienlenRoomManager from '../../domain/tienlen/roomManager';
import * as tienlenGameEngine from '../../domain/tienlen/gameEngine';
import { GameRoom as TienLenGameState } from '../../domain/tienlen/types';
import * as spyfallRoomManager from '../../domain/spyfall/roomManager';
import * as spyfallGameEngine from '../../domain/spyfall/gameEngine';
import { SpyfallGameState } from '../../domain/spyfall/types';
import * as codenamesRoomManager from '../../domain/codenames/roomManager';
import * as codenamesGameEngine from '../../domain/codenames/gameEngine';
import { CodenamesGameState, Team } from '../../domain/codenames/types';
import * as forbiddenRoomManager from '../../domain/forbidden/roomManager';
import * as forbiddenGameEngine from '../../domain/forbidden/gameEngine';
import { ForbiddenGameState } from '../../domain/forbidden/types';

const activeBotTimers: Record<string, boolean> = {};
const hostMigrationTimers: Record<string, NodeJS.Timeout> = {};

export function broadcastRoomUpdate(io: Server, room: GameRoom | EKGameState | DalmutiGameState | TienLenGameState | SpyfallGameState | CodenamesGameState | ForbiddenGameState) {
  if ('gameType' in room) {
    if (room.gameType === 'exploding_kittens') {
      const ekRoom = room as EKGameState;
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

      const isBotTurn = currentPid?.startsWith('bot_') || (ekRoom.phase === 'WAITING_FOR_NOPE' && Object.values(ekRoom.players).some(p => p.id.startsWith('bot_') && p.isAlive));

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
    } else if (room.gameType === 'dalmuti') {
      const dalmutiRoom = room as DalmutiGameState;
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
        ? (dalmutiRoom.playerOrder[0]?.startsWith('bot_') || dalmutiRoom.playerOrder[1]?.startsWith('bot_') || dalmutiRoom.playerOrder[dalmutiRoom.playerOrder.length - 1]?.startsWith('bot_'))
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
    } else if (room.gameType === 'tienlen') {
      const tienlenRoom = room as TienLenGameState;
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
    } else if (room.gameType === 'spyfall') {
      const spyfallRoom = room as SpyfallGameState;
      for (const socketId of Object.keys(spyfallRoom.players)) {
        if (!socketId.startsWith('bot_')) {
          const filteredState = spyfallRoomManager.filterStateForPlayer(spyfallRoom, socketId);
          io.to(socketId).emit('room_update', filteredState);
        }
      }
      if (!spyfallRoom.players[spyfallRoom.hostId]) {
        const hostState = spyfallRoomManager.filterStateForPlayer(spyfallRoom, spyfallRoom.hostId);
        io.to(spyfallRoom.hostId).emit('room_update', hostState);
      }
    } else if (room.gameType === 'codenames') {
      const cnRoom = room as CodenamesGameState;
      for (const socketId of Object.keys(cnRoom.players)) {
        if (!socketId.startsWith('bot_')) {
          const filteredState = codenamesRoomManager.filterStateForPlayer(cnRoom, socketId);
          io.to(socketId).emit('room_update', filteredState);
        }
      }
      if (!cnRoom.players[cnRoom.hostId]) {
        const hostState = codenamesRoomManager.filterStateForPlayer(cnRoom, cnRoom.hostId);
        io.to(cnRoom.hostId).emit('room_update', hostState);
      }
    } else if (room.gameType === 'forbidden') {
      const fbRoom = room as ForbiddenGameState;
      for (const socketId of Object.keys(fbRoom.players)) {
        if (!socketId.startsWith('bot_')) {
          const filteredState = forbiddenRoomManager.filterStateForPlayer(fbRoom, socketId);
          io.to(socketId).emit('room_update', filteredState);
        }
      }
      if (!fbRoom.players[fbRoom.hostId]) {
        const hostState = forbiddenRoomManager.filterStateForPlayer(fbRoom, fbRoom.hostId);
        io.to(fbRoom.hostId).emit('room_update', hostState);
      }
    }
  } else {
    const wwRoom = room as GameRoom;
    wwRoomManager.saveToRedis(wwRoom.id).catch(err => console.error('Redis save error (WW):', err));
    for (const socketId of Object.keys(wwRoom.players)) {
      const filteredState = wwFilterState(wwRoom, socketId);
      io.to(socketId).emit('room_update', filteredState);
    }
    const hostState = wwFilterState(wwRoom, wwRoom.hostId);
    io.to(wwRoom.hostId).emit('room_update', hostState);
  }
}


export function registerSocketHandlers(io: Server, socket: Socket) {
  // 1. Create Room (Host)
  socket.on('create_room', ({ gameType, name }: { gameType?: string, name?: string } = {}) => {
    gameType = gameType || 'werewolf';
    let room;
    if (gameType === 'exploding_kittens') {
      room = ekRoomManager.createRoom(socket.id);
      if (name) {
        ekRoomManager.joinRoom(room.id, socket.id, name);
      }
    } else if (gameType === 'dalmuti') {
      room = dalmutiRoomManager.createRoom(socket.id);
      if (name) {
        dalmutiRoomManager.joinRoom(room.id, socket.id, name);
      }
    } else if (gameType === 'tienlen') {
      room = tienlenRoomManager.createRoom(socket.id);
      if (name) {
        tienlenRoomManager.joinRoom(room.id, socket.id, name);
      }
    } else if (gameType === 'spyfall') {
      room = spyfallRoomManager.createRoom(socket.id);
      if (name) {
        spyfallRoomManager.joinRoom(room.id, socket.id, name);
      }
    } else if (gameType === 'codenames') {
      room = codenamesRoomManager.createRoom(socket.id);
      if (name) {
        codenamesRoomManager.joinRoom(room.id, socket.id, name);
      }
    } else if (gameType === 'forbidden') {
      room = forbiddenRoomManager.createRoom(socket.id);
      if (name) {
        forbiddenRoomManager.joinRoom(room.id, socket.id, name);
      }
    } else {
      room = wwRoomManager.createRoom(socket.id);
    }
    socket.join(room.id);
    socket.emit('room_created', { roomId: room.id, gameType });
    broadcastRoomUpdate(io, room);
  });

  // 2. Join Room (Player)
  socket.on('join_room', async ({ roomId, name }: { roomId: string; name: string }) => {
    const formattedId = roomId.toUpperCase();
    let room: any = wwRoomManager.getRoom(formattedId);
    let gameType = 'werewolf';
    
    if (!room) {
      room = ekRoomManager.getRoom(formattedId);
      if (room) gameType = 'exploding_kittens';
    }
    if (!room) {
      room = dalmutiRoomManager.getRoom(formattedId);
      if (room) gameType = 'dalmuti';
    }
    if (!room) {
      room = tienlenRoomManager.getRoom(formattedId);
      if (room) gameType = 'tienlen';
    }
    if (!room) {
      room = spyfallRoomManager.getRoom(formattedId);
      if (room) gameType = 'spyfall';
    }
    if (!room) {
      room = codenamesRoomManager.getRoom(formattedId);
      if (room) gameType = 'codenames';
    }
    if (!room) {
      room = forbiddenRoomManager.getRoom(formattedId);
      if (room) gameType = 'forbidden';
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
      } else {
        socket.emit('join_error', 'ไม่พบห้องนี้ หรือห้องถูกลบไปแล้ว');
      }
      return; 
    }

    let success = false;
    if (gameType === 'exploding_kittens') {
      success = ekRoomManager.joinRoom(formattedId, socket.id, name);
    } else if (gameType === 'dalmuti') {
      success = dalmutiRoomManager.joinRoom(formattedId, socket.id, name);
    } else if (gameType === 'tienlen') {
      success = tienlenRoomManager.joinRoom(formattedId, socket.id, name);
    } else if (gameType === 'spyfall') {
      success = spyfallRoomManager.joinRoom(formattedId, socket.id, name);
    } else if (gameType === 'codenames') {
      success = codenamesRoomManager.joinRoom(formattedId, socket.id, name);
    } else if (gameType === 'forbidden') {
      success = forbiddenRoomManager.joinRoom(formattedId, socket.id, name);
    } else {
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
            : gameType === 'spyfall'
              ? spyfallRoomManager.getRoom(formattedId)
              : gameType === 'codenames'
                ? codenamesRoomManager.getRoom(formattedId)
                : gameType === 'forbidden'
                  ? forbiddenRoomManager.getRoom(formattedId)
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
    } else {
      const reason = !room 
        ? 'ไม่พบห้องนี้' 
        : (room as any).status && (room as any).status !== 'lobby' 
          ? 'เกมเริ่มไปแล้ว ไม่สามารถเข้าร่วมได้' 
          : (room as EKGameState).phase && (room as EKGameState).phase !== 'LOBBY'
          ? 'เกมเริ่มไปแล้ว ไม่สามารถเข้าร่วมได้'
          : (room as any).phase && (room as any).phase !== 'LOBBY'
          ? 'เกมเริ่มไปแล้ว ไม่สามารถเข้าร่วมได้'
          : 'ไม่สามารถเข้าร่วมห้องได้';
      console.log(`[join_room] Failed: ${reason}`);
      socket.emit('join_error', reason);
    }
  });

  // 3. Update Roles (Host in Lobby) - WW Only
  socket.on('update_roles', ({ roomId, roles }: { roomId: string; roles: any[] }) => {
    const room = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      wwRoomManager.updateSelectedRoles(roomId, roles);
      broadcastRoomUpdate(io, room);
    }
  });

  // 4. Start Game (Host)
  socket.on('start_game', ({ roomId }: { roomId: string }) => {
    let room: any = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      const success = wwRoomManager.startGame(roomId);
      if (success) {
        broadcastRoomUpdate(io, room);
      } else {
        socket.emit('game_error', 'จำนวนผู้เล่นไม่เพียงพอ หรือสัดส่วนบทบาทไม่ถูกต้อง');
      }
      return;
    }

    room = ekRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      const success = ekGameEngine.startGame(room);
      if (success) {
        broadcastRoomUpdate(io, room);
      } else {
        socket.emit('game_error', 'ผู้เล่นต้องอยู่ระหว่าง 2-5 คน');
      }
      return;
    }

    room = dalmutiRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      const success = dalmutiGameEngine.startGame(room);
      if (success) {
        broadcastRoomUpdate(io, room);
      } else {
        socket.emit('game_error', 'ผู้เล่นต้องอยู่ระหว่าง 4-8 คน');
      }
      return;
    }

    room = tienlenRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      const success = tienlenGameEngine.startGame(room);
      if (success) {
        broadcastRoomUpdate(io, room);
      } else {
        socket.emit('game_error', 'ผู้เล่นต้องอยู่ระหว่าง 2-4 คน');
      }
      return;
    }

    room = spyfallRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      const res = spyfallGameEngine.startGame(room);
      if (res.ok) {
        broadcastRoomUpdate(io, room);
      } else {
        socket.emit('game_error', res.error || 'ไม่สามารถเริ่มเกมได้');
      }
      return;
    }

    room = codenamesRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      const res = codenamesGameEngine.startGame(room);
      if (res.ok) {
        broadcastRoomUpdate(io, room);
      } else {
        socket.emit('game_error', res.error || 'ไม่สามารถเริ่มเกมได้');
      }
      return;
    }

    room = forbiddenRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      const res = forbiddenGameEngine.startGame(room);
      if (res.ok) {
        broadcastRoomUpdate(io, room);
      } else {
        socket.emit('game_error', res.error || 'ບໍ່ສາມາດເລີ່ມເກມໄດ້');
      }
      return;
    }
  });

  // 5. Submit Night Action (Player) - WW Only
  socket.on(
    'submit_night_action',
    ({
      roomId,
      roleId,
      targetId1,
      targetId2
    }: {
      roomId: string;
      roleId: string;
      targetId1?: string;
      targetId2?: string;
    }) => {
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
    }
  );

  // 6. Next Phase / Advance Night (Host) - WW Only
  socket.on('next_night_phase', ({ roomId }: { roomId: string }) => {
    const room = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.status === 'night') {
      wwRoomManager.advanceNightPhase(roomId);
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('start_first_night', ({ roomId }: { roomId: string }) => {
    const room = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.status === 'role_reveal') {
      wwRoomManager.startFirstNight(roomId);
      broadcastRoomUpdate(io, room);
    }
  });

  // 7. Start Discussion (Host) - WW Only
  socket.on('start_discussion', ({ roomId }: { roomId: string }) => {
    const room = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.status === 'day_intro') {
      room.status = 'day_discussion';
      room.discussionEndsAt = Date.now() + 60000; // 60 seconds
      room.logs.push('เริ่มช่วงเวลาปรึกษาหารือกลางวันเพื่อจับตัวหมาป่า');
      broadcastRoomUpdate(io, room);
    }
  });

  // 8. Start Voting (Host) - WW Only
  socket.on('start_voting', ({ roomId }: { roomId: string }) => {
    const room = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.status === 'day_discussion') {
      room.status = 'day_voting';
      room.votes = {};
      room.logs.push('เปิดโหวตแขวนคอผู้ต้องสงสัยกลางวัน');
      processBotsDayVotes(room);
      broadcastRoomUpdate(io, room);
    }
  });

  // 9. Submit Vote (Player during Day Voting) - WW Only
  socket.on('submit_vote', ({ roomId, targetId }: { roomId: string; targetId: string }) => {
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
  socket.on('end_voting', ({ roomId }: { roomId: string }) => {
    const room = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.status === 'day_voting') {
      wwRoomManager.resolveDayVotes(roomId);
      broadcastRoomUpdate(io, room);
    }
  });

  // 11. Reset Game (Host)
  socket.on('reset_game', ({ roomId }: { roomId: string }) => {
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

    // Spyfall
    const spyfallRoom = spyfallRoomManager.getRoom(roomId);
    if (spyfallRoom && socket.id === spyfallRoom.hostId) {
      spyfallRoomManager.resetRoom(spyfallRoom.id);
      broadcastRoomUpdate(io, spyfallRoom);
      return;
    }

    // Codenames
    const cnRoom = codenamesRoomManager.getRoom(roomId);
    if (cnRoom && socket.id === cnRoom.hostId) {
      codenamesRoomManager.resetRoom(cnRoom.id);
      broadcastRoomUpdate(io, cnRoom);
      return;
    }

    // Forbidden Word (Lao)
    const fbRoom = forbiddenRoomManager.getRoom(roomId);
    if (fbRoom && socket.id === fbRoom.hostId) {
      forbiddenRoomManager.resetRoom(fbRoom.id);
      broadcastRoomUpdate(io, fbRoom);
      return;
    }
  });

  // 12. Add Bot for testing (Host) - Supported for all games
  socket.on('add_bot', ({ roomId }: { roomId: string }) => {
    // 12.1 Werewolf
    let room: any = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.status === 'lobby') {
      const botCount = Object.values(room.players).filter((p: any) => p.id.startsWith('bot_')).length;
      const botId = `bot_${Date.now()}_${botCount}`;
      const botName = `🤖 บอททดสอบ ${botCount + 1}`;
      wwRoomManager.joinRoom(roomId, botId, botName);
      broadcastRoomUpdate(io, room);
      return;
    }

    // 12.2 Exploding Kittens
    room = ekRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
      const botCount = Object.values(room.players).filter((p: any) => p.id.startsWith('bot_')).length;
      const botId = `bot_${Date.now()}_${botCount}`;
      const botName = `🤖 บอทแมว ${botCount + 1}`;
      ekRoomManager.joinRoom(roomId, botId, botName);
      broadcastRoomUpdate(io, room);
      return;
    }

    // 12.3 Dalmuti
    room = dalmutiRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
      const botCount = Object.values(room.players).filter((p: any) => p.id.startsWith('bot_')).length;
      const botId = `bot_${Date.now()}_${botCount}`;
      const botName = `🤖 บอทคนขยัน ${botCount + 1}`;
      dalmutiRoomManager.joinRoom(roomId, botId, botName);
      broadcastRoomUpdate(io, room);
      return;
    }

    // 12.4 Tien Len
    room = tienlenRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
      const botCount = Object.values(room.players).filter((p: any) => p.id.startsWith('bot_')).length;
      const botId = `bot_${Date.now()}_${botCount}`;
      const botName = `🤖 บอทสิบสาม ${botCount + 1}`;
      tienlenRoomManager.joinRoom(roomId, botId, botName);
      broadcastRoomUpdate(io, room);
      return;
    }

    // 12.5 Spyfall
    room = spyfallRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
      const botCount = Object.values(room.players).filter((p: any) => p.id.startsWith('bot_')).length;
      const botId = `bot_${Date.now()}_${botCount}`;
      const botName = `🤖 สายลับบอท ${botCount + 1}`;
      spyfallRoomManager.joinRoom(roomId, botId, botName);
      broadcastRoomUpdate(io, room);
      return;
    }

    // 12.6 Codenames
    room = codenamesRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
      const botCount = Object.values(room.players).filter((p: any) => p.id.startsWith('bot_')).length;
      const botId = `bot_${Date.now()}_${botCount}`;
      const botName = `🤖 เอเจนต์บอท ${botCount + 1}`;
      codenamesRoomManager.joinRoom(roomId, botId, botName);
      broadcastRoomUpdate(io, room);
      return;
    }

    // 12.7 Forbidden Word (Lao)
    room = forbiddenRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
      const botCount = Object.values(room.players).filter((p: any) => p.id.startsWith('bot_')).length;
      const botId = `bot_${Date.now()}_${botCount}`;
      const botName = `🤖 ບອທທົດສອບ ${botCount + 1}`;
      forbiddenRoomManager.joinRoom(roomId, botId, botName);
      broadcastRoomUpdate(io, room);
      return;
    }
  });

  socket.on('kick_player', ({ roomId, playerId }: { roomId: string; playerId: string }) => {
    let room: any = wwRoomManager.getRoom(roomId);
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
      return;
    }
    room = spyfallRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
      spyfallRoomManager.leaveRoom(roomId, playerId);
      broadcastRoomUpdate(io, room);
      return;
    }
    room = codenamesRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
      codenamesRoomManager.leaveRoom(roomId, playerId);
      broadcastRoomUpdate(io, room);
      return;
    }
    room = forbiddenRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'LOBBY') {
      forbiddenRoomManager.leaveRoom(roomId, playerId);
      broadcastRoomUpdate(io, room);
    }
  });

  // 12.5. Moderator overrides - WW Only
  socket.on('mod_kill_player', ({ roomId, playerId }: { roomId: string; playerId: string }) => {
    const room = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      wwRoomManager.modKillPlayer(roomId, playerId);
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('mod_revive_player', ({ roomId, playerId }: { roomId: string; playerId: string }) => {
    const room = wwRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      wwRoomManager.modRevivePlayer(roomId, playerId);
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('mod_mute_player', ({ roomId, playerId }: { roomId: string; playerId: string }) => {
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
      if (success) broadcastRoomUpdate(io, room);
    }
  });

  socket.on('ek_play_card', ({ roomId, cardIds, targetId }) => {
    const room = ekRoomManager.getRoom(roomId);
    if (room) {
      const success = ekGameEngine.playCard(room, socket.id, cardIds, targetId);
      if (success) {
        broadcastRoomUpdate(io, room);
        
        // Setup timeout for nope if it's waiting
        if (room.phase === 'WAITING_FOR_NOPE') {
          const actionId = room.pendingAction?.id;
          setTimeout(() => {
            const currentRoom = ekRoomManager.getRoom(roomId);
            if (currentRoom && currentRoom.phase === 'WAITING_FOR_NOPE' && currentRoom.pendingAction?.id === actionId) {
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
    const room = ekRoomManager.getRoom(roomId);
    if (room) {
      const success = ekGameEngine.playNope(room, socket.id, cardId);
      if (success) {
        broadcastRoomUpdate(io, room);
        
        // Schedule new timeout to check if it should resolve after extension
        const actionId = room.pendingAction?.id;
        setTimeout(() => {
          const currentRoom = ekRoomManager.getRoom(roomId);
          if (currentRoom && currentRoom.phase === 'WAITING_FOR_NOPE' && currentRoom.pendingAction?.id === actionId) {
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
      if (success) broadcastRoomUpdate(io, room);
    }
  });

  socket.on('ek_give_favor', ({ roomId, cardId }) => {
    const room = ekRoomManager.getRoom(roomId);
    if (room) {
      const success = ekGameEngine.giveFavor(room, socket.id, cardId);
      if (success) broadcastRoomUpdate(io, room);
    }
  });

  // --- Dalmuti Specific Handlers ---
  socket.on('dalmuti_play_cards', ({ roomId, cardIds }) => {
    const room = dalmutiRoomManager.getRoom(roomId);
    if (room) {
      const success = dalmutiGameEngine.playCards(room, socket.id, cardIds);
      if (success) {
        broadcastRoomUpdate(io, room);
      } else {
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
      } else {
        socket.emit('dalmuti_play_rejected');
      }
    }
  });

  socket.on('dalmuti_revolution', ({ roomId, useJesters }) => {
    const room = dalmutiRoomManager.getRoom(roomId);
    if (room) {
      const success = dalmutiGameEngine.callRevolution(room, socket.id, useJesters);
      if (success) broadcastRoomUpdate(io, room);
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
      } else {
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
      } else {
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
      } else {
        socket.emit('game_error', res.error || 'ไม่สามารถบอมบ์ตัดได้');
      }
    }
  });

  // --- Spyfall Specific Handlers ---
  socket.on('spyfall_set_duration', ({ roomId, seconds }: { roomId: string; seconds: number }) => {
    const room = spyfallRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId) {
      if (spyfallGameEngine.setDuration(room, seconds)) {
        broadcastRoomUpdate(io, room);
      }
    }
  });

  socket.on('spyfall_start_voting', ({ roomId }: { roomId: string }) => {
    const room = spyfallRoomManager.getRoom(roomId);
    if (room && spyfallGameEngine.startVoting(room, socket.id)) {
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('spyfall_cancel_voting', ({ roomId }: { roomId: string }) => {
    const room = spyfallRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && spyfallGameEngine.cancelVoting(room)) {
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('spyfall_vote', ({ roomId, targetId }: { roomId: string; targetId: string }) => {
    const room = spyfallRoomManager.getRoom(roomId);
    if (room && spyfallGameEngine.castVote(room, socket.id, targetId)) {
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('spyfall_spy_guess', ({ roomId, locationId }: { roomId: string; locationId: string }) => {
    const room = spyfallRoomManager.getRoom(roomId);
    if (room && spyfallGameEngine.spyGuessLocation(room, socket.id, locationId)) {
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('spyfall_time_up', ({ roomId }: { roomId: string }) => {
    const room = spyfallRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && room.phase === 'PLAYING') {
      spyfallGameEngine.endTimer(room);
      broadcastRoomUpdate(io, room);
    }
  });

  // --- Codenames Specific Handlers ---
  socket.on('codenames_join_team', ({ roomId, team }: { roomId: string; team: Team }) => {
    const room = codenamesRoomManager.getRoom(roomId);
    if (room && codenamesGameEngine.joinTeam(room, socket.id, team)) {
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('codenames_toggle_spymaster', ({ roomId }: { roomId: string }) => {
    const room = codenamesRoomManager.getRoom(roomId);
    if (room && codenamesGameEngine.toggleSpymaster(room, socket.id)) {
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('codenames_randomize_teams', ({ roomId }: { roomId: string }) => {
    const room = codenamesRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && codenamesGameEngine.randomizeTeams(room)) {
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('codenames_give_clue', ({ roomId, word, number }: { roomId: string; word: string; number: number }) => {
    const room = codenamesRoomManager.getRoom(roomId);
    if (room) {
      const res = codenamesGameEngine.giveClue(room, socket.id, word, number);
      if (res.ok) {
        broadcastRoomUpdate(io, room);
      } else {
        socket.emit('game_error', res.error || 'ไม่สามารถส่งคำใบ้ได้');
      }
    }
  });

  socket.on('codenames_guess', ({ roomId, cardIndex }: { roomId: string; cardIndex: number }) => {
    const room = codenamesRoomManager.getRoom(roomId);
    if (room) {
      const res = codenamesGameEngine.guessCard(room, socket.id, cardIndex);
      if (res.ok) {
        broadcastRoomUpdate(io, room);
      } else {
        socket.emit('game_error', res.error || 'ไม่สามารถทายคำได้');
      }
    }
  });

  socket.on('codenames_end_turn', ({ roomId }: { roomId: string }) => {
    const room = codenamesRoomManager.getRoom(roomId);
    if (room && codenamesGameEngine.endTurn(room, socket.id)) {
      broadcastRoomUpdate(io, room);
    }
  });

  // --- Forbidden Word (Lao) Specific Handlers ---
  socket.on('forbidden_set_lives', ({ roomId, lives }: { roomId: string; lives: number }) => {
    const room = forbiddenRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && forbiddenGameEngine.setStartingLives(room, lives)) {
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('forbidden_hit', ({ roomId, targetId }: { roomId: string; targetId: string }) => {
    const room = forbiddenRoomManager.getRoom(roomId);
    if (room && forbiddenGameEngine.callHit(room, socket.id, targetId)) {
      broadcastRoomUpdate(io, room);
    }
  });

  socket.on('forbidden_reroll', ({ roomId, targetId }: { roomId: string; targetId: string }) => {
    const room = forbiddenRoomManager.getRoom(roomId);
    if (room && socket.id === room.hostId && forbiddenGameEngine.rerollPlayerWord(room, socket.id, targetId)) {
      broadcastRoomUpdate(io, room);
    }
  });

  // 13. Handle Disconnection & Host Migration
  socket.on('disconnect', () => {
    const socketId = socket.id;
    console.log(`[disconnect] socketId=${socketId}`);

    const triggerHostMigration = (room: any, gameType: string) => {
      const roomId = room.id;
      if (hostMigrationTimers[roomId]) {
        clearTimeout(hostMigrationTimers[roomId]);
      }

      hostMigrationTimers[roomId] = setTimeout(() => {
        delete hostMigrationTimers[roomId];
        
        let currentRoom: any;
        if (gameType === 'werewolf') currentRoom = wwRoomManager.getRoom(roomId);
        else if (gameType === 'exploding_kittens') currentRoom = ekRoomManager.getRoom(roomId);
        else if (gameType === 'dalmuti') currentRoom = dalmutiRoomManager.getRoom(roomId);
        else if (gameType === 'tienlen') currentRoom = tienlenRoomManager.getRoom(roomId);

        if (currentRoom && currentRoom.hostId === socketId) {
          // Find first active connected player
          const nextHost = Object.values(currentRoom.players).find(
            (p: any) => p.isConnected && !p.id.startsWith('bot_')
          ) as any;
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
      for (const room of Object.values(wwRoomManager.rooms) as any[]) {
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
      for (const room of Object.values(ekRoomManager.ekRooms) as any[]) {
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
      for (const room of Object.values(dalmutiRoomManager.dalmutiRooms) as any[]) {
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
      for (const room of Object.values(tienlenRoomManager.rooms) as any[]) {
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
