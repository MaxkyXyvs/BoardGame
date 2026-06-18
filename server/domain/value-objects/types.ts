export interface Role {
  id: string;
  nameEn: string;
  nameTh: string;
  team: 'werewolf' | 'villager' | 'neutral';
  nightPriority: number; // Low numbers wake up first. -1 means no night action (e.g. Villager, Tanner)
  descriptionTh: string;
  targetType: 'single' | 'double' | 'none';
  onlyFirstNight?: boolean;
  imageUrl?: string;
}

export interface Player {
  id: string; // socket connection ID
  name: string;
  role: Role | null;
  isAlive: boolean;
  isHypnotized: boolean; // Pied Piper
  isCult: boolean; // Cult Leader
  loverId: string | null; // Cupid
  isSilverBullet: boolean; // Gunsmith recipient
  isMuted: boolean; // Spellcaster
  diseasedActive: boolean; // Werewolves cannot kill if true
  toughGuyBitten: boolean; // tough guy bit indicator
  toughGuyBiteNight: number | null; // night count when bitten
  isReady: boolean;
  wildChildHeroId: string | null; // Wild Child's role model
  doppelgangerTargetId: string | null; // Doppelganger target
  hoodlumTargetIds: string[]; // Hoodlum targets (2 players)
  pirateTreasurePlayerId: string | null; // Pirate target
  piratePoints: number; // Pirate score
  sociopathKills: number; // count of village hangings voted
  cultCount?: number;
}

export interface NightPhase {
  roleId: string;
  nameTh: string;
  descriptionTh: string;
  targetType: 'single' | 'double' | 'none';
}

export interface WinResult {
  winnerTeam: 'werewolf' | 'villager' | 'neutral';
  winnerRoleId?: string; // If tanner, serial killer, etc.
  messageTh: string;
  playerIds: string[]; // winning players
}

export interface NightAction {
  targetId1?: string;
  targetId2?: string;
}

export interface GameRoom {
  id: string;
  hostId: string;
  status: 'lobby' | 'role_reveal' | 'night' | 'day_intro' | 'day_discussion' | 'day_voting' | 'game_over';
  players: Record<string, Player>;
  selectedRoles: Role[];
  discussionEndsAt?: number;
  phaseIndex: number;
  nightTimeline: NightPhase[];
  logs: string[];
  nightActions: Record<string, NightAction>; // Key: roleId (e.g. 'werewolf', 'seer') -> target info
  votes: Record<string, string>; // voterId -> targetPlayerId
  nightCount: number;
  winner: WinResult | null;
  gravediggerTarget: Player | null; // The player who died in the last day vote
  wolfCubDied: boolean;
  diseasedDied: boolean;
  tannerHung: boolean;
  cupidUsed: boolean;
  spellcasterTargetId: string | null;
  witchSaveUsed: boolean;
  witchPoisonUsed: boolean;
  bodyguardLastTargetId: string | null;
}
