"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.filterStateForPlayer = filterStateForPlayer;
/**
 * Filter the room state for a given player ID to prevent cheating.
 * Normal players should not know other players' roles, lovers, or actions.
 */
function filterStateForPlayer(room, playerId) {
    var _a, _b, _c, _d, _e, _f;
    // If the user is the Moderator/Host, send the complete room state
    if (playerId === room.hostId) {
        return room;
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
    const deadWolves = Object.values(room.players).some(p => { var _a; return ((_a = p.role) === null || _a === void 0 ? void 0 : _a.team) === 'werewolf' && !p.isAlive; });
    const viewingPlayerIsWolf = ((_a = viewingPlayer.role) === null || _a === void 0 ? void 0 : _a.team) === 'werewolf';
    const viewingPlayerIsActiveWolf = viewingPlayerIsWolf && (((_b = viewingPlayer.role) === null || _b === void 0 ? void 0 : _b.id) !== 'dream_wolf' || deadWolves);
    const filteredPlayers = {};
    for (const [id, player] of Object.entries(room.players)) {
        const isSelf = id === playerId;
        // Check Mason visibility (Masons know each other)
        const isMasonConnection = ((_c = viewingPlayer.role) === null || _c === void 0 ? void 0 : _c.id) === 'mason' && ((_d = player.role) === null || _d === void 0 ? void 0 : _d.id) === 'mason';
        // Check Lover visibility
        const isLoverConnection = viewingPlayer.loverId !== null && viewingPlayer.loverId === player.id;
        // Check Wolf pack visibility
        let isWolfConnection = false;
        if (viewingPlayerIsActiveWolf && ((_e = player.role) === null || _e === void 0 ? void 0 : _e.team) === 'werewolf') {
            // Other player is a wolf. If they are Dream Wolf, only show if they are active
            if (player.role.id === 'dream_wolf') {
                if (deadWolves) {
                    isWolfConnection = true;
                }
            }
            else {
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
        winner: room.winner,
        votes: room.votes || {},
        phaseIndex: room.status === 'night' ? room.phaseIndex : -1,
        currentPhase: room.status === 'night' ? room.nightTimeline[room.phaseIndex] : null,
        gravediggerTarget: room.gravediggerTarget ? { name: room.gravediggerTarget.name, role: ((_f = viewingPlayer.role) === null || _f === void 0 ? void 0 : _f.id) === 'gravedigger' ? room.gravediggerTarget.role : null } : null,
        spellcasterTargetId: room.spellcasterTargetId === playerId ? room.spellcasterTargetId : null
    };
}
