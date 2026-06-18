'use client';

import React from 'react';
import { Card } from './types';

interface TienLenCardProps {
  card: Card;
  isSelected?: boolean;
  onClick?: () => void;
  isForced3S?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function TienLenCard({
  card,
  isSelected = false,
  onClick,
  isForced3S = false,
  disabled = false,
  size = 'md',
}: TienLenCardProps) {
  const isRed = card.suit === 2 || card.suit === 3; // Diamonds (2) or Hearts (3)
  const suitSymbol = card.displaySuit;

  // Responsive sizes
  const sizeClasses = {
    sm: 'w-10 lg:w-16 aspect-[2/3] text-xs',
    md: 'w-[clamp(44px,9vw,60px)] lg:w-[clamp(72px,7vw,96px)] aspect-[2/3]',
    lg: 'w-16 lg:w-24 aspect-[2/3]',
  };

  const suitColorClass = isRed ? 'text-rose-600' : 'text-slate-900';

  return (
    <div
      onClick={!disabled ? onClick : undefined}
      className={`
        relative rounded-lg lg:rounded-xl border bg-slate-50 shadow-md select-none
        transition-all duration-300 ${!disabled ? 'cursor-pointer hover:shadow-xl' : 'opacity-80'}
        ${isSelected
          ? 'z-20 border-yellow-400 shadow-[0_0_12px_rgba(250,204,21,0.5)] translate-y-[-12px] lg:translate-y-[-20px]'
          : isForced3S
            ? 'z-15 border-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)]'
            : 'border-slate-300/80'
        }
        ${sizeClasses[size]}
      `}
      style={{
        transition: 'transform 0.22s cubic-bezier(0.175, 0.885, 0.32, 1.275), border-color 0.2s, box-shadow 0.2s',
      }}
    >
      {/* 3♠ Forced Start Badge */}
      {isForced3S && (
        <div className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white text-[7px] lg:text-[10px] font-black rounded-full px-1 py-0.5 border border-white shadow-md animate-pulse z-30">
          เริ่มแรก!
        </div>
      )}

      {/* Top-Left Corner Index */}
      <div className="absolute top-0.5 left-1 lg:top-1.5 lg:left-2 flex flex-col items-center justify-start leading-none z-10 select-none">
        <span className={`font-black font-serif text-[clamp(10px,1.8vw,13px)] lg:text-lg ${suitColorClass}`}>
          {card.displayRank}
        </span>
        <span className={`text-[clamp(8px,1.5vw,11px)] lg:text-sm ${suitColorClass} -mt-0.5`}>
          {suitSymbol}
        </span>
      </div>

      {/* Center Large Suit Emblem */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 z-0">
        <span className={`text-[clamp(22px,4.5vw,30px)] lg:text-4xl font-serif leading-none ${suitColorClass}`}>
          {suitSymbol}
        </span>
      </div>

      {/* Bottom-Right Corner Index (Rotated 180) */}
      <div className="absolute bottom-0.5 right-1 lg:bottom-1.5 lg:right-2 flex flex-col items-center justify-start leading-none rotate-180 z-10 select-none">
        <span className={`font-black font-serif text-[clamp(10px,1.8vw,13px)] lg:text-lg ${suitColorClass}`}>
          {card.displayRank}
        </span>
        <span className={`text-[clamp(8px,1.5vw,11px)] lg:text-sm ${suitColorClass} -mt-0.5`}>
          {suitSymbol}
        </span>
      </div>

      {/* Golden Highlight Shimmer on Selection */}
      {isSelected && (
        <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden rounded-lg lg:rounded-xl">
          <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12 animate-[shimmer_1.5s_infinite]" />
        </div>
      )}
    </div>
  );
}
