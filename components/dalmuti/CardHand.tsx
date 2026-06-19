'use client';

import React from 'react';
import Image from 'next/image';
import { Card } from './types';
import { DALMUTI_CARDS } from '../../utils/dalmutiCards';
import { sounds } from '../../utils/sounds';

interface CardHandProps {
  hand: Card[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
}

export default function CardHand({ hand, selectedIds, onToggleSelect }: CardHandProps) {
  if (!hand || hand.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-[#f0c040]/30 font-mono text-xs">— ไม่มีไพ่ —</span>
      </div>
    );
  }

  // Count selected cards per rank group for the badge
  const selectedCountByRank: Record<number, number> = {};
  const firstSelectedIdByRank: Record<number, string> = {};
  for (const card of hand) {
    if (selectedIds.includes(card.id)) {
      if (selectedCountByRank[card.rank] === undefined) {
        selectedCountByRank[card.rank] = 0;
        firstSelectedIdByRank[card.rank] = card.id;
      }
      selectedCountByRank[card.rank]++;
    }
  }

  return (
    /* No background, no header — cards float directly on game bg */
    <div className="w-full h-full overflow-x-auto overflow-y-visible custom-scrollbar touch-pan-x"
      style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
    >
      <div className="flex items-end h-full px-2 gap-1.5 w-fit mx-auto" style={{ paddingBottom: '6px', paddingTop: '4px' }}>
        {hand.map((card) => {
          const isSelected = selectedIds.includes(card.id);
          const isJester = card.rank === 13;
          const isRoyal = card.rank <= 2;
          const isNoble = card.rank >= 3 && card.rank <= 6;
          const cardInfo = DALMUTI_CARDS.find(c => c.rank === card.rank);
          const imageUrl = cardInfo?.imageUrl;

          // Show count badge only on the FIRST selected card of each rank group
          const isFirstOfSelectedGroup = isSelected && firstSelectedIdByRank[card.rank] === card.id;
          const groupCount = selectedCountByRank[card.rank] ?? 0;

          return (
            <div
              key={card.id}
              onClick={() => {
                sounds.play('click');
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  navigator.vibrate(12);
                }
                onToggleSelect(card.id);
              }}
              className={`
                relative rounded-xl border-2 cursor-pointer
                flex-shrink-0 overflow-hidden shadow-lg
                ${isSelected
                  ? 'z-20 [--select-y:-10px] lg:[--select-y:-20px] ' + (
                      isJester ? 'border-purple-400 shadow-[0_0_14px_rgba(168,85,247,0.6)]' :
                      isRoyal  ? 'border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.6)]' :
                      isNoble  ? 'border-red-400   shadow-[0_0_14px_rgba(239,68,68,0.6)]' :
                                 'border-slate-300 shadow-[0_0_14px_rgba(148,163,184,0.6)]'
                    )
                  : 'z-10 [--select-y:0px] ' + (
                      isJester ? 'border-purple-900/70' :
                      isRoyal  ? 'border-amber-900/70' :
                      isNoble  ? 'border-red-900/70'   :
                                 'border-slate-700/70'
                    )
                }
                ${isJester ? 'bg-gradient-to-br from-purple-950 to-slate-900' :
                  isRoyal  ? 'bg-gradient-to-br from-amber-950 to-slate-900' :
                  isNoble  ? 'bg-gradient-to-br from-red-950   to-slate-900' :
                             'bg-gradient-to-br from-slate-800  to-slate-950'}
                dalmuti-hand-card aspect-[2/3]
              `}
              style={{
                transform: 'translateY(var(--select-y, 0px))',
                transition: 'transform 0.1s cubic-bezier(0.25, 0.46, 0.45, 0.94), border-color 0.08s, box-shadow 0.08s',
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
                willChange: 'transform',
              }}
            >
              {/* Card image */}
              {imageUrl && (
                <>
                  <div className="absolute inset-0 overflow-hidden opacity-[0.95]">
                    <Image
                      src={imageUrl}
                      alt={card.nameTH}
                      fill
                      sizes="100px"
                      style={{
                        objectFit: 'cover',
                        objectPosition: cardInfo?.imagePosition || 'center'
                      }}
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40 z-10" />
                </>
              )}

              {/* Rank number — top-left */}
              <span 
                className={`absolute top-0.5 left-1 font-black font-serif z-10 drop-shadow-md leading-none
                  ${isJester ? 'text-purple-400' : isRoyal ? 'text-amber-400' : isNoble ? 'text-red-300' : 'text-slate-300'}`}
                style={{ fontSize: 'var(--dalmuti-card-font-rank)' }}
              >
                {isJester ? 'J' : card.rank}
              </span>

              {/* Rank number — bottom-right (rotated) */}
              <span 
                className={`absolute bottom-0.5 right-1 font-black font-serif z-10 drop-shadow-md leading-none rotate-180
                  ${isJester ? 'text-purple-400' : isRoyal ? 'text-amber-400' : isNoble ? 'text-red-300' : 'text-slate-300'}`}
                style={{ fontSize: 'var(--dalmuti-card-font-rank)' }}
              >
                {isJester ? 'J' : card.rank}
              </span>

              {/* Name — vertical on right side */}
              <div className="absolute right-[2px] top-1 bottom-6 w-[10px] z-10 flex items-center justify-center pointer-events-none bg-gradient-to-l from-black/50 to-transparent backdrop-blur-[1px] rounded-tr-xl">
                <span 
                  className={`font-black whitespace-nowrap tracking-wide
                    ${isJester ? 'text-purple-200/90' : isRoyal ? 'text-amber-200/90' : isNoble ? 'text-red-200/90' : 'text-slate-200/90'}`}
                  style={{ 
                    fontSize: 'var(--dalmuti-card-font-name)',
                    transform: 'rotate(90deg)',
                    transformOrigin: 'center',
                  }}
                >
                  {card.nameTH}
                </span>
              </div>

              {/* Selected count badge — shown only on the first card of the selected group */}
              {isFirstOfSelectedGroup && groupCount > 0 && (
                <div
                  className={`
                    absolute top-1 right-1 z-30 min-w-[18px] h-[18px] px-1
                    rounded-full flex items-center justify-center
                    font-black text-[10px] leading-none shadow-lg pointer-events-none
                    ${isJester
                      ? 'bg-purple-500 text-white ring-1 ring-purple-300/60'
                      : isRoyal
                      ? 'bg-amber-400 text-[#0f0a00] ring-1 ring-amber-200/60'
                      : isNoble
                      ? 'bg-red-500 text-white ring-1 ring-red-300/60'
                      : 'bg-slate-300 text-slate-900 ring-1 ring-white/40'}
                  `}
                >
                  {groupCount}
                </div>
              )}

              {/* Selected shimmer */}
              {isSelected && (
                <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden rounded-xl">
                  <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/15 to-transparent -skew-x-12 animate-[shimmer_1.8s_ease-in-out_infinite]" />
                </div>
              )}
            </div>
          );
        })}
        <div className="shrink-0 w-2" />
      </div>
    </div>
  );
}
