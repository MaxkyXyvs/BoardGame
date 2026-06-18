"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startGame = startGame;
exports.playCards = playCards;
exports.passTurn = passTurn;
exports.cutBomb = cutBomb;
exports.processTienLenBotAction = processTienLenBotAction;
const deckBuilder_1 = require("./deckBuilder");
const validator_1 = require("./validator");
const penaltyCalc_1 = require("./penaltyCalc");
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 4;
function startGame(room) {
    const playerIds = Object.keys(room.players);
    if (playerIds.length < MIN_PLAYERS || playerIds.length > MAX_PLAYERS) {
        return false;
    }
    room.phase = 'PLAYING';
    room.pile = null;
    room.passedPlayers = [];
    room.collusionTriggeredBy = null;
    room.instantWinWinnerId = null;
    room.instantWinReason = null;
    room.logs = ['=== เริ่มเกมใหม่ ==='];
    room.roundHistory = [];
    // Deal 13 cards to each player
    const deck = (0, deckBuilder_1.buildDeck)();
    for (const pid of playerIds) {
        room.players[pid].hand = [];
        room.players[pid].passed = false;
    }
    let cardIdx = 0;
    for (let i = 0; i < 13; i++) {
        for (const pid of playerIds) {
            if (deck.length > 0) {
                room.players[pid].hand.push(deck.pop());
            }
        }
    }
    // Sort hands
    for (const pid of playerIds) {
        room.players[pid].hand = (0, deckBuilder_1.sortHand)(room.players[pid].hand);
    }
    // Check for instant wins (Tới Trắng) immediately after deal
    let instantWinPid = null;
    let instantWinReason = null;
    for (const pid of playerIds) {
        const reason = (0, validator_1.checkInstantWin)(room.players[pid].hand, room.isFirstGame);
        if (reason) {
            instantWinPid = pid;
            instantWinReason = reason;
            break; // First one clockwise (or alphabetical in ID) wins
        }
    }
    if (instantWinPid && instantWinReason) {
        room.instantWinWinnerId = instantWinPid;
        room.instantWinReason = instantWinReason;
        room.phase = 'GAME_OVER';
        room.previousWinnerId = instantWinPid;
        room.isFirstGame = false;
        // Apply Tới Trắng flat payout: Winner gets +26 from everyone, others pay -26
        const numPlayers = playerIds.length;
        const payout = 26; // standard win payout
        for (const pid of playerIds) {
            if (pid === instantWinPid) {
                room.players[pid].chipBalance += payout * (numPlayers - 1);
            }
            else {
                room.players[pid].chipBalance -= payout;
            }
        }
        room.logs.push(`🏆 ชนะทันที! ${room.players[instantWinPid].name} ได้รับ [${instantWinReason}]`);
        room.logs.push(`ทุกคนจ่ายให้ผู้ชนะคนละ ${payout} ชิป`);
        return true;
    }
    // Determine who starts
    if (room.isFirstGame) {
        // Game 1: Player with 3♠ (3 of Spades: rank 3, suit 4) starts
        let startingPid = playerIds[0];
        for (const pid of playerIds) {
            const has3Spades = room.players[pid].hand.some(c => c.rank === 3 && c.suit === 4);
            if (has3Spades) {
                startingPid = pid;
                break;
            }
        }
        room.currentPlayerIndex = room.playerOrder.indexOf(startingPid);
        room.logs.push(`เกมแรก: ${room.players[startingPid].name} มี 3♠ ได้เริ่มเล่นก่อน (ต้องลง 3♠ ในตานี้)`);
    }
    else {
        // Subsequent games: previous winner starts, can play anything
        const prevWinner = room.previousWinnerId;
        if (prevWinner && room.players[prevWinner]) {
            room.currentPlayerIndex = room.playerOrder.indexOf(prevWinner);
            room.logs.push(`เกมถัดไป: ผู้ชนะตาก่อนหน้า ${room.players[prevWinner].name} ได้เริ่มเล่นก่อน`);
        }
        else {
            room.currentPlayerIndex = 0;
            room.logs.push(`เริ่มเล่นโดยหัวหน้าห้อง: ${room.players[playerIds[0]].name}`);
        }
    }
    return true;
}
function playCards(room, playerId, cardIds) {
    if (room.phase !== 'PLAYING')
        return { success: false, error: 'เกมยังไม่เริ่มหรือจบไปแล้ว' };
    if (room.playerOrder[room.currentPlayerIndex] !== playerId)
        return { success: false, error: 'ยังไม่ถึงตาของคุณ' };
    const player = room.players[playerId];
    if (cardIds.length === 0)
        return { success: false, error: 'กรุณาเลือกการ์ดที่จะลง' };
    // Find cards in hand
    const selectedCards = [];
    for (const id of cardIds) {
        const card = player.hand.find(c => c.id === id);
        if (!card)
            return { success: false, error: 'ไม่พบการ์ดที่เลือกในมือ' };
        selectedCards.push(card);
    }
    // Validate combination
    const combo = (0, validator_1.getCombination)(selectedCards);
    if (!combo)
        return { success: false, error: 'รูปแบบไพ่ไม่ถูกต้องตามกฎ' };
    // Enforce first game 3♠ constraint
    if (room.isFirstGame && room.pile === null && room.roundHistory.length === 0) {
        const has3Spades = selectedCards.some(c => c.rank === 3 && c.suit === 4);
        if (!has3Spades) {
            return { success: false, error: 'เกมแรกของเซสชัน ต้องลงไพ่ที่มี 3 โพดำ (3♠) ร่วมด้วย!' };
        }
    }
    // Enforce No-pig final card rule
    if (player.hand.length === selectedCards.length) {
        // Playing all remaining cards
        const hasTwo = selectedCards.some(c => c.rank === 15);
        if (hasTwo) {
            return { success: false, error: 'กฎเหล็ก: ห้ามชนะด้วยการลงไพ่ 2 เป็นใบสุดท้าย!' };
        }
    }
    // Compare with current pile
    if (room.pile !== null) {
        const oldCombo = room.pile;
        const oldPlayerId = oldCombo.playerId;
        if (!(0, validator_1.canBeat)(combo, oldCombo)) {
            return { success: false, error: 'ไพ่ที่เลือกไม่สามารถตัดหรือชนะไพ่บนโต๊ะได้' };
        }
        // Mid-game Bomb cuts rewards & penalties
        const isNewBomb = ['3pair', '4oak', '4pair'].includes(combo.type);
        const isOldTwoOrBomb = (oldCombo.type === 'single' && oldCombo.cards[0].rank === 15) ||
            (oldCombo.type === 'pair' && oldCombo.cards[0].rank === 15) ||
            ['3pair', '4oak', '4pair'].includes(oldCombo.type);
        if (isNewBomb && isOldTwoOrBomb && oldPlayerId && oldPlayerId !== playerId) {
            const penalty = (0, penaltyCalc_1.getCutPenalty)(oldCombo);
            if (penalty > 0) {
                room.players[oldPlayerId].chipBalance -= penalty;
                room.players[playerId].chipBalance += penalty;
                room.logs.push(`💥 [ตัดไพ่!] ${player.name} ลง ${getComboNameTH(combo.type)} ตัด ${room.players[oldPlayerId].name} รับค่าปรับทันที ${penalty} ชิป!`);
            }
        }
    }
    // Play is valid! Apply changes
    player.hand = player.hand.filter(c => !cardIds.includes(c.id));
    const newCombo = { ...combo, playerId };
    room.pile = newCombo;
    // Clear passed status because a new play is made
    room.passedPlayers = [];
    // Log in Thai
    const cardsStr = selectedCards.map(c => c.displayRank + c.displaySuit).join(', ');
    room.logs.push(`${player.name} ลง [${getComboNameTH(combo.type)}]: ${cardsStr}`);
    // Check if player has finished their hand
    if (player.hand.length === 0) {
        resolveGameOver(room, playerId);
        return { success: true };
    }
    // Check near win
    if (player.hand.length === 1) {
        room.logs.push(`🚨 ใกล้ชนะ! ${player.name} เหลือไพ่ 1 ใบสุดท้าย!`);
    }
    // Check collusion (ล้มมวย):
    // Next active player is clockwise. Let's find them
    const nextActivePid = getNextActivePlayerId(room, playerId);
    if (nextActivePid) {
        const nextPlayer = room.players[nextActivePid];
        if (nextPlayer.hand.length === 1 && combo.type === 'single') {
            // Current player played a single. Did they play their highest card?
            const highestInHand = player.hand.reduce((max, c) => c.rank > max ? c.rank : max, 0);
            if (combo.cards[0].rank < highestInHand) {
                room.collusionTriggeredBy = playerId;
                room.logs.push(`⚠️ [คำเตือนล้มมวย!] ${player.name} ลงไพ่ใบเดี่ยวที่ไม่ใช่ไพ่สูงสุดในมือ เพื่อขวาง ${nextPlayer.name} ที่เหลือไพ่ใบเดียว!`);
            }
        }
    }
    advanceTurn(room);
    return { success: true };
}
function passTurn(room, playerId) {
    if (room.phase !== 'PLAYING')
        return false;
    if (room.playerOrder[room.currentPlayerIndex] !== playerId)
        return false;
    if (room.pile === null)
        return false; // Cannot pass when starting a new round
    room.logs.push(`${room.players[playerId].name} ผ่าน`);
    if (!room.passedPlayers.includes(playerId)) {
        room.passedPlayers.push(playerId);
    }
    advanceTurn(room);
    return true;
}
function cutBomb(room, playerId, cardIds) {
    if (room.phase !== 'PLAYING')
        return { success: false, error: 'เกมไม่ได้อยู่ในสถานะเล่นอยู่' };
    const player = room.players[playerId];
    if (cardIds.length === 0)
        return { success: false, error: 'กรุณาเลือกไพ่ระเบิด' };
    // Find cards in hand
    const selectedCards = [];
    for (const id of cardIds) {
        const card = player.hand.find(c => c.id === id);
        if (!card)
            return { success: false, error: 'ไม่พบการ์ดที่เลือกในมือ' };
        selectedCards.push(card);
    }
    const combo = (0, validator_1.getCombination)(selectedCards);
    if (!combo)
        return { success: false, error: 'ไพ่ที่เลือกไม่ถูกต้องตามรูปแบบ' };
    const isBomb = ['3pair', '4oak', '4pair'].includes(combo.type);
    if (!isBomb)
        return { success: false, error: 'ต้องลงไพ่ระเบิด (สี่ตัด / คู่เรียง) เพื่อตัดข้ามตา' };
    if (room.pile === null)
        return { success: false, error: 'ไม่มีไพ่บนโต๊ะให้ตัด' };
    const oldCombo = room.pile;
    const oldPlayerId = oldCombo.playerId;
    // Verify passing lock-out rules
    const hasPassed = room.passedPlayers.includes(playerId);
    if (hasPassed && combo.type !== '4pair') {
        return { success: false, error: 'คุณผ่านไปแล้วในรอบนี้ ไม่สามารถตัดระเบิดได้ (ยกเว้นใช้ 4 คู่เรียง)' };
    }
    // Check if it can beat
    if (!(0, validator_1.canBeat)(combo, oldCombo)) {
        return { success: false, error: 'ไพ่ระเบิดนี้ไม่สามารถตัดไพ่บนโต๊ะได้' };
    }
    // Out of turn cut is valid!
    // Resolve penalty immediately
    if (oldPlayerId && oldPlayerId !== playerId) {
        const penalty = (0, penaltyCalc_1.getCutPenalty)(oldCombo);
        if (penalty > 0) {
            room.players[oldPlayerId].chipBalance -= penalty;
            room.players[playerId].chipBalance += penalty;
            room.logs.push(`💥 [ตัดข้ามรอบ!] ${player.name} ลง ${getComboNameTH(combo.type)} ตัด ${room.players[oldPlayerId].name} รับค่าปรับทันที ${penalty} ชิป!`);
        }
    }
    // Remove cards from hand
    player.hand = player.hand.filter(c => !cardIds.includes(c.id));
    const newCombo = { ...combo, playerId };
    room.pile = newCombo;
    // Since a bomb cut happened, the cutter is now back in the game round (even if they had passed)
    if (hasPassed) {
        room.passedPlayers = room.passedPlayers.filter(pid => pid !== playerId);
    }
    // Turn shifts immediately to the cutter
    room.currentPlayerIndex = room.playerOrder.indexOf(playerId);
    // Log in Thai
    const cardsStr = selectedCards.map(c => c.displayRank + c.displaySuit).join(', ');
    room.logs.push(`${player.name} บอมบ์สะท้านวง [${getComboNameTH(combo.type)}]: ${cardsStr}`);
    // Check if player has won
    if (player.hand.length === 0) {
        resolveGameOver(room, playerId);
        return { success: true };
    }
    if (player.hand.length === 1) {
        room.logs.push(`🚨 ใกล้ชนะ! ${player.name} เหลือไพ่ 1 ใบสุดท้าย!`);
    }
    // Note: Turn is already set to the cutter. Since they played, the next active player continues.
    advanceTurn(room);
    return { success: true };
}
function resolveGameOver(room, winnerId) {
    room.phase = 'GAME_OVER';
    room.previousWinnerId = winnerId;
    room.isFirstGame = false;
    const deltas = (0, penaltyCalc_1.computeEndGamePenalties)(room.players, winnerId, room.collusionTriggeredBy);
    // Apply deltas to balances
    for (const pid of Object.keys(deltas)) {
        room.players[pid].chipBalance += deltas[pid];
    }
    room.logs.push(`🏆 จบเกม! ${room.players[winnerId].name} เป็นผู้ชนะ!`);
    // Log changes
    for (const pid of Object.keys(deltas)) {
        const change = deltas[pid];
        const sign = change >= 0 ? '+' : '';
        room.logs.push(`📊 ${room.players[pid].name}: ${sign}${change} ชิป (ยอดรวม: ${room.players[pid].chipBalance})`);
    }
    if (room.collusionTriggeredBy) {
        const colluder = room.players[room.collusionTriggeredBy];
        room.logs.push(`⚖️ [ลงโทษล้มมวย] ${colluder.name} ถูกปรับจ่ายแทนคนอื่นทั้งหมดเนื่องจากไม่ลงไพ่กันคนชนะ!`);
    }
}
function getNextActivePlayerId(room, currentId) {
    const numPlayers = room.playerOrder.length;
    const startIdx = room.playerOrder.indexOf(currentId);
    for (let i = 1; i < numPlayers; i++) {
        const idx = (startIdx + i) % numPlayers;
        const pid = room.playerOrder[idx];
        if (room.players[pid].hand.length > 0) {
            return pid;
        }
    }
    return null;
}
function advanceTurn(room) {
    const numPlayers = room.playerOrder.length;
    // Players who still have cards AND have not passed in this trick
    const activeRoundPlayers = room.playerOrder.filter(pid => !room.passedPlayers.includes(pid) &&
        room.players[pid].hand.length > 0);
    if (activeRoundPlayers.length <= 1) {
        // Trick round is over! Everyone passed except one
        const lastPlayerId = room.pile ? room.pile.playerId : null;
        if (lastPlayerId && room.players[lastPlayerId] && room.players[lastPlayerId].hand.length > 0) {
            room.currentPlayerIndex = room.playerOrder.indexOf(lastPlayerId);
            room.logs.push(`รอบใหม่เริ่มโดย: ${room.players[lastPlayerId].name}`);
        }
        else {
            // The last player who played has finished their hand!
            // Turn goes clockwise to the next active player
            let startPid = lastPlayerId || room.playerOrder[room.currentPlayerIndex];
            let startIdx = room.playerOrder.indexOf(startPid);
            for (let i = 1; i <= numPlayers; i++) {
                const checkIdx = (startIdx + i) % numPlayers;
                const checkPid = room.playerOrder[checkIdx];
                if (room.players[checkPid].hand.length > 0) {
                    room.currentPlayerIndex = checkIdx;
                    room.logs.push(`ผู้เล่นคนก่อนชนะรอบแล้วและไพ่หมดมือ เริ่มรอบใหม่โดย: ${room.players[checkPid].name}`);
                    break;
                }
            }
        }
        // Clear pile and passed status
        room.pile = null;
        room.passedPlayers = [];
    }
    else {
        // Move to next player clockwise who is still active in this trick
        let found = false;
        for (let i = 1; i <= numPlayers; i++) {
            const idx = (room.currentPlayerIndex + i) % numPlayers;
            const pid = room.playerOrder[idx];
            if (!room.passedPlayers.includes(pid) && room.players[pid].hand.length > 0) {
                room.currentPlayerIndex = idx;
                found = true;
                break;
            }
        }
    }
}
// Bot Automation for testing
function processTienLenBotAction(room, onUpdate) {
    if (room.phase !== 'PLAYING')
        return;
    const currentPid = room.playerOrder[room.currentPlayerIndex];
    if (!currentPid.startsWith('bot_'))
        return;
    const bot = room.players[currentPid];
    const hand = bot.hand;
    if (hand.length === 0)
        return;
    // Let's decide play cards
    let success = false;
    let cardIdsToPlay = [];
    if (room.pile === null) {
        // Start of a new trick. Play lowest card
        const firstCard = hand[0];
        // Special constraint first game: MUST play 3♠
        if (room.isFirstGame && room.roundHistory.length === 0) {
            const threeSpades = hand.find(c => c.rank === 3 && c.suit === 4);
            if (threeSpades) {
                cardIdsToPlay = [threeSpades.id];
            }
            else {
                cardIdsToPlay = [firstCard.id];
            }
        }
        else {
            // Play lowest single card
            cardIdsToPlay = [firstCard.id];
        }
        // Safety check - do not end on a 2
        if (hand.length === 1 && firstCard.rank === 15) {
            // Cannot play 2 as final card, bot will pass or auto-disqualify. In real life we'd avoid getting into this state,
            // but for bot test we just don't play it, or we try another.
            // Bot is stuck? Let's avoid playing the 2
        }
    }
    else {
        // Try to beat the pile
        const target = room.pile;
        if (target.type === 'single') {
            // Find a single card that can beat the target
            const beatCard = hand.find(c => c.rank * 10 + c.suit > target.power);
            if (beatCard && !(hand.length === 1 && beatCard.rank === 15)) {
                cardIdsToPlay = [beatCard.id];
            }
        }
        else if (target.type === 'pair') {
            // Find a pair that beats target
            const rankGroups = {};
            for (const c of hand) {
                if (!rankGroups[c.rank])
                    rankGroups[c.rank] = [];
                rankGroups[c.rank].push(c);
            }
            for (const rStr in rankGroups) {
                const r = Number(rStr);
                const pair = rankGroups[r];
                if (pair.length >= 2) {
                    const power = pair[1].rank * 10 + pair[1].suit;
                    if (power > target.power && !(hand.length === 2 && r === 15)) {
                        cardIdsToPlay = [pair[0].id, pair[1].id];
                        break;
                    }
                }
            }
        }
        // Bot doesn't support complex sequence search, it will just pass
    }
    if (cardIdsToPlay.length > 0) {
        const res = playCards(room, currentPid, cardIdsToPlay);
        if (res.success) {
            success = true;
        }
    }
    if (!success) {
        // Pass turn
        passTurn(room, currentPid);
    }
    onUpdate();
}
function getComboNameTH(type) {
    switch (type) {
        case 'single': return 'ใบเดี่ยว';
        case 'pair': return 'ไพ่คู่';
        case 'triple': return 'ไพ่ตอง';
        case 'sequence': return 'ไพ่เรียง';
        case '3pair': return '3 คู่เรียง';
        case '4oak': return 'สี่ตัด (4 ใบ)';
        case '4pair': return '4 คู่เรียง';
        default: return 'ไม่ระบุ';
    }
}
