"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCombination = getCombination;
exports.canBeat = canBeat;
exports.detectBomb = detectBomb;
exports.checkInstantWin = checkInstantWin;
function getCombination(cards) {
    if (cards.length === 0)
        return null;
    // Sort ascending by rank, then suit
    const sorted = [...cards].sort((a, b) => a.rank - b.rank || a.suit - b.suit);
    const len = sorted.length;
    // 1. Single
    if (len === 1) {
        const card = sorted[0];
        return {
            type: 'single',
            cards: sorted,
            power: card.rank * 10 + card.suit,
        };
    }
    // 2. Pair
    if (len === 2) {
        if (sorted[0].rank === sorted[1].rank) {
            return {
                type: 'pair',
                cards: sorted,
                power: sorted[1].rank * 10 + sorted[1].suit,
            };
        }
    }
    // 3. Triple
    if (len === 3) {
        if (sorted[0].rank === sorted[1].rank && sorted[1].rank === sorted[2].rank) {
            return {
                type: 'triple',
                cards: sorted,
                power: sorted[2].rank * 10 + sorted[2].suit,
            };
        }
    }
    // 4. Four of a Kind (4oak)
    if (len === 4) {
        if (sorted[0].rank === sorted[1].rank &&
            sorted[1].rank === sorted[2].rank &&
            sorted[2].rank === sorted[3].rank) {
            return {
                type: '4oak',
                cards: sorted,
                power: sorted[3].rank * 10 + sorted[3].suit,
            };
        }
    }
    // 5. 3 Consecutive Pairs
    if (len === 6) {
        const is3Pair = sorted[0].rank === sorted[1].rank &&
            sorted[2].rank === sorted[3].rank &&
            sorted[4].rank === sorted[5].rank &&
            sorted[2].rank === sorted[0].rank + 1 &&
            sorted[4].rank === sorted[2].rank + 1 &&
            sorted[4].rank !== 15; // 2 cannot be in sequence
        if (is3Pair) {
            return {
                type: '3pair',
                cards: sorted,
                power: sorted[5].rank * 10 + sorted[5].suit,
            };
        }
    }
    // 6. 4 Consecutive Pairs
    if (len === 8) {
        const is4Pair = sorted[0].rank === sorted[1].rank &&
            sorted[2].rank === sorted[3].rank &&
            sorted[4].rank === sorted[5].rank &&
            sorted[6].rank === sorted[7].rank &&
            sorted[2].rank === sorted[0].rank + 1 &&
            sorted[4].rank === sorted[2].rank + 1 &&
            sorted[6].rank === sorted[4].rank + 1 &&
            sorted[6].rank !== 15; // 2 cannot be in sequence
        if (is4Pair) {
            return {
                type: '4pair',
                cards: sorted,
                power: sorted[7].rank * 10 + sorted[7].suit,
            };
        }
    }
    // 7. Sequence (3+ cards)
    if (len >= 3) {
        // 2 cannot be in a sequence
        if (sorted[len - 1].rank !== 15) {
            let isSeq = true;
            for (let i = 1; i < len; i++) {
                if (sorted[i].rank !== sorted[i - 1].rank + 1) {
                    isSeq = false;
                    break;
                }
            }
            if (isSeq) {
                return {
                    type: 'sequence',
                    cards: sorted,
                    power: sorted[len - 1].rank * 10 + sorted[len - 1].suit,
                };
            }
        }
    }
    return null;
}
function canBeat(newCombo, oldCombo) {
    // If same type, compare power
    if (newCombo.type === oldCombo.type) {
        // For sequence, length must match
        if (newCombo.type === 'sequence' && newCombo.cards.length !== oldCombo.cards.length) {
            return false;
        }
        return newCombo.power > oldCombo.power;
    }
    // Special Bomb Cut Rules
    // 1. Cutting a Single 2
    if (oldCombo.type === 'single' && oldCombo.cards[0].rank === 15) {
        return ['3pair', '4oak', '4pair'].includes(newCombo.type);
    }
    // 2. Cutting a Pair of 2s
    if (oldCombo.type === 'pair' && oldCombo.cards[0].rank === 15) {
        return newCombo.type === '4pair';
    }
    // 3. Cutting a 3-pair Bomb
    if (oldCombo.type === '3pair') {
        return ['4oak', '4pair'].includes(newCombo.type);
    }
    // 4. Cutting a Four-of-a-kind (4oak) Bomb
    if (oldCombo.type === '4oak') {
        return newCombo.type === '4pair';
    }
    // Note: 4pair can only be cut by a higher 4pair, which is handled in the same-type check.
    return false;
}
function detectBomb(cards) {
    const combo = getCombination(cards);
    if (!combo)
        return null;
    if (combo.type === '3pair' || combo.type === '4oak' || combo.type === '4pair') {
        return {
            type: combo.type,
            rank: combo.cards[combo.cards.length - 1].rank,
        };
    }
    return null;
}
function checkInstantWin(hand, isFirstGame) {
    if (hand.length !== 13)
        return null;
    // 1. All four 2s
    const twos = hand.filter(c => c.rank === 15);
    if (twos.length === 4) {
        return 'มีไพ่ 2 ทั้ง 4 ใบ (ชนะการตัดเก้าเก)';
    }
    // 2. Dragon Run (3-4-5-6-7-8-9-10-J-Q-K-A - 12 consecutive cards)
    const uniqueRanks = Array.from(new Set(hand.map(c => c.rank))).filter(r => r !== 15);
    if (uniqueRanks.length === 12) {
        return 'มังกรทะยาน (มีไพ่เรียง 3 ถึง A)';
    }
    // 3. Six Pairs (6 pairs + 1 single)
    const rankCounts = {};
    for (const c of hand) {
        rankCounts[c.rank] = (rankCounts[c.rank] || 0) + 1;
    }
    let pairs = 0;
    for (const r in rankCounts) {
        pairs += Math.floor(rankCounts[r] / 2);
    }
    if (pairs >= 6) {
        return 'ไพ่หกคู่ (มีคู่ทั้งหมด 6 คู่)';
    }
    // 4. All cards same color (all red or all black)
    const redCount = hand.filter(c => c.suit === 2 || c.suit === 3).length; // Diamonds or Hearts
    if (redCount === 13 || redCount === 0) {
        return 'ไพ่สีเดียวกันทั้งหมด (แดงล้วน / ดำล้วน)';
    }
    // 5. Four-of-a-kind of 3s in the first game
    if (isFirstGame) {
        const threes = hand.filter(c => c.rank === 3);
        if (threes.length === 4) {
            return 'สี่ตัดสาม (มี 3 สี่ใบในเกมแรก)';
        }
    }
    return null;
}
