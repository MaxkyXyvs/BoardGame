export type EKCardType = 
  | 'EXPLODING_KITTEN'
  | 'DEFUSE'
  | 'SEE_THE_FUTURE'
  | 'SHUFFLE'
  | 'SKIP'
  | 'NOPE'
  | 'ATTACK'
  | 'FAVOR'
  | 'CAT_1' // e.g. Tacocat
  | 'CAT_2' // e.g. Cattermelon
  | 'CAT_3' // e.g. Hairy Potato Cat
  | 'CAT_4' // e.g. Beard Cat
  | 'CAT_5'; // e.g. Rainbow-Ralphing Cat

export interface EKCard {
  id: string; // unique identifier for the card
  type: EKCardType;
  name: string; // Thai name
}

export interface EKPlayer {
  id: string;
  name: string;
  hand: EKCard[];
  isAlive: boolean;
  isConnected: boolean;
}

export type EKGamePhase = 'LOBBY' | 'PLAYING' | 'WAITING_FOR_DEFUSE' | 'WAITING_FOR_NOPE' | 'WAITING_FOR_FAVOR' | 'GAME_OVER';

export interface EKGameState {
  id: string; // roomId
  gameType: 'exploding_kittens';
  hostId: string;
  players: Record<string, EKPlayer>;
  playerOrder: string[];
  currentPlayerIndex: number;
  
  deck: EKCard[];
  discardPile: EKCard[];
  
  phase: EKGamePhase;
  logs: string[];
  
  // Pending actions state
  turnsRemaining: number; // For Attack cards (normally 1, Attack makes it 2+)
  
  // Nope resolution state
  pendingAction: any | null; 
  nopeCount: number;
  nopeTimeoutAt: number | null;
  
  // Defuse state
  defusingPlayerId: string | null;
  drawnKitten: EKCard | null;

  // Favor state
  favorTargetId: string | null;
  favorRequesterId: string | null;
  
  // Revealed See the Future cards (set only after Nope window resolves without cancellation)
  futurePeek?: {
    playerId: string;
    cards: EKCard[];
    revealId: string;
  } | null;

  winnerId: string | null;
}
