"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCutPenalty = getCutPenalty;
exports.findBombsInHand = findBombsInHand;
exports.computeEndGamePenalties = computeEndGamePenalties;
// Get mid-game cut penalty
function getCutPenalty(combo) {
    if (combo.type === 'single') {
        const card = combo.cards[0];
        if (card.rank === 15) {
            // 2♣ / 2♠ (Black) = 10 chips, 2♦ / 2♥ (Red) = 20 chips
            return (card.suit === 1 || card.suit === 4) ? 10 : 20;
        }
    }
    else if (combo.type === 'pair') {
        if (combo.cards[0].rank === 15) {
            // Pair of 2s: Sum of individual 2 penalties
            let penalty = 0;
            for (const card of combo.cards) {
                penalty += (card.suit === 1 || card.suit === 4) ? 10 : 20;
            }
            return penalty;
        }
    }
    else if (combo.type === '3pair') {
        return 20;
    }
    else if (combo.type === '4oak') {
        return 30;
    }
    else if (combo.type === '4pair') {
        return 40;
    }
    return 0;
}
// Find unused bombs in remaining hand
function findBombsInHand(hand) {
    let bombPenalty = 0;
    // Group cards by rank
    const rankGroups = {};
    for (const c of hand) {
        if (!rankGroups[c.rank])
            rankGroups[c.rank] = [];
        rankGroups[c.rank].push(c);
    }
    // 1. Detect Four of a Kind (4oak)
    const oakRanks = [];
    for (const rStr in rankGroups) {
        const r = Number(rStr);
        if (rankGroups[r].length === 4) {
            bombPenalty += 30; // 30 chips
            oakRanks.push(r);
        }
    }
    // Find ranks with at least a pair (excluding ranks used in 4oak)
    const remainingPairs = [];
    for (const rStr in rankGroups) {
        const r = Number(rStr);
        if (oakRanks.includes(r))
            continue;
        if (rankGroups[r].length >= 2) {
            remainingPairs.push(r);
        }
    }
    remainingPairs.sort((a, b) => a - b);
    // 2. Detect 4 consecutive pairs (4pair)
    let i = 0;
    while (i < remainingPairs.length) {
        if (i + 3 < remainingPairs.length &&
            remainingPairs[i + 1] === remainingPairs[i] + 1 &&
            remainingPairs[i + 2] === remainingPairs[i] + 2 &&
            remainingPairs[i + 3] === remainingPairs[i] + 3 &&
            remainingPairs[i + 3] !== 15 // 2s cannot be in consecutive pairs
        ) {
            bombPenalty += 40; // 40 chips
            remainingPairs.splice(i, 4); // Remove these ranks from consideration
        }
        else {
            i++;
        }
    }
    // 3. Detect 3 consecutive pairs (3pair)
    i = 0;
    while (i < remainingPairs.length) {
        if (i + 2 < remainingPairs.length &&
            remainingPairs[i + 1] === remainingPairs[i] + 1 &&
            remainingPairs[i + 2] === remainingPairs[i] + 2 &&
            remainingPairs[i + 2] !== 15 // 2s cannot be in consecutive pairs
        ) {
            bombPenalty += 20; // 20 chips
            remainingPairs.splice(i, 3);
        }
        else {
            i++;
        }
    }
    return bombPenalty;
}
// Compute end game adjustments
function computeEndGamePenalties(players, winnerId, collusionId) {
    const deltas = {};
    // Initialize deltas to 0
    for (const pid of Object.keys(players)) {
        deltas[pid] = 0;
    }
    let totalLoserDeductions = 0;
    const loserPenalties = {};
    for (const pid of Object.keys(players)) {
        if (pid === winnerId)
            continue;
        const player = players[pid];
        const hand = player.hand;
        const count = hand.length;
        // Base card penalty: 1 chip per card
        let base = count;
        // Pig penalty (หมูเน่า)
        let pigs = 0;
        for (const card of hand) {
            if (card.rank === 15) {
                pigs += (card.suit === 1 || card.suit === 4) ? 10 : 20;
            }
        }
        // Bomb penalty (ระเบิดค้างมือ)
        const bombs = findBombsInHand(hand);
        let penalty = base + pigs + bombs;
        // Frozen (แช่แข็ง / Cóng) - player never played a single card (13 cards left)
        const isFrozen = (count === 13);
        if (isFrozen) {
            penalty = penalty * 2;
        }
        loserPenalties[pid] = penalty;
        totalLoserDeductions += penalty;
    }
    // Apply collusion adjustment if applicable
    if (collusionId && players[collusionId] && collusionId !== winnerId) {
        // Collusion player pays for EVERYONE
        for (const pid of Object.keys(loserPenalties)) {
            if (pid === collusionId) {
                deltas[pid] = -totalLoserDeductions;
            }
            else {
                deltas[pid] = 0; // pays nothing
            }
        }
        deltas[winnerId] = totalLoserDeductions;
    }
    else {
        // Normal payment: everyone pays their own penalty
        for (const pid of Object.keys(loserPenalties)) {
            deltas[pid] = -loserPenalties[pid];
        }
        deltas[winnerId] = totalLoserDeductions;
    }
    return deltas;
}
