import { GameRoom, Player } from '../../domain/value-objects/types';

/**
 * Filter the room state for a given player ID to prevent cheating.
 * Normal players should not know other players' roles, lovers, or actions.
 */
export function filterStateForPlayer(room: GameRoom, playerId: string): any {
  // If the user is the Moderator/Host, send a cloned complete room state
  // (cloning ensures React always detects state updates and re-renders)
  if (playerId === room.hostId) {
    return JSON.parse(JSON.stringify(room));
  }

  const viewingPlayer = room.players[playerId];
  if (!viewingPlayer) {
    // Return a stripped room state if player is not found
    return {
      id: room.id,
      status: room.status,
      players: {},
      selectedRoles: room.selectedRoles,
      logs: room.logs,
      nightCount: room.nightCount,
      winner: room.winner,
      votes: room.votes || {},
      gravediggerTarget: room.gravediggerTarget ? { name: room.gravediggerTarget.name } : null
    };
  }

  // Determine werewolf team visibility
  // Wolves see each other, unless Dream Wolf is inactive (no wolves died yet)
  const deadWolves = Object.values(room.players).some(p => p.role?.team === 'werewolf' && !p.isAlive);
  const viewingPlayerIsWolf = viewingPlayer.role?.team === 'werewolf';
  const viewingPlayerIsActiveWolf = viewingPlayerIsWolf && (viewingPlayer.role?.id !== 'dream_wolf' || deadWolves);

  const filteredPlayers: Record<string, any> = {};

  for (const [id, player] of Object.entries(room.players)) {
    const isSelf = id === playerId;
    
    // Check Mason visibility (Masons know each other)
    const isMasonConnection = viewingPlayer.role?.id === 'mason' && player.role?.id === 'mason';
    
    // Check Lover visibility
    const isLoverConnection = viewingPlayer.loverId !== null && viewingPlayer.loverId === player.id;

    // Check Wolf pack visibility
    let isWolfConnection = false;
    if (viewingPlayerIsActiveWolf && player.role?.team === 'werewolf') {
      // Other player is a wolf. If they are Dream Wolf, only show if they are active
      if (player.role.id === 'dream_wolf') {
        if (deadWolves) {
          isWolfConnection = true;
        }
      } else {
        isWolfConnection = true;
      }
    }

    filteredPlayers[id] = {
      id: player.id,
      name: player.name,
      isAlive: player.isAlive,
      isHypnotized: player.isHypnotized, // visible
      isCult: player.isCult, // visible
      isSilverBullet: player.isSilverBullet,
      isMuted: player.isMuted,
      isReady: player.isReady,
      loverId: isLoverConnection || isSelf ? player.loverId : null,
      role: (isSelf || isMasonConnection || isWolfConnection) ? player.role : null,
    };
  }

  return {
    id: room.id,
    status: room.status,
    players: filteredPlayers,
    selectedRoles: room.selectedRoles,
    logs: room.logs,
    nightCount: room.nightCount,
    discussionEndsAt: room.status === 'day_discussion' ? room.discussionEndsAt : undefined,
    winner: room.winner,
    votes: room.votes || {},
    phaseIndex: room.status === 'night' ? room.phaseIndex : -1,
    currentPhase: room.status === 'night' ? room.nightTimeline[room.phaseIndex] : null,
    gravediggerTarget: room.gravediggerTarget ? { name: room.gravediggerTarget.name, role: viewingPlayer.role?.id === 'gravedigger' ? room.gravediggerTarget.role : null } : null,
    spellcasterTargetId: room.spellcasterTargetId === playerId ? room.spellcasterTargetId : null
  };
}
