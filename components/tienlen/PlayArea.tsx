'use client';

import React from 'react';
import { Combo, Player } from './types';
import TienLenCard from './TienLenCard';

interface PlayAreaProps {
  pile: Combo | null;
  players: Record<string, Player>;
}

export default function PlayArea({ pile, players }: PlayAreaProps) {
  if (!pile) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center border-2 border-dashed border-[#10b981]/15 rounded-2xl bg-black/8 select-none p-3">
        <span className="text-3xl mb-1 filter drop-shadow opacity-60">🎴</span>
        <span className="text-[#34d399]/30 font-bold tracking-widest text-center" style={{ fontSize: 'clamp(8px,1.8vw,11px)' }}>
          โต๊ะว่าง
        </span>
        <span className="text-[#34d399]/20 font-mono mt-0.5 text-center" style={{ fontSize: 'clamp(7px,1.4vw,9px)' }}>
          ลงไพ่อะไรก็ได้
        </span>
      </div>
    );
  }

  const playerWhoPlayed = players[pile.playerId];
  const playerName = playerWhoPlayed ? playerWhoPlayed.name : 'ไม่ระบุ';

  return (
    <div className="w-full h-full flex flex-col items-center justify-between p-2 lg:p-3 rounded-2xl bg-black/20 border border-[#10b981]/12 relative shadow-inner overflow-visible">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full pointer-events-none filter blur-[40px] opacity-8 bg-emerald-500" />
      
      {/* Combo type + player badge */}
      <div className="flex gap-1.5 items-center z-10 flex-wrap justify-center">
        <span className="px-2 py-0.5 rounded-full font-black uppercase tracking-wide bg-emerald-950/80 border border-emerald-600/25 text-emerald-300 shadow-sm" style={{ fontSize: 'clamp(7px,1.5vw,10px)' }}>
          {getComboNameTH(pile.type)}
        </span>
        <span className="text-[#34d399]/60 font-mono bg-black/40 px-1.5 py-0.5 rounded border border-emerald-900/20 truncate max-w-[80px] lg:max-w-none" style={{ fontSize: 'clamp(7px,1.5vw,9px)' }}>
          {playerName}
        </span>
      </div>

      {/* Cards row */}
      <div className="flex justify-center items-center z-10 my-auto select-none" style={{ gap: '0' }}>
        {pile.cards.map((card, idx) => {
          const rotateDeg = (idx - (pile.cards.length - 1) / 2) * 5;
          const translatePx = (idx - (pile.cards.length - 1) / 2) * 2;
          return (
            <div
              key={card.id}
              className={`transform filter drop-shadow-lg transition-transform duration-300 ${idx === 0 ? '' : '-ml-[10px] lg:-ml-[20px]'}`}
              style={{ transform: `rotate(${rotateDeg}deg) translateX(${translatePx}px)` }}
            >
              <TienLenCard card={card} disabled={true} size="sm" />
            </div>
          );
        })}
      </div>

      <div className="h-1.5" />
    </div>
  );
}

function getComboNameTH(type: string): string {
  switch (type) {
    case 'single': return 'ใบเดี่ยว';
    case 'pair': return 'ไพ่คู่';
    case 'triple': return 'ไพ่ตอง';
    case 'sequence': return 'ไพ่เรียง';
    case '3pair': return '3 คู่เรียง (บอมบ์)';
    case '4oak': return 'สี่ตัด (บอมบ์)';
    case '4pair': return '4 คู่เรียง (บอมบ์ยักษ์)';
    default: return 'ไม่ระบุ';
  }
}
