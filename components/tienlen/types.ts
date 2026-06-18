export type Suit = 1 | 2 | 3 | 4;

export interface Card {
  id: string;
  rank: number;
  suit: Suit;
  displayRank: string;
  displaySuit: string;
}

export type ComboType = 'single' | 'pair' | 'triple' | 'sequence' | '3pair' | '4oak' | '4pair';

export interface Combo {
  type: ComboType;
  cards: Card[];
  power: number;
  playerId: string; // player who played this combo
}

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  handCount?: number; // cards remaining for other players
  passed: boolean;
  chipBalance: number;
  isConnected: boolean;
}

export type GamePhase = 'LOBBY' | 'PLAYING' | 'GAME_OVER';

export interface TienLenGameState {
  id: string;
  gameType: 'tienlen';
  hostId: string;
  players: Record<string, Player>;
  playerOrder: string[];
  currentPlayerIndex: number;
  phase: GamePhase;
  pile: Combo | null;
  passedPlayers: string[];
  logs: string[];
  roundHistory: any[];
  previousWinnerId: string | null;
  collusionTriggeredBy: string | null;
  isFirstGame: boolean;
  instantWinWinnerId: string | null;
  instantWinReason: string | null;
}
