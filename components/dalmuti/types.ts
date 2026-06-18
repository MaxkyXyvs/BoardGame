export type SocialRank = 
  | 'GREATER_DALMUTI'
  | 'LESSER_DALMUTI'
  | 'NEUTRAL'
  | 'LESSER_PEON'
  | 'GREATER_PEON';

export interface Card {
  id: string;
  rank: number; // 1 to 13 (13 = Jester)
  name: string;
  nameTH: string;
}

export interface DalmutiPlayer {
  id: string;
  name: string;
  hand: Card[]; // Note: only filled for self, others have []
  handCount?: number; // Only for others
  position: SocialRank | null;
  hasFinishedRound: boolean;
  isConnected: boolean;
  score: number;
}

export interface PlayedCards {
  playerId: string;
  cards: Card[];
  effectiveRank: number;
  count: number;
}

export type GamePhase = 
  | 'LOBBY'
  | 'TAXATION'
  | 'PLAYING'
  | 'GAME_OVER';

export interface DalmutiGameState {
  id: string;
  gameType: 'dalmuti';
  hostId: string;
  players: Record<string, DalmutiPlayer>;
  playerOrder: string[];
  currentPlayerIndex: number;
  
  phase: GamePhase;
  roundNum: number;
  
  pile: PlayedCards[];
  lastValidPlay: PlayedCards | null;
  passedPlayers: string[];
  
  logs: string[];
  
  taxation: {
    greaterPeonToDalmuti: Card[];
    lesserPeonToDalmuti: Card[];
    greaterDalmutiToPeon: Card[];
    lesserDalmutiToPeon: Card[];
    isRevolution: boolean;
  };

  finishOrder: string[];
}
