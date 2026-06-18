'use client';

import React from 'react';
import { TienLenGameState, Player } from './types';

interface ScoreBoardProps {
  gameState: TienLenGameState;
  myId: string;
}

export default function ScoreBoard({ gameState, myId }: ScoreBoardProps) {
  const { players, playerOrder, currentPlayerIndex, passedPlayers, phase } = gameState;

  return (
    <div className="w-full flex flex-col gap-2 rounded-2xl bg-black/35 p-3.5 border border-[#10b981]/10 shadow-lg text-slate-200">
      <h3 className="text-xs font-black font-mono tracking-widest text-[#34d399] border-b border-emerald-950 pb-1.5 uppercase flex justify-between items-center">
        <span>👥 ผู้เล่นในวง ({playerOrder.length}/4)</span>
        {phase === 'PLAYING' && (
          <span className="text-[10px] font-normal lowercase font-serif bg-emerald-950 px-2 py-0.5 rounded text-emerald-300">
            โหมด: เล่นอยู่
          </span>
        )}
      </h3>

      <div className="flex flex-col gap-2.5 mt-1">
        {playerOrder.map((pid, idx) => {
          const player = players[pid];
          if (!player) return null;

          const isCurrentTurn = phase === 'PLAYING' && playerOrder[currentPlayerIndex] === pid;
          const isMe = pid === myId;
          const hasPassed = passedPlayers.includes(pid);
          const cardsCount = isMe ? player.hand.length : (player.handCount || 0);

          return (
            <div
              key={pid}
              className={`
                flex items-center justify-between p-2 rounded-xl border transition-all
                ${isCurrentTurn 
                  ? 'bg-emerald-950/40 border-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.3)]' 
                  : 'bg-slate-900/40 border-slate-800'
                }
              `}
            >
              {/* Left Section: Name + Balance */}
              <div className="flex items-center gap-2 max-w-[65%]">
                {/* Avatar Icon */}
                <div className={`
                  w-7.5 h-7.5 rounded-full flex items-center justify-center font-bold text-xs select-none shadow-sm
                  ${isMe ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'}
                  ${isCurrentTurn ? 'ring-2 ring-emerald-400 animate-pulse' : ''}
                `}>
                  {pid.startsWith('bot_') ? '🤖' : player.name.charAt(0).toUpperCase()}
                </div>

                {/* Name & Chips */}
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold truncate text-slate-100 flex items-center gap-1 leading-tight">
                    {player.name}
                    {isMe && <span className="text-[9px] font-normal text-indigo-400 font-mono">(คุณ)</span>}
                  </span>
                  <span className="text-[10px] text-yellow-400 font-mono font-medium">
                    🪙 {player.chipBalance}
                  </span>
                </div>
              </div>

              {/* Right Section: Cards Count + Badges */}
              <div className="flex items-center gap-1.5">
                {/* Connection Status */}
                {!player.isConnected && (
                  <span className="px-1.5 py-0.5 rounded bg-red-950/60 border border-red-500/20 text-red-400 text-[8px] font-black uppercase">
                    หลุด
                  </span>
                )}

                {/* Near Win Alert */}
                {phase === 'PLAYING' && cardsCount === 1 && (
                  <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[8px] font-black uppercase animate-bounce">
                    ใกล้ชนะ!
                  </span>
                )}

                {/* Passed Status */}
                {phase === 'PLAYING' && hasPassed && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-800 text-slate-400 text-[8px] font-black uppercase tracking-wider">
                    ผ่าน
                  </span>
                )}

                {/* Card Count Bubble */}
                {phase === 'PLAYING' && (
                  <div className={`
                    w-6.5 h-6.5 rounded-lg flex items-center justify-center font-black font-mono text-xs border
                    ${cardsCount === 0 
                      ? 'bg-slate-900 border-slate-800 text-slate-600' 
                      : 'bg-emerald-950 border-emerald-500/30 text-emerald-300'
                    }
                  `}>
                    {cardsCount}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
