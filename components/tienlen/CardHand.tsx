'use client';

import React from 'react';
import { Card } from './types';
import TienLenCard from './TienLenCard';
import { sounds } from '../../utils/sounds';

interface CardHandProps {
  hand: Card[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  isFirstPlay: boolean;
}

export default function CardHand({
  hand,
  selectedIds,
  onToggleSelect,
  isFirstPlay,
}: CardHandProps) {
  if (!hand || hand.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-[#34d399]/30 font-mono text-sm">— ไม่มีไพ่ในมือ —</span>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full overflow-x-auto overflow-y-visible custom-scrollbar touch-pan-x"
      style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
    >
      {/* Centered card row — floats on game bg, no container background */}
      <div
        className="flex items-end h-full px-4 gap-1 lg:gap-1.5 w-fit mx-auto"
        style={{ paddingBottom: '6px', paddingTop: '24px' }}
      >
        {hand.map((card) => {
          const isSelected = selectedIds.includes(card.id);
          const isForced = isFirstPlay && card.rank === 3 && card.suit === 4;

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
              className="flex-shrink-0"
            >
              <TienLenCard
                card={card}
                isSelected={isSelected}
                isForced3S={isForced}
              />
            </div>
          );
        })}
        <div className="shrink-0 w-3" />
      </div>
    </div>
  );
}
