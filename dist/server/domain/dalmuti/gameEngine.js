"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startGame = startGame;
exports.playCards = playCards;
exports.passTurn = passTurn;
exports.callRevolution = callRevolution;
exports.submitTaxes = submitTaxes;
exports.returnTaxes = returnTaxes;
exports.processDalmutiBotAction = processDalmutiBotAction;
const deckBuilder_1 = require("./deckBuilder");
const MIN_PLAYERS = 4;
function startGame(room) {
    const playerIds = Object.keys(room.players);
    if (playerIds.length < MIN_PLAYERS)
        return false;
    room.roundNum = 1;
    room.logs.push(`=== เริ่มเกม! รอบที่ 1 ===`);
    // Assign initial random order
    room.playerOrder = (0, deckBuilder_1.shuffle)(playerIds);
    dealCards(room);
    // In Round 1, we normally draw for positions. For simplicity, random order is Dalmuti -> Peon.
    assignInitialPositions(room);
    // First round has NO taxation
    startPlayingPhase(room);
    return true;
}
function dealCards(room) {
    const deck = (0, deckBuilder_1.buildDeck)();
    const playerIds = room.playerOrder;
    // Clear hands
    playerIds.forEach(id => room.players[id].hand = []);
    // Deal
    let i = 0;
    while (deck.length > 0) {
        const card = deck.pop();
        room.players[playerIds[i]].hand.push(card);
        i = (i + 1) % playerIds.length;
    }
    // Sort
    playerIds.forEach(id => {
        room.players[id].hand = (0, deckBuilder_1.sortHand)(room.players[id].hand);
        room.players[id].hasFinishedRound = false;
    });
}
function assignInitialPositions(room) {
    const numPlayers = room.playerOrder.length;
    room.playerOrder.forEach((id, index) => {
        if (index === 0)
            room.players[id].position = 'GREATER_DALMUTI';
        else if (index === 1)
            room.players[id].position = 'LESSER_DALMUTI';
        else if (index === numPlayers - 2)
            room.players[id].position = 'LESSER_PEON';
        else if (index === numPlayers - 1)
            room.players[id].position = 'GREATER_PEON';
        else
            room.players[id].position = 'NEUTRAL';
    });
    room.logs.push(`จัดลำดับตำแหน่งทางสังคมแบบสุ่มในรอบแรกเสร็จสิ้น`);
}
function startPlayingPhase(room) {
    room.phase = 'PLAYING';
    room.pile = [];
    room.lastValidPlay = null;
    room.passedPlayers = [];
    room.finishOrder = [];
    // Greater Dalmuti starts
    const greaterDalmutiId = room.playerOrder.find(id => room.players[id].position === 'GREATER_DALMUTI') || room.playerOrder[0];
    room.currentPlayerIndex = room.playerOrder.indexOf(greaterDalmutiId);
    room.logs.push(`ตาของ Greater Dalmuti: ${room.players[greaterDalmutiId].name}`);
}
function playCards(room, playerId, cardIds) {
    if (room.phase !== 'PLAYING')
        return false;
    if (room.playerOrder[room.currentPlayerIndex] !== playerId)
        return false;
    const player = room.players[playerId];
    if (cardIds.length === 0)
        return false;
    // Find selected cards
    const selectedCards = [];
    for (const cid of cardIds) {
        const card = player.hand.find(c => c.id === cid);
        if (!card)
            return false;
        selectedCards.push(card);
    }
    // Validate Jester logic
    // A valid play is either:
    // 1. All cards are the same rank
    // 2. Some cards are rank X, and the rest are Jesters (rank 13) acting as rank X
    // 3. Jesters played by themselves (acting as rank 13)
    let effectiveRank = 13;
    const nonJesters = selectedCards.filter(c => c.rank !== 13);
    const jesters = selectedCards.filter(c => c.rank === 13);
    if (nonJesters.length > 0) {
        const baseRank = nonJesters[0].rank;
        if (!nonJesters.every(c => c.rank === baseRank))
            return false; // Mixing different ranks is not allowed
        effectiveRank = baseRank;
    }
    else {
        // Only jesters
        effectiveRank = 13;
    }
    const count = selectedCards.length;
    // Validate against last play
    if (room.lastValidPlay) {
        if (count !== room.lastValidPlay.count)
            return false; // Must match count
        if (effectiveRank >= room.lastValidPlay.effectiveRank)
            return false; // Must be lower rank (better)
    }
    // Apply play
    room.pile.push({
        playerId,
        cards: selectedCards,
        effectiveRank,
        count
    });
    room.lastValidPlay = { playerId, cards: selectedCards, effectiveRank, count };
    // Remove cards from hand
    player.hand = player.hand.filter(c => !cardIds.includes(c.id));
    const cardNames = nonJesters.length > 0 ? nonJesters[0].nameTH : 'ตัวตลก';
    const displayCount = count > 1 ? ` ${count} ใบ` : '';
    room.logs.push(`${player.name} ลง ${cardNames}${displayCount} (Rank ${effectiveRank})`);
    // Clear passed players because a new play was made
    room.passedPlayers = [];
    checkPlayerFinished(room, playerId);
    advanceTurn(room);
    return true;
}
function passTurn(room, playerId) {
    if (room.phase !== 'PLAYING')
        return false;
    if (room.playerOrder[room.currentPlayerIndex] !== playerId)
        return false;
    if (!room.lastValidPlay)
        return false; // CANNOT PASS ON A NEW TRICK (MUST START WITH A CARD PLAY)
    room.logs.push(`${room.players[playerId].name} ขอผ่าน`);
    room.passedPlayers.push(playerId);
    advanceTurn(room);
    return true;
}
function advanceTurn(room) {
    let nextIdx = (room.currentPlayerIndex + 1) % room.playerOrder.length;
    let loops = 0;
    while (loops < room.playerOrder.length) {
        const nextPlayerId = room.playerOrder[nextIdx];
        // Check if the round trick is over (everyone else passed or has finished)
        // Trick is over if the next player is the one who played the last valid play 
        // OR if everyone has passed/finished and it's back to someone alive
        if (room.lastValidPlay && room.lastValidPlay.playerId === nextPlayerId) {
            endTrick(room, nextPlayerId);
            return;
        }
        if (!room.players[nextPlayerId].hasFinishedRound && !room.passedPlayers.includes(nextPlayerId)) {
            room.currentPlayerIndex = nextIdx;
            return; // Found next valid player
        }
        nextIdx = (nextIdx + 1) % room.playerOrder.length;
        loops++;
    }
    // If we reach here, it means no one can play (e.g. the person who won the trick just finished their hand)
    // Find the next available player to start a new trick
    if (room.lastValidPlay) {
        let nextStarter = room.lastValidPlay.playerId;
        // If the person who won the trick is finished, the next person to their left starts
        if (room.players[nextStarter].hasFinishedRound) {
            const idx = room.playerOrder.indexOf(nextStarter);
            let j = 1;
            while (j < room.playerOrder.length) {
                const potential = room.playerOrder[(idx + j) % room.playerOrder.length];
                if (!room.players[potential].hasFinishedRound) {
                    nextStarter = potential;
                    break;
                }
                j++;
            }
        }
        endTrick(room, nextStarter);
    }
}
function endTrick(room, winnerId) {
    room.lastValidPlay = null;
    room.passedPlayers = [];
    let nextStarter = winnerId;
    if (room.players[winnerId].hasFinishedRound) {
        const idx = room.playerOrder.indexOf(winnerId);
        let j = 1;
        while (j < room.playerOrder.length) {
            const potential = room.playerOrder[(idx + j) % room.playerOrder.length];
            if (!room.players[potential].hasFinishedRound) {
                nextStarter = potential;
                break;
            }
            j++;
        }
    }
    room.currentPlayerIndex = room.playerOrder.indexOf(nextStarter);
    room.logs.push(`เคลียร์กองไพ่ - ${room.players[nextStarter].name} ได้สิทธิ์ลงไพ่ใหม่${nextStarter !== winnerId ? ' (สืบทอด)' : ''}`);
}
function checkPlayerFinished(room, playerId) {
    const player = room.players[playerId];
    if (player.hand.length === 0 && !player.hasFinishedRound) {
        player.hasFinishedRound = true;
        room.finishOrder.push(playerId);
        room.logs.push(`🎉 ${player.name} ไพ่หมดมือเป็นคนที่ ${room.finishOrder.length}!`);
        // Check if round is over (all but one finished)
        const activePlayers = room.playerOrder.filter(id => !room.players[id].hasFinishedRound);
        if (activePlayers.length <= 1) {
            if (activePlayers.length === 1) {
                room.finishOrder.push(activePlayers[0]);
                room.players[activePlayers[0]].hasFinishedRound = true;
            }
            endRound(room);
        }
    }
}
function endRound(room) {
    room.logs.push(`=== จบรอบที่ ${room.roundNum} ===`);
    // Re-assign ranks based on finish order
    const numPlayers = room.finishOrder.length;
    const oldPositions = { ...room.players }; // For reference if needed
    room.finishOrder.forEach((id, index) => {
        const player = room.players[id];
        let newPos = 'NEUTRAL';
        if (index === 0)
            newPos = 'GREATER_DALMUTI';
        else if (index === 1)
            newPos = 'LESSER_DALMUTI';
        else if (index === numPlayers - 2)
            newPos = 'LESSER_PEON';
        else if (index === numPlayers - 1)
            newPos = 'GREATER_PEON';
        player.position = newPos;
        // Score
        player.score += (numPlayers - index); // Basic scoring: max points to Dalmuti
    });
    // Re-order playerOrder by new rank
    room.playerOrder = [...room.finishOrder];
    // Check if someone reached target score (20 points)
    const matchWinner = Object.values(room.players).find(p => p.score >= 20);
    if (matchWinner) {
        room.phase = 'GAME_OVER';
        room.logs.push(`🏆 แมตช์สิ้นสุด! ${matchWinner.name} ทำคะแนนสะสมได้ ${matchWinner.score} คะแนน (เกิน 20 คะแนน) เป็นผู้ชนะสูงสุด!`);
        return;
    }
    // Prepare for next round
    room.roundNum++;
    dealCards(room);
    // Automatic Taxation
    room.phase = 'TAXATION';
    room.taxation = {
        greaterPeonToDalmuti: [],
        lesserPeonToDalmuti: [],
        greaterDalmutiToPeon: [],
        lesserDalmutiToPeon: [],
        isRevolution: false,
    };
    room.logs.push(`เริ่มช่วงชำระภาษี - รอ Greater Peon ว่าจะก่อกบฏ (Revolution) หรือไม่`);
}
// ================= TAXATION & REVOLUTION =================
function callRevolution(room, playerId, useJesters) {
    if (room.phase !== 'TAXATION')
        return false;
    const player = room.players[playerId];
    if (!player)
        return false;
    const jesterCards = player.hand.filter(c => c.rank === 13);
    if (jesterCards.length < 2)
        return false; // Must have BOTH Jesters to declare a Revolution
    if (player.position === 'GREATER_PEON') {
        room.logs.push(`⚔️ ${player.name} ทำการปฏิวัติใหญ่ (Greater Revolution)! สลับตำแหน่งชนชั้นทุกคน`);
        room.playerOrder.reverse();
        room.playerOrder.forEach((id, index) => {
            const p = room.players[id];
            if (index === 0)
                p.position = 'GREATER_DALMUTI';
            else if (index === 1)
                p.position = 'LESSER_DALMUTI';
            else if (index === room.playerOrder.length - 2)
                p.position = 'LESSER_PEON';
            else if (index === room.playerOrder.length - 1)
                p.position = 'GREATER_PEON';
            else
                p.position = 'NEUTRAL';
        });
    }
    else {
        room.logs.push(`🚨 ${player.name} ประกาศกบฏ (Revolution)! ยกเลิกการเก็บภาษีในรอบนี้`);
    }
    // Skip taxation
    startPlayingPhase(room);
    return true;
}
function submitTaxes(room) {
    if (room.phase !== 'TAXATION')
        return;
    // Idempotency guard: if taxes already collected, do nothing
    if (room.taxation.greaterPeonToDalmuti.length > 0)
        return;
    // Auto-pick best cards from peons
    const greaterPeonId = room.playerOrder[room.playerOrder.length - 1];
    const lesserPeonId = room.playerOrder[room.playerOrder.length - 2];
    const gPeon = room.players[greaterPeonId];
    const lPeon = room.players[lesserPeonId];
    const gTaxes = gPeon.hand.splice(0, 2);
    const lTaxes = lPeon.hand.splice(0, 1);
    room.taxation.greaterPeonToDalmuti = gTaxes;
    room.taxation.lesserPeonToDalmuti = lTaxes;
    room.logs.push(`Peon ได้ส่งบรรณาการไพ่ที่ดีที่สุดให้ Dalmuti แล้ว`);
}
function returnTaxes(room, dalmutiId, cardIds) {
    if (room.phase !== 'TAXATION')
        return false;
    const dalmuti = room.players[dalmutiId];
    if (dalmuti.position === 'GREATER_DALMUTI') {
        if (cardIds.length !== 2)
            return false;
        // Idempotency guard: already returned
        if (room.taxation.greaterDalmutiToPeon.length > 0)
            return false;
        room.taxation.greaterDalmutiToPeon = cardIds.map(id => dalmuti.hand.find(c => c.id === id)).filter(Boolean);
        if (room.taxation.greaterDalmutiToPeon.length !== 2) {
            // Card IDs not found in hand — invalid, rollback
            room.taxation.greaterDalmutiToPeon = [];
            return false;
        }
        dalmuti.hand = dalmuti.hand.filter(c => !cardIds.includes(c.id));
    }
    else if (dalmuti.position === 'LESSER_DALMUTI') {
        if (cardIds.length !== 1)
            return false;
        // Idempotency guard: already returned
        if (room.taxation.lesserDalmutiToPeon.length > 0)
            return false;
        room.taxation.lesserDalmutiToPeon = cardIds.map(id => dalmuti.hand.find(c => c.id === id)).filter(Boolean);
        if (room.taxation.lesserDalmutiToPeon.length !== 1) {
            room.taxation.lesserDalmutiToPeon = [];
            return false;
        }
        dalmuti.hand = dalmuti.hand.filter(c => !cardIds.includes(c.id));
    }
    else {
        return false;
    }
    if (room.taxation.greaterDalmutiToPeon.length === 2 && room.taxation.lesserDalmutiToPeon.length === 1) {
        resolveTaxes(room);
    }
    return true;
}
function resolveTaxes(room) {
    const gDalmutiId = room.playerOrder[0];
    const lDalmutiId = room.playerOrder[1];
    const lPeonId = room.playerOrder[room.playerOrder.length - 2];
    const gPeonId = room.playerOrder[room.playerOrder.length - 1];
    // Give to Dalmutis
    room.players[gDalmutiId].hand.push(...room.taxation.greaterPeonToDalmuti);
    room.players[lDalmutiId].hand.push(...room.taxation.lesserPeonToDalmuti);
    // Give to Peons
    room.players[gPeonId].hand.push(...room.taxation.greaterDalmutiToPeon);
    room.players[lPeonId].hand.push(...room.taxation.lesserDalmutiToPeon);
    // Re-sort hands
    [gDalmutiId, lDalmutiId, lPeonId, gPeonId].forEach(id => {
        room.players[id].hand = (0, deckBuilder_1.sortHand)(room.players[id].hand);
    });
    room.logs.push(`การชำระภาษีเสร็จสิ้น เริ่มเล่นได้!`);
    startPlayingPhase(room);
}
function processDalmutiBotAction(room, onUpdate) {
    if (room.phase === 'GAME_OVER')
        return;
    // 1. Taxation Phase
    if (room.phase === 'TAXATION') {
        const peonsPaid = room.taxation.greaterPeonToDalmuti.length > 0;
        if (!peonsPaid) {
            const greaterPeonId = room.playerOrder[room.playerOrder.length - 1];
            if (greaterPeonId && greaterPeonId.startsWith('bot_')) {
                submitTaxes(room);
                onUpdate();
            }
            return;
        }
        const gDalmutiId = room.playerOrder[0];
        const lDalmutiId = room.playerOrder[1];
        if (gDalmutiId && gDalmutiId.startsWith('bot_') && room.taxation.greaterDalmutiToPeon.length === 0) {
            const bot = room.players[gDalmutiId];
            const sortedHand = [...bot.hand].sort((a, b) => {
                if (a.rank === 13)
                    return 1;
                if (b.rank === 13)
                    return -1;
                return b.rank - a.rank;
            });
            const cardsToReturn = sortedHand.slice(0, 2);
            returnTaxes(room, gDalmutiId, cardsToReturn.map(c => c.id));
            onUpdate();
            return;
        }
        if (lDalmutiId && lDalmutiId.startsWith('bot_') && room.taxation.lesserDalmutiToPeon.length === 0) {
            const bot = room.players[lDalmutiId];
            const sortedHand = [...bot.hand].sort((a, b) => {
                if (a.rank === 13)
                    return 1;
                if (b.rank === 13)
                    return -1;
                return b.rank - a.rank;
            });
            const cardsToReturn = sortedHand.slice(0, 1);
            returnTaxes(room, lDalmutiId, cardsToReturn.map(c => c.id));
            onUpdate();
            return;
        }
        return;
    }
    // 2. Playing Phase
    if (room.phase === 'PLAYING') {
        const botId = room.playerOrder[room.currentPlayerIndex];
        if (botId && botId.startsWith('bot_')) {
            const bot = room.players[botId];
            if (!bot || bot.hasFinishedRound || bot.hand.length === 0)
                return;
            const groups = {};
            const jesters = [];
            bot.hand.forEach(c => {
                if (c.rank === 13) {
                    jesters.push(c);
                }
                else {
                    if (!groups[c.rank])
                        groups[c.rank] = [];
                    groups[c.rank].push(c);
                }
            });
            const lastPlay = room.lastValidPlay;
            if (!lastPlay) {
                const ranks = Object.keys(groups).map(Number).sort((a, b) => b - a);
                if (ranks.length > 0) {
                    const worstRank = ranks[0];
                    const cardsToPlay = groups[worstRank];
                    playCards(room, botId, cardsToPlay.map(c => c.id));
                    onUpdate();
                }
                else if (jesters.length > 0) {
                    playCards(room, botId, [jesters[0].id]);
                    onUpdate();
                }
                return;
            }
            const targetCount = lastPlay.count;
            const targetRank = lastPlay.effectiveRank;
            let playSuccess = false;
            for (let r = targetRank - 1; r >= 1; r--) {
                const group = groups[r] || [];
                const availableCount = group.length + jesters.length;
                if (availableCount >= targetCount) {
                    const selected = [];
                    const groupUseCount = Math.min(group.length, targetCount);
                    for (let i = 0; i < groupUseCount; i++) {
                        selected.push(group[i]);
                    }
                    const jesterUseCount = targetCount - selected.length;
                    for (let i = 0; i < jesterUseCount; i++) {
                        selected.push(jesters[i]);
                    }
                    const success = playCards(room, botId, selected.map(c => c.id));
                    if (success) {
                        onUpdate();
                        playSuccess = true;
                        break;
                    }
                }
            }
            if (!playSuccess) {
                passTurn(room, botId);
                onUpdate();
            }
        }
    }
}
