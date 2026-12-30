export interface SpyfallLocation {
  id: string;
  name: string;
  emoji: string;
  category: string;
  roles: string[];
}

export type SpyfallPhase = 'LOBBY' | 'PLAYING' | 'VOTING' | 'SPY_GUESS' | 'GAME_OVER';

export interface SpyfallPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isBot: boolean;
  isConnected: boolean;
  role: string | null; // null in lobby, 'สายลับ' for spy
  isSpy: boolean;
  votedFor: string | null;
}

export interface SpyfallWinner {
  team: 'spy' | 'villagers';
  reason: string;
  spyGuessedLocation?: string | null;
}

export interface SpyfallGameState {
  id: string;
  gameType: 'spyfall';
  hostId: string;
  phase: SpyfallPhase;
  players: Record<string, SpyfallPlayer>;
  locationId: string | null;
  locationName: string | null;
  locationEmoji: string | null;
  spyId: string | null;
  firstAskerId: string | null;
  durationSeconds: number;
  roundEndsAt: number | null;
  voteCallerId: string | null;
  accusedPlayerId: string | null;
  winner: SpyfallWinner | null;
  logs: string[];
  roundNumber: number;
}
