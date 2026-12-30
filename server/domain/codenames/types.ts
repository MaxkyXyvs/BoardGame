export type Team = 'red' | 'blue';
export type CardColor = 'red' | 'blue' | 'neutral' | 'assassin';
export type CodenamesPhase = 'LOBBY' | 'PLAYING' | 'GAME_OVER';

export interface CodenamesCard {
  index: number;
  word: string;
  color: CardColor | null; // null when hidden from operative
  revealed: boolean;
}

export interface CodenamesPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isBot: boolean;
  isConnected: boolean;
  team: Team | null;
  isSpymaster: boolean;
}

export interface CodenamesClue {
  team: Team;
  word: string;
  number: number;
  remainingGuesses: number; // number + 1 (or -1 for unlimited)
}

export interface CodenamesGameState {
  id: string;
  gameType: 'codenames';
  hostId: string;
  phase: CodenamesPhase;
  players: Record<string, CodenamesPlayer>;
  board: CodenamesCard[];
  currentTeam: Team;
  startingTeam: Team;
  currentClue: CodenamesClue | null;
  redRemaining: number;
  blueRemaining: number;
  winner: {
    team: Team;
    reason: string;
  } | null;
  logs: string[];
  roundNumber: number;
}
