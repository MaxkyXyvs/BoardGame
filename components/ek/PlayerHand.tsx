'use client';

import React from 'react';
import Image from 'next/image';
import { sounds } from '../../utils/sounds';

interface PlayerHandProps {
  hand: any[];
  selectedCards: string[];
  onSelectCard: (id: string) => void;
}

const cardImageMap: Record<string, string> = {
  EXPLODING_KITTEN: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/exploding-kitten.webp`,
  DEFUSE: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/defuse.webp`,
  SEE_THE_FUTURE: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/see-the-future.webp`,
  SHUFFLE: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/shuffle.webp`,
  SKIP: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/skip.webp`,
  NOPE: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/nope.webp`,
  ATTACK: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/attack.webp`,
  FAVOR: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/favor.webp`,
  CAT_1: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-watermelon.webp`,
  CAT_2: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-taco.webp`,
  CAT_3: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-beard.webp`,
  CAT_4: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-potato.webp`,
  CAT_5: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-rainbow.webp`,
};

const cardBorderMap: Record<string, string> = {
  DEFUSE: 'border-emerald-500/40 bg-emerald-950/20',
  EXPLODING_KITTEN: 'border-rose-500/40 bg-rose-950/20',
  NOPE: 'border-rose-400/40 bg-rose-950/20',
  ATTACK: 'border-orange-500/40 bg-orange-950/20',
  SKIP: 'border-blue-500/40 bg-blue-950/20',
  FAVOR: 'border-purple-500/40 bg-purple-950/20',
  SHUFFLE: 'border-slate-500/40 bg-slate-800/20',
  SEE_THE_FUTURE: 'border-pink-500/40 bg-pink-950/20',
};

const glowMap: Record<string, string> = {
  DEFUSE: 'shadow-emerald-500/40',
  EXPLODING_KITTEN: 'shadow-rose-500/50',
  NOPE: 'shadow-rose-400/40',
  ATTACK: 'shadow-orange-500/40',
  SKIP: 'shadow-blue-500/40',
  FAVOR: 'shadow-purple-500/40',
  SHUFFLE: 'shadow-slate-400/30',
  SEE_THE_FUTURE: 'shadow-pink-500/40',
};

const textBadgeMap: Record<string, string> = {
  DEFUSE: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  EXPLODING_KITTEN: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
  NOPE: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
  ATTACK: 'bg-orange-500/20 text-orange-300 border border-orange-500/30',
  SKIP: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  FAVOR: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
  SHUFFLE: 'bg-slate-500/20 text-slate-300 border border-slate-500/30',
  SEE_THE_FUTURE: 'bg-pink-500/20 text-pink-300 border border-pink-500/30',
};

export default function PlayerHand({ hand, selectedCards, onSelectCard }: PlayerHandProps) {
  const sortedHand = [...hand].sort((a, b) => a.type.localeCompare(b.type));

  return (
    <div className="flex-1 w-full flex flex-col overflow-visible min-h-0">
      {/* Scrollable card strip — no background, cards float on game gradient */}
      <div className="flex-1 overflow-x-auto overflow-y-visible custom-scrollbar touch-pan-x"
        style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
      >
        <div className="flex items-end h-full px-3 gap-1 pb-2 pt-8 w-fit mx-auto">
          {sortedHand.map((card) => {
            const isSelected = selectedCards.includes(card.id);
            const borderClass = cardBorderMap[card.type] || 'border-rose-900/40 bg-rose-950/20';
            const badgeClass = textBadgeMap[card.type] || 'bg-rose-950/30 text-rose-300/70 border border-rose-900/30';
            const glowClass = glowMap[card.type] || 'shadow-rose-500/20';
            const imageSrc = cardImageMap[card.type] || `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/exploding-kittens-icon.webp`;

            return (
              <div
                key={card.id}
                onClick={() => {
                  sounds.play('click');
                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    navigator.vibrate(12);
                  }
                  onSelectCard(card.id);
                }}
                className={`
                  relative rounded-xl border-2 flex flex-col bg-[#0d0202]/95 cursor-pointer select-none shrink-0
                  ${isSelected
                    ? `border-amber-400 shadow-xl ${glowClass} z-20 [--select-y:-10px] lg:[--select-y:-20px]`
                    : 'border-rose-900/50 z-10 [--select-y:0px] hover:border-rose-700/60'
                  }
                  w-[clamp(56px,13vw,82px)] lg:w-[clamp(96px,10vw,132px)] aspect-[2/3] transform transition-all duration-200
                `}
                style={{
                  transform: 'translateY(var(--select-y, 0px))',
                  transition: 'transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275), border-color 0.2s, box-shadow 0.2s',
                  padding: '4px',
                }}
              >
                {isSelected && (
                  <div className="absolute inset-0 rounded-xl ring-2 ring-amber-400/50 pointer-events-none" />
                )}

                <div className="w-full mb-0.5 flex shrink-0">
                  <span className={`font-extrabold px-1 py-0.5 rounded uppercase tracking-wider leading-none ${badgeClass}`}
                    style={{ fontSize: 'clamp(5px, 1.1vw, 8px)' }}
                  >
                    {card.type.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className={`w-full flex-1 rounded-lg overflow-hidden border ${borderClass} relative min-h-0`}>
                  <Image src={imageSrc} alt={card.name} fill sizes="(max-width: 768px) 80px, 120px" className="object-cover" />
                </div>

                <div className="w-full text-center font-black text-rose-100/80 border-t border-rose-900/30 mt-0.5 shrink-0 leading-tight"
                  style={{ fontSize: 'clamp(7px, 1.4vw, 11px)', padding: '2px 0' }}
                >
                  {card.name}
                </div>

                {/* Selected shimmer */}
                {isSelected && (
                  <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden rounded-xl">
                    <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/15 to-transparent -skew-x-12 animate-[shimmer_1.8s_ease-in-out_infinite]" />
                  </div>
                )}
              </div>
            );
          })}
          <div className="shrink-0 w-4" />
        </div>
      </div>
    </div>
  );
}
