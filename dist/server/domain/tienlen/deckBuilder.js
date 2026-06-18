"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildDeck = buildDeck;
exports.shuffle = shuffle;
exports.sortHand = sortHand;
const SUITS = [
    { value: 1, symbol: '♣' }, // Clubs
    { value: 2, symbol: '♦' }, // Diamonds
    { value: 3, symbol: '♥' }, // Hearts
    { value: 4, symbol: '♠' }, // Spades
];
const RANKS = [
    { value: 3, display: '3' },
    { value: 4, display: '4' },
    { value: 5, display: '5' },
    { value: 6, display: '6' },
    { value: 7, display: '7' },
    { value: 8, display: '8' },
    { value: 9, display: '9' },
    { value: 10, display: '10' },
    { value: 11, display: 'J' },
    { value: 12, display: 'Q' },
    { value: 13, display: 'K' },
    { value: 14, display: 'A' },
    { value: 15, display: '2' },
];
function buildDeck() {
    const deck = [];
    for (const r of RANKS) {
        for (const s of SUITS) {
            deck.push({
                id: `tl_card_${r.display}_${s.value}`,
                rank: r.value,
                suit: s.value,
                displayRank: r.display,
                displaySuit: s.symbol,
            });
        }
    }
    return shuffle(deck);
}
function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}
function sortHand(hand) {
    return [...hand].sort((a, b) => {
        if (a.rank !== b.rank) {
            return a.rank - b.rank;
        }
        return a.suit - b.suit;
    });
}
