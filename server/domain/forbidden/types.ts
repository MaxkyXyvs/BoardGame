export type ForbiddenPhase = 'LOBBY' | 'PLAYING' | 'GAME_OVER';

export interface ForbiddenPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isBot: boolean;
  isConnected: boolean;
  word: string | null; // Hidden from the player themselves during PLAYING!
  lives: number;
  hits: number;
  isEliminated: boolean;
}

export interface ForbiddenHistoryItem {
  playerId: string;
  playerName: string;
  word: string;
  calledBy: string;
  timestamp: number;
}

export interface ForbiddenGameState {
  id: string;
  gameType: 'forbidden';
  hostId: string;
  phase: ForbiddenPhase;
  players: Record<string, ForbiddenPlayer>;
  startingLives: number;
  usedWords: string[];
  history: ForbiddenHistoryItem[];
  winnerId: string | null;
  winnerName: string | null;
  logs: string[];
  roundNumber: number;
}
