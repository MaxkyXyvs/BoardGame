"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shuffleDeck = shuffleDeck;
exports.createInitialDeck = createInitialDeck;
exports.startGame = startGame;
exports.drawCard = drawCard;
exports.defuseKitten = defuseKitten;
exports.playCard = playCard;
exports.playNope = playNope;
exports.resolvePendingAction = resolvePendingAction;
exports.giveFavor = giveFavor;
exports.processEKBotAction = processEKBotAction;
// Constants for initial deck generation
const DECK_CONFIG = {
    DEFUSE: 6,
    SEE_THE_FUTURE: 5,
    SHUFFLE: 4,
    SKIP: 4,
    NOPE: 5,
    ATTACK: 4,
    FAVOR: 4,
    CAT_1: 4,
    CAT_2: 4,
    CAT_3: 4,
    CAT_4: 4,
    CAT_5: 4,
};
const CARD_NAMES = {
    EXPLODING_KITTEN: 'แมวระเบิด',
    DEFUSE: 'ปลดชนวน',
    SEE_THE_FUTURE: 'มองอนาคต',
    SHUFFLE: 'สับไพ่',
    SKIP: 'ข้ามเทิร์น',
    NOPE: 'ปฏิเสธ',
    ATTACK: 'โจมตี',
    FAVOR: 'ขอของ',
    CAT_1: 'แมวแตงโม',
    CAT_2: 'แมวทาโก้',
    CAT_3: 'แมวมีเครา',
    CAT_4: 'แมวมันฝรั่ง',
    CAT_5: 'แมวสายรุ้ง',
};
// Utilities
function generateId() {
    return Math.random().toString(36).substring(2, 9);
}
function shuffleDeck(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}
function createInitialDeck() {
    const deck = [];
    for (const [typeStr, count] of Object.entries(DECK_CONFIG)) {
        const type = typeStr;
        for (let i = 0; i < count; i++) {
            deck.push({
                id: generateId(),
                type,
                name: CARD_NAMES[type],
            });
        }
    }
    return shuffleDeck(deck);
}
function startGame(room) {
    const playerIds = Object.keys(room.players);
    if (playerIds.length < 2 || playerIds.length > 5) {
        return false;
    }
    // Generate initial deck without Exploding Kittens and 1 Defuse per player
    let deck = createInitialDeck();
    // Extract Defuse cards to give 1 to each player
    const defuseCards = deck.filter(c => c.type === 'DEFUSE');
    deck = deck.filter(c => c.type !== 'DEFUSE');
    playerIds.forEach((pid) => {
        const player = room.players[pid];
        player.hand = [];
        player.isAlive = true;
        // Give 1 Defuse
        const defuse = defuseCards.pop();
        if (defuse)
            player.hand.push(defuse);
        // Give 4 random cards
        for (let i = 0; i < 4; i++) {
            const card = deck.pop();
            if (card)
                player.hand.push(card);
        }
    });
    // Put remaining Defuse cards back
    deck.push(...defuseCards);
    // Insert Exploding Kittens (players - 1)
    const kittensToInsert = playerIds.length - 1;
    for (let i = 0; i < kittensToInsert; i++) {
        deck.push({
            id: generateId(),
            type: 'EXPLODING_KITTEN',
            name: CARD_NAMES['EXPLODING_KITTEN']
        });
    }
    // Final shuffle
    room.deck = shuffleDeck(deck);
    room.discardPile = [];
    room.playerOrder = shuffleDeck([...playerIds]); // Shuffle order
    room.currentPlayerIndex = 0;
    room.phase = 'PLAYING';
    room.turnsRemaining = 1;
    room.winnerId = null;
    room.logs.push('เกมแมวระเบิดเริ่มแล้ว!');
    return true;
}
function drawCard(room, playerId) {
    if (room.phase !== 'PLAYING')
        return false;
    const currentPid = room.playerOrder[room.currentPlayerIndex];
    if (playerId !== currentPid)
        return false;
    const card = room.deck.pop();
    if (!card)
        return false;
    room.logs.push(`${room.players[playerId].name} จั่วไพ่ 1 ใบ`);
    if (card.type === 'EXPLODING_KITTEN') {
        room.drawnKitten = card;
        // Check if player has DEFUSE
        const hasDefuse = room.players[playerId].hand.some(c => c.type === 'DEFUSE');
        if (hasDefuse) {
            room.phase = 'WAITING_FOR_DEFUSE';
            room.defusingPlayerId = playerId;
            room.logs.push(`⚠️ ${room.players[playerId].name} จั่วได้แมวระเบิด! รอการปลดชนวน...`);
        }
        else {
            // Player dies
            room.players[playerId].isAlive = false;
            room.logs.push(`💥 BOOM! ${room.players[playerId].name} โดนแมวระเบิดตาย!`);
            // Put their hand in discard pile
            room.discardPile.push(...room.players[playerId].hand, card);
            room.players[playerId].hand = [];
            endTurn(room);
            checkWinCondition(room);
        }
    }
    else {
        // Normal draw
        room.players[playerId].hand.push(card);
        endTurn(room);
    }
    return true;
}
function defuseKitten(room, playerId, insertIndex) {
    if (room.phase !== 'WAITING_FOR_DEFUSE' || room.defusingPlayerId !== playerId || !room.drawnKitten) {
        return false;
    }
    const player = room.players[playerId];
    const defuseIndex = player.hand.findIndex(c => c.type === 'DEFUSE');
    if (defuseIndex === -1)
        return false;
    const defuseCard = player.hand.splice(defuseIndex, 1)[0];
    room.discardPile.push(defuseCard);
    // insertIndex is from top of deck. 0 = top, deck.length = bottom
    // Since deck.pop() takes from the END of the array, top of deck is deck.length
    // To make it intuitive, let's say insertIndex 0 is top (end of array)
    // insertIndex = 0 -> splice at deck.length
    // insertIndex = 1 -> splice at deck.length - 1
    // etc.
    let actualIndex = room.deck.length - insertIndex;
    if (actualIndex < 0)
        actualIndex = 0;
    if (actualIndex > room.deck.length)
        actualIndex = room.deck.length;
    room.deck.splice(actualIndex, 0, room.drawnKitten);
    room.logs.push(`${player.name} รอดตายด้วยไพ่ปลดชนวน และซ่อนแมวระเบิดกลับเข้ากอง!`);
    room.drawnKitten = null;
    room.defusingPlayerId = null;
    room.phase = 'PLAYING';
    endTurn(room);
    return true;
}
function endTurn(room) {
    room.turnsRemaining -= 1;
    if (room.turnsRemaining <= 0) {
        // Next player
        do {
            room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.playerOrder.length;
        } while (!room.players[room.playerOrder[room.currentPlayerIndex]].isAlive);
        room.turnsRemaining = 1;
    }
}
function checkWinCondition(room) {
    const alivePlayers = room.playerOrder.filter(pid => room.players[pid].isAlive);
    if (alivePlayers.length === 1) {
        room.phase = 'GAME_OVER';
        room.winnerId = alivePlayers[0];
        room.logs.push(`🏆 ${room.players[room.winnerId].name} ชนะเกม! เป็นผู้รอดชีวิตคนสุดท้าย`);
    }
}
function playCard(room, playerId, cardIds, targetId) {
    if (room.phase !== 'PLAYING')
        return false;
    // Any player can Nope, but we handle Nope via a different event maybe, or here?
    // Let's say only current player can play normal cards.
    const currentPid = room.playerOrder[room.currentPlayerIndex];
    if (playerId !== currentPid)
        return false;
    const player = room.players[playerId];
    // Get the actual cards
    const cardsToPlay = cardIds.map(id => player.hand.find(c => c.id === id)).filter(c => c !== undefined);
    if (cardsToPlay.length !== cardIds.length || cardsToPlay.length === 0)
        return false;
    // Single card action
    if (cardsToPlay.length === 1) {
        const card = cardsToPlay[0];
        const allowedSingleActions = ['SEE_THE_FUTURE', 'SHUFFLE', 'SKIP', 'ATTACK', 'FAVOR'];
        if (!allowedSingleActions.includes(card.type))
            return false;
        // Remove from hand
        player.hand = player.hand.filter(c => c.id !== card.id);
        // Set up pending action for NOPE window
        room.pendingAction = {
            id: generateId(),
            playerId,
            cardPlayed: card,
            targetId,
            cardsToPlay
        };
        room.phase = 'WAITING_FOR_NOPE';
        room.nopeCount = 0;
        room.nopeTimeoutAt = Date.now() + 3000;
        room.logs.push(`${player.name} ใช้ไพ่ ${card.name} (รอการ Nope 3 วิ...)`);
        return true;
    }
    // Pairs Combo (matching 2 cards) to steal a random card from a target player
    if (cardsToPlay.length === 2) {
        const card1 = cardsToPlay[0];
        const card2 = cardsToPlay[1];
        if (card1.type !== card2.type)
            return false; // Must be matching cards
        if (!targetId || !room.players[targetId] || !room.players[targetId].isAlive || targetId === playerId)
            return false; // Must have valid alive target
        // Remove from hand
        player.hand = player.hand.filter(c => !cardIds.includes(c.id));
        // Set up pending action
        room.pendingAction = {
            id: generateId(),
            playerId,
            cardPlayed: {
                id: generateId(),
                type: card1.type,
                name: `คู่รัก ${card1.name}`
            },
            targetId,
            cardsToPlay
        };
        room.phase = 'WAITING_FOR_NOPE';
        room.nopeCount = 0;
        room.nopeTimeoutAt = Date.now() + 3000;
        room.logs.push(`${player.name} ลงไพ่คู่ ${card1.name} เล็งขโมยการ์ดจาก ${room.players[targetId].name} (รอการ Nope 3 วิ...)`);
        return true;
    }
    return false;
}
function playNope(room, playerId, cardId) {
    if (room.phase !== 'WAITING_FOR_NOPE' || !room.pendingAction)
        return false;
    const player = room.players[playerId];
    const nopeIndex = player.hand.findIndex(c => c.id === cardId && c.type === 'NOPE');
    if (nopeIndex === -1)
        return false;
    const nopeCard = player.hand.splice(nopeIndex, 1)[0];
    room.discardPile.push(nopeCard);
    room.nopeCount += 1;
    room.nopeTimeoutAt = Date.now() + 3000; // Extend timer
    const isCanceled = room.nopeCount % 2 !== 0;
    const statusStr = isCanceled ? 'ถูกยกเลิก!' : 'กลับมาทำงานอีกครั้ง!';
    room.logs.push(`${player.name} ใช้ไพ่ Nope! (${statusStr})`);
    return true;
}
function resolvePendingAction(room) {
    if (room.phase !== 'WAITING_FOR_NOPE' || !room.pendingAction)
        return;
    const action = room.pendingAction;
    const isCanceled = room.nopeCount % 2 !== 0;
    room.discardPile.push(...action.cardsToPlay);
    room.phase = 'PLAYING';
    room.pendingAction = null;
    room.nopeTimeoutAt = null;
    if (isCanceled) {
        room.logs.push(`ผลของการ์ด ${action.cardPlayed.name} ถูกยกเลิก!`);
        return;
    }
    // Execute Action
    const type = action.cardPlayed.type;
    if (type === 'SEE_THE_FUTURE') {
        // Reveal top 3 cards to player secretly. 
        // We can do this by setting a state or emitting an event.
        // For simplicity, we just add a log that they looked. The UI can fetch the state.
        room.logs.push(`${room.players[action.playerId].name} แอบดูอนาคต 3 ใบแรก`);
    }
    else if (type === 'SHUFFLE') {
        shuffleDeck(room.deck);
        room.logs.push(`${room.players[action.playerId].name} สับกองไพ่`);
    }
    else if (type === 'SKIP') {
        room.logs.push(`${room.players[action.playerId].name} ข้ามเทิร์นตัวเอง`);
        endTurn(room);
    }
    else if (type === 'ATTACK') {
        const currentRemaining = room.turnsRemaining;
        // Standard rule: current player ends their turn(s) and passes all remaining + 2 to the next player
        // If currentRemaining is 1 (normal turn), next player takes 2.
        // If currentRemaining is 2 (e.g. attacked, first turn), they end this turn (leaving 1), so next takes 1 + 2 = 3.
        // Formula: finalTurns = (currentRemaining > 1 ? (currentRemaining - 1) : 0) + 2
        const finalTurns = (currentRemaining > 1 ? (currentRemaining - 1) : 0) + 2;
        room.turnsRemaining = 0; // Clear for current player
        // Find next player
        do {
            room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.playerOrder.length;
        } while (!room.players[room.playerOrder[room.currentPlayerIndex]].isAlive);
        room.turnsRemaining = finalTurns;
        room.logs.push(`${room.players[action.playerId].name} จบเทิร์นและบังคับให้ ${room.players[room.playerOrder[room.currentPlayerIndex]].name} เล่น ${finalTurns} เทิร์น! ⚔️`);
    }
    else if (type === 'FAVOR') {
        if (action.targetId && room.players[action.targetId] && room.players[action.targetId].isAlive && room.players[action.targetId].hand.length > 0) {
            room.phase = 'WAITING_FOR_FAVOR';
            room.favorRequesterId = action.playerId;
            room.favorTargetId = action.targetId;
            room.logs.push(`${room.players[action.playerId].name} ขอไพ่ 1 ใบจาก ${room.players[action.targetId].name}`);
        }
        else {
            room.logs.push(`Favor ล้มเหลว เพราะเป้าหมายไม่มีไพ่หรือไม่อยู่ในเกม`);
        }
    }
    else if (action.cardsToPlay.length === 2) {
        // Pairs combo
        const target = room.players[action.targetId];
        if (target && target.hand.length > 0) {
            const randIdx = Math.floor(Math.random() * target.hand.length);
            const stolenCard = target.hand.splice(randIdx, 1)[0];
            room.players[action.playerId].hand.push(stolenCard);
            room.logs.push(`🃏 ${room.players[action.playerId].name} สุ่มขโมยการ์ด 1 ใบจาก ${target.name} สำเร็จ!`);
        }
        else {
            room.logs.push(`ขโมยการ์ดล้มเหลวเพราะ ${(target === null || target === void 0 ? void 0 : target.name) || 'เป้าหมาย'} ไม่มีไพ่บนมือ`);
        }
    }
}
function giveFavor(room, playerId, cardId) {
    if (room.phase !== 'WAITING_FOR_FAVOR' || room.favorTargetId !== playerId)
        return false;
    const target = room.players[playerId];
    const requester = room.players[room.favorRequesterId];
    const cardIndex = target.hand.findIndex(c => c.id === cardId);
    if (cardIndex === -1)
        return false;
    const card = target.hand.splice(cardIndex, 1)[0];
    requester.hand.push(card);
    room.logs.push(`${target.name} มอบไพ่ให้ ${requester.name} เรียบร้อยแล้ว`);
    room.phase = 'PLAYING';
    room.favorRequesterId = null;
    room.favorTargetId = null;
    return true;
}
function processEKBotAction(room, onUpdate) {
    if (room.phase === 'GAME_OVER')
        return;
    // 1. If waiting for Defuse
    if (room.phase === 'WAITING_FOR_DEFUSE') {
        const botId = room.defusingPlayerId;
        if (botId && botId.startsWith('bot_')) {
            const insertIndex = Math.floor(Math.random() * (room.deck.length + 1));
            defuseKitten(room, botId, insertIndex);
            onUpdate();
        }
        return;
    }
    // 2. If waiting for Favor
    if (room.phase === 'WAITING_FOR_FAVOR') {
        const botId = room.favorTargetId;
        if (botId && botId.startsWith('bot_')) {
            const bot = room.players[botId];
            if (bot && bot.hand.length > 0) {
                let nonDefuse = bot.hand.filter(c => c.type !== 'DEFUSE');
                const cardToGive = nonDefuse.length > 0
                    ? nonDefuse[Math.floor(Math.random() * nonDefuse.length)]
                    : bot.hand[0];
                giveFavor(room, botId, cardToGive.id);
                onUpdate();
            }
        }
        return;
    }
    // 3. If waiting for Nope
    if (room.phase === 'WAITING_FOR_NOPE') {
        const aliveBots = Object.values(room.players).filter(p => { var _a; return p.id.startsWith('bot_') && p.isAlive && p.id !== ((_a = room.pendingAction) === null || _a === void 0 ? void 0 : _a.playerId); });
        for (const bot of aliveBots) {
            const nopeCard = bot.hand.find(c => c.type === 'NOPE');
            if (nopeCard && Math.random() < 0.25) {
                playNope(room, bot.id, nopeCard.id);
                onUpdate();
                return;
            }
        }
        return;
    }
    // 4. Normal Playing turn
    if (room.phase === 'PLAYING') {
        const botId = room.playerOrder[room.currentPlayerIndex];
        if (botId && botId.startsWith('bot_')) {
            const bot = room.players[botId];
            if (!bot || !bot.isAlive)
                return;
            const skipCard = bot.hand.find(c => c.type === 'SKIP');
            const attackCard = bot.hand.find(c => c.type === 'ATTACK');
            const futureCard = bot.hand.find(c => c.type === 'SEE_THE_FUTURE');
            const shuffleCard = bot.hand.find(c => c.type === 'SHUFFLE');
            const favorCard = bot.hand.find(c => c.type === 'FAVOR');
            const cardTypeCounts = {};
            bot.hand.forEach(c => {
                if (c.type !== 'DEFUSE' && c.type !== 'NOPE') {
                    if (!cardTypeCounts[c.type])
                        cardTypeCounts[c.type] = [];
                    cardTypeCounts[c.type].push(c.id);
                }
            });
            const pairs = Object.values(cardTypeCounts).filter(ids => ids.length >= 2);
            const rand = Math.random();
            if ((skipCard || attackCard) && rand < 0.45) {
                const cardToPlay = attackCard || skipCard;
                if (cardToPlay) {
                    playCard(room, botId, [cardToPlay.id]);
                    onUpdate();
                    return;
                }
            }
            if (futureCard && rand < 0.35) {
                playCard(room, botId, [futureCard.id]);
                onUpdate();
                return;
            }
            if (shuffleCard && rand < 0.3) {
                playCard(room, botId, [shuffleCard.id]);
                onUpdate();
                return;
            }
            if (favorCard && rand < 0.3) {
                const targets = Object.values(room.players).filter(p => p.id !== botId && p.isAlive);
                if (targets.length > 0) {
                    const target = targets[Math.floor(Math.random() * targets.length)];
                    playCard(room, botId, [favorCard.id], target.id);
                    onUpdate();
                    return;
                }
            }
            if (pairs.length > 0 && rand < 0.35) {
                const pair = pairs[0];
                const targets = Object.values(room.players).filter(p => p.id !== botId && p.isAlive && p.hand.length > 0);
                if (targets.length > 0) {
                    const target = targets[Math.floor(Math.random() * targets.length)];
                    playCard(room, botId, [pair[0], pair[1]], target.id);
                    onUpdate();
                    return;
                }
            }
            drawCard(room, botId);
            onUpdate();
        }
    }
}
