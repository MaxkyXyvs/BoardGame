'use client';

import React from 'react';
import { Card, Combo } from './types';
import { getCombination, canBeat } from '../../server/domain/tienlen/validator';

interface BombButtonProps {
  selectedCards: Card[];
  pile: Combo | null;
  hasPassed: boolean;
  onCut: () => void;
  isMyTurn: boolean;
}

export default function BombButton({
  selectedCards,
  pile,
  hasPassed,
  onCut,
  isMyTurn,
}: BombButtonProps) {
  // If it's my turn, I can play bombs using the normal Play button, so no need for out-of-turn popup
  if (isMyTurn) return null;
  if (!pile) return null;
  if (selectedCards.length === 0) return null;

  // Let's validate the selected cards on the client side
  // Map client cards to format expected by server validator (they are identical)
  const clientCombo = getCombination(selectedCards as any);
  if (!clientCombo) return null;

  const isBomb = ['3pair', '4oak', '4pair'].includes(clientCombo.type);
  if (!isBomb) return null;

  // Enforce passing lockout exception: 4-pair bomb can cut even after passing
  if (hasPassed && clientCombo.type !== '4pair') {
    return null;
  }

  // Can this bomb beat the pile?
  const targetCombo = pile as any;
  if (!canBeat(clientCombo, targetCombo)) {
    return null;
  }

  return (
    <button
      onClick={onCut}
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 px-6 py-4.5 rounded-full font-black text-white bg-gradient-to-r from-red-600 via-orange-500 to-yellow-500 border-4 border-yellow-300 shadow-[0_0_24px_rgba(239,68,68,0.8)] hover:scale-105 active:scale-95 transition-transform tracking-widest text-sm uppercase flex items-center gap-2 animate-[pulse_1.2s_infinite]"
    >
      <span>💥</span>
      <span>ตัดไพ่! (BOMB)</span>
      <span>💥</span>
    </button>
  );
}
