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
  hand: Card[];
  position: SocialRank | null; // Null in round 1 until assigned
  hasFinishedRound: boolean; // True if they have played all cards
  isConnected: boolean;
  score: number;
}

export interface PlayedCards {
  playerId: string;
  cards: Card[];
  effectiveRank: number; // The rank value these cards represent (e.g. 5)
  count: number; // How many cards (e.g. 2)
}

export type GamePhase = 
  | 'LOBBY'
  | 'TAXATION' // Peons give best cards, Dalmutis give unwanted cards
  | 'PLAYING'
  | 'GAME_OVER';

export interface DalmutiGameState {
  id: string;
  gameType: 'dalmuti';
  hostId: string;
  players: Record<string, DalmutiPlayer>;
  playerOrder: string[]; // Current sitting order (Dalmuti first)
  currentPlayerIndex: number;
  
  phase: GamePhase;
  roundNum: number;
  
  pile: PlayedCards[]; // History of plays in the current trick
  lastValidPlay: PlayedCards | null; // The play to beat
  passedPlayers: string[]; // Players who passed in the current trick
  
  logs: string[];
  
  // Taxation State
  taxation: {
    greaterPeonToDalmuti: Card[]; // Pending cards from Peon
    lesserPeonToDalmuti: Card[];
    greaterDalmutiToPeon: Card[];
    lesserDalmutiToPeon: Card[];
    isRevolution: boolean; // If Greater Peon played 2 Jesters
  };

  // Tracking finish order
  finishOrder: string[]; // Order in which players finished the round
}
