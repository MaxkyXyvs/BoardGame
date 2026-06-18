import React from 'react';
import { DalmutiGameState, SocialRank } from './types';

const RANK_INFO: Record<SocialRank | 'NEUTRAL', { th: string, color: string, activeColor: string, icon: string }> = {
  GREATER_DALMUTI: { th: 'G.Dalmuti', color: 'text-amber-400 bg-amber-400/10 border-amber-400/30',   activeColor: 'text-amber-300 bg-amber-400/20 border-amber-400/70', icon: '👑' },
  LESSER_DALMUTI:  { th: 'L.Dalmuti', color: 'text-amber-200 bg-amber-200/10 border-amber-200/30',   activeColor: 'text-amber-200 bg-amber-200/20 border-amber-200/70', icon: '⚜️' },
  NEUTRAL:         { th: 'สามัญชน',   color: 'text-slate-300 bg-slate-300/10 border-slate-300/30',   activeColor: 'text-white    bg-slate-300/20 border-slate-300/70', icon: '👤' },
  LESSER_PEON:     { th: 'L.Peon',    color: 'text-stone-400 bg-stone-400/10 border-stone-400/30',   activeColor: 'text-stone-200 bg-stone-400/20 border-stone-400/70', icon: '🧹' },
  GREATER_PEON:    { th: 'G.Peon',    color: 'text-stone-500 bg-stone-500/10 border-stone-500/30',   activeColor: 'text-stone-300 bg-stone-500/20 border-stone-500/70', icon: '💀' },
};

interface HierarchyBannerProps {
  gameState: DalmutiGameState;
  playerId: string;
  activeReactions?: Record<string, string>;
}

export default function HierarchyBanner({ gameState, playerId, activeReactions }: HierarchyBannerProps) {
  const currentTurnId = gameState.playerOrder[gameState.currentPlayerIndex];
  const players = gameState.playerOrder.map(id => gameState.players[id]);
  const half = Math.ceil(players.length / 2);
  const leftPlayers = gameState.playerOrder.slice(0, half);
  const rightPlayers = gameState.playerOrder.slice(half);

  const renderChip = (id: string) => {
    const p = gameState.players[id];
    const info = RANK_INFO[p.position || 'NEUTRAL'];
    const isMe = id === playerId;
    const isCurrentTurn = id === currentTurnId;
    const hasPassed = gameState.passedPlayers.includes(id);
    const hasFinished = p.hasFinishedRound;
    const statusIcon = hasFinished ? '✅' : hasPassed ? '🙅' : isCurrentTurn ? '🤔' : null;
    const handCount = p.handCount ?? p.hand?.length ?? 0;

    return (
      <div
        key={id}
        className={`flex-shrink-0 flex flex-col items-center justify-center rounded-md border px-1.5 py-0.5 lg:px-3 lg:py-1.5 transition-all duration-200 relative
          dalmuti-player-chip
          ${isCurrentTurn
            ? info.activeColor + ' dalmuti-chip-turn-glow'
            : info.color + (hasFinished || hasPassed ? ' opacity-50' : isMe ? '' : ' opacity-75')
          }
          ${isMe ? 'ring-2 ring-white/60' : ''}
        `}
      >
        {activeReactions && activeReactions[id] && (
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-2xl animate-bounce pointer-events-none z-30 drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]">
            {activeReactions[id]}
          </div>
        )}
        <span className="text-xs lg:text-base leading-none">{statusIcon ?? info.icon}</span>
        <span className="text-[7px] lg:text-[9px] font-bold uppercase truncate max-w-full leading-none mt-0.5">{info.th}</span>
        <span className={`text-[9px] lg:text-xs font-bold truncate max-w-full leading-tight ${isMe ? 'text-white' : ''}`}>{p.name}</span>
        <div className="flex items-center gap-1 lg:gap-1.5 mt-0.5">
          <span className="text-[7px] lg:text-[10px] font-mono text-[#f0c040]/70">{p.score || 0}pt</span>
          <span className="text-[7px] lg:text-[10px] font-mono opacity-60">🃏{handCount}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="shrink-0 flex flex-col gap-1 lg:gap-2">
      {/* Row 1: players left | round | players right */}
      <div className="flex items-center gap-1.5 lg:gap-3">
        {/* Left players */}
        <div className="flex-1 flex gap-1 lg:gap-1.5 overflow-x-auto custom-scrollbar justify-end min-w-0">
          {leftPlayers.map(renderChip)}
        </div>

        {/* Round badge — center */}
        <div className="shrink-0 border border-[#f0c040]/30 rounded-lg px-3 py-1 lg:px-5 lg:py-2 flex flex-col items-center justify-center">
          <span className="text-[7px] lg:text-[10px] text-[#f0c040]/60 font-mono tracking-widest uppercase leading-none">Round</span>
          <h2 className="text-sm lg:text-xl font-black text-[#f0c040] leading-none mt-0.5">{gameState.roundNum}</h2>
        </div>

        {/* Right players */}
        <div className="flex-1 flex gap-1 lg:gap-1.5 overflow-x-auto custom-scrollbar justify-start min-w-0">
          {rightPlayers.map(renderChip)}
        </div>
      </div>
    </div>
  );
}
