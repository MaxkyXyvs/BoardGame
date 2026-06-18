export type Suit = 1 | 2 | 3 | 4; // 1: Clubs ♣, 2: Diamonds ♦, 3: Hearts ♥, 4: Spades ♠

export interface Card {
  id: string;
  rank: number;        // 3 to 15 (3 = 3, ..., 14 = A, 15 = 2)
  suit: Suit;
  displayRank: string; // "3", "4", ..., "10", "J", "Q", "K", "A", "2"
  displaySuit: string; // "♣", "♦", "♥", "♠"
}

export type ComboType = 'single' | 'pair' | 'triple' | 'sequence' | '3pair' | '4oak' | '4pair';

export interface Combo {
  type: ComboType;
  cards: Card[];
  power: number; // calculated: rank * 10 + suit of the highest card
}

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  passed: boolean;
  chipBalance: number;
  isConnected: boolean;
}

export type GamePhase = 'LOBBY' | 'PLAYING' | 'GAME_OVER';

export interface GameRoom {
  id: string;
  gameType: 'tienlen';
  hostId: string;
  players: Record<string, Player>;
  playerOrder: string[];
  currentPlayerIndex: number;
  phase: GamePhase;
  pile: Combo | null; // Currently active combo on table
  passedPlayers: string[]; // Players who passed in this trick round
  logs: string[];
  roundHistory: any[];
  previousWinnerId: string | null;
  collusionTriggeredBy: string | null;
  isFirstGame: boolean;
  instantWinWinnerId: string | null;
  instantWinReason: string | null;
}
