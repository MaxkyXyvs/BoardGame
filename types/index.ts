export interface Role {
  id: string;
  nameEn: string;
  nameTh: string;
  nameLa: string;
  team: 'werewolf' | 'villager' | 'neutral';
  nightPriority: number;
  descriptionTh: string;
  descriptionLa: string;
  targetType: 'single' | 'double' | 'none';
  onlyFirstNight?: boolean;
  imageUrl?: string;
  imageScale?: string;
  imagePosition?: string;
}

export interface Player {
  id: string;
  name: string;
  role: Role | null;
  isAlive: boolean;
  isHypnotized: boolean;
  isCult: boolean;
  loverId: string | null;
  isSilverBullet: boolean;
  isMuted: boolean;
  diseasedActive: boolean;
  toughGuyBitten: boolean;
  toughGuyBiteNight: number | null;
  isReady: boolean;
  wildChildHeroId: string | null;
  doppelgangerTargetId: string | null;
  hoodlumTargetIds: string[];
  pirateTreasurePlayerId: string | null;
  piratePoints: number;
  sociopathKills: number;
}

export interface NightPhase {
  roleId: string;
  nameTh: string;
  nameLa: string;
  descriptionTh: string;
  descriptionLa: string;
  targetType: 'single' | 'double' | 'none';
}

export interface WinResult {
  winnerTeam: 'werewolf' | 'villager' | 'neutral';
  winnerRoleId?: string;
  messageTh: string;
  messageLa: string;
  playerIds: string[];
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
  phaseIndex: number;
  nightTimeline: NightPhase[];
  logs: string[];
  nightActions: Record<string, NightAction>;
  votes: Record<string, string>;
  nightCount: number;
  winner: WinResult | null;
  gravediggerTarget: { name: string; role?: Role | null } | null;
  wolfCubDied: boolean;
  diseasedDied: boolean;
  tannerHung: boolean;
  cupidUsed: boolean;
  spellcasterTargetId: string | null;
  currentPhase?: NightPhase | null;
  discussionEndsAt?: number;
}
