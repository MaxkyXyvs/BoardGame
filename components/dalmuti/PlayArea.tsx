import React from 'react';
import Image from 'next/image';
import { DalmutiGameState } from './types';
import { DALMUTI_CARDS } from '../../utils/dalmutiCards';

interface PlayAreaProps {
  gameState: DalmutiGameState;
  playerId: string;
  isMyTurn: boolean;
  selectedCount: number;
  isSubmitting: boolean;
  onPass: () => void;
  onPlay: () => void;
  onShowGallery: () => void;
}

export default function PlayArea({ gameState, playerId, isMyTurn, selectedCount, isSubmitting, onPass, onPlay, onShowGallery }: PlayAreaProps) {
  const currentTurnPlayer = gameState.playerOrder[gameState.currentPlayerIndex];
  const lastPlay = gameState.lastValidPlay;

  return (
    <div className="relative flex flex-col h-full min-h-0">
      {/* no border, no bg — transparent so root gradient shows through */}
      
      {/* Floating Guide/Manual Button */}
      <button
        onClick={onShowGallery}
        title="คู่มือไพ่"
        className="absolute top-2 right-2 lg:top-4 lg:right-4 z-20 px-2 py-1 lg:px-4 lg:py-2 rounded-lg border border-[#f0c040]/30 bg-[#1a1200]/90 hover:bg-[#2a1d00] hover:border-[#f0c040]/60 text-[#f0c040] flex items-center gap-1 lg:gap-1.5 transition active:scale-95 text-[10px] lg:text-sm font-bold shadow-md"
      >
        👑 <span className="hidden sm:inline">คู่มือไพ่</span>
      </button>

      {/* ── TOP: Current turn indicator ── */}
      <div className="shrink-0 flex items-center justify-center pt-1.5 pb-0.5 px-3 z-10">
        <div className="flex items-center gap-2 bg-[#0f0a00]/60 border border-[#f0c040]/20 rounded-lg px-3 py-1">
          <span className="text-[#f0c040]/60 text-[9px] font-mono tracking-widest uppercase shrink-0">เทิร์น:</span>
          <h3 className={`font-black text-xs truncate max-w-[180px] ${currentTurnPlayer === playerId ? 'text-[#f0c040] animate-pulse' : 'text-white'}`}>
            {currentTurnPlayer === playerId ? '✨ คุณ!' : (
              currentTurnPlayer?.startsWith('bot_')
                ? `🤖 ${gameState.players[currentTurnPlayer]?.name || 'บอท'} (กำลังคิด...)`
                : gameState.players[currentTurnPlayer]?.name
            )}
          </h3>
        </div>
      </div>

      {/* ── MIDDLE: Card pile ── */}
      <div className="flex-1 flex items-center justify-center px-3 min-h-0 z-10 dalmuti-play-pile-container">
        {lastPlay ? (
          <div className="flex flex-col items-center gap-1.5 w-full max-w-3xl dalmuti-play-pile-wrapper">
            <div className="flex justify-center" style={{ gap: '0' }}>
               {lastPlay.cards.map((card, idx) => {
                const isJester = card.rank === 13;
                const isRoyal = card.rank <= 2;
                const isNoble = card.rank >= 3 && card.rank <= 6;
                const cardInfo = DALMUTI_CARDS.find(c => c.rank === card.rank);
                const imageUrl = cardInfo?.imageUrl;

                return (
                  <div
                    key={card.id}
                    className={`
                      relative rounded-xl border-2 shadow-[0_8px_20px_rgba(0,0,0,0.5)]
                      flex flex-col items-center justify-center overflow-hidden flex-shrink-0
                      dalmuti-play-card
                      ${isJester ? 'border-purple-500/80 bg-gradient-to-br from-purple-950 to-slate-900' :
                        isRoyal ? 'border-amber-400/80 bg-gradient-to-br from-amber-950 to-slate-900' :
                        isNoble ? 'border-red-500/80 bg-gradient-to-br from-red-950 to-slate-900' :
                        'border-slate-400/80 bg-gradient-to-br from-slate-800 to-slate-950'}
                      aspect-[2/3]
                      ${idx === 0 ? '' : '-ml-[15px] lg:-ml-[32px]'}
                    `}
                    style={{
                      transform: `rotate(${(idx - (lastPlay.cards.length - 1) / 2) * 5}deg)`,
                    }}
                  >
                    {imageUrl ? (
                      <>
                        <div className="absolute inset-0 overflow-hidden opacity-[0.95]">
                          <Image
                            src={imageUrl}
                            alt={card.nameTH}
                            fill
                            sizes="120px"
                            style={{
                              objectFit: 'cover',
                              objectPosition: cardInfo?.imagePosition || 'center'
                            }}
                          />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40 z-10" />
                      </>
                    ) : (
                      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/20 to-transparent mix-blend-overlay" />
                    )}
                    {/* Rank number — top-left */}
                    <span 
                      className={`absolute top-0.5 left-1 font-black font-serif z-10 drop-shadow-md leading-none
                        ${isJester ? 'text-purple-400' : isRoyal ? 'text-amber-400' : isNoble ? 'text-red-300' : 'text-slate-300'}`}
                      style={{ fontSize: 'var(--dalmuti-playcard-font-rank)' }}
                    >
                      {isJester ? 'J' : card.rank}
                    </span>

                    {/* Rank number — bottom-right (rotated) */}
                    <span 
                      className={`absolute bottom-0.5 right-1 font-black font-serif z-10 drop-shadow-md leading-none rotate-180
                        ${isJester ? 'text-purple-400' : isRoyal ? 'text-amber-400' : isNoble ? 'text-red-300' : 'text-slate-300'}`}
                      style={{ fontSize: 'var(--dalmuti-playcard-font-rank)' }}
                    >
                      {isJester ? 'J' : card.rank}
                    </span>

                    {/* Name — vertical on right side */}
                    <div className="absolute right-[2px] top-1 bottom-6 w-[10px] z-10 flex items-center justify-center pointer-events-none bg-gradient-to-l from-black/50 to-transparent backdrop-blur-[1px] rounded-tr-xl">
                      <span 
                        className={`font-bold whitespace-nowrap tracking-wide drop-shadow-md
                          ${isJester ? 'text-purple-200' : isRoyal ? 'text-amber-200' : isNoble ? 'text-red-200' : 'text-slate-200'}`}
                        style={{ 
                          fontSize: 'var(--dalmuti-playcard-font-name)',
                          transform: 'rotate(90deg)',
                          transformOrigin: 'center',
                        }}
                      >
                        {card.nameTH}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-0.5 z-10">
              <span className="text-[#f0c040]/70 text-[9px] bg-[#2a1d00] px-2.5 py-0.5 rounded-full border border-[#f0c040]/20 leading-none">
                ลงโดย: {gameState.players[lastPlay.playerId]?.name}
              </span>
              <span className="text-white font-bold text-[9px] bg-[#f0c040]/20 border border-[#f0c040]/40 px-2.5 py-0.5 rounded-full text-center leading-none">
                ลง {lastPlay.count} ใบ &gt; Rank {lastPlay.effectiveRank}
              </span>
            </div>
          </div>
        ) : (
          <div className="drop-target pulse dalmuti-drop-target" role="button" aria-label="พื้นที่ลงไพ่ - ว่างเปล่า">
            <span className="text-[#f0c040]/80 text-sm font-bold text-center leading-snug">ว่างเปล่า<br/>ลากไพ่ลงที่นี่</span>
          </div>
        )}
      </div>

      {/* ── BOTTOM: action buttons — split left/right ── */}
      <div 
        className={`shrink-0 px-3 pb-1.5 flex justify-between gap-2 z-10 items-center transition-all duration-200 dalmuti-action-buttons h-[36px] lg:h-[64px] ${
          isMyTurn 
            ? 'opacity-100 pointer-events-auto' 
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          onClick={onPass}
          disabled={!lastPlay || isSubmitting}
          style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}
          className="bg-[#2a1d00]/95 border border-[#f0c040]/40 disabled:opacity-30 disabled:pointer-events-none text-[#f0c040] font-bold rounded-xl lg:rounded-2xl transition-[transform,opacity] duration-75 active:scale-95 py-1 lg:py-3 px-4 lg:px-10 text-xs lg:text-base min-h-[28px] lg:min-h-[48px]"
        >
          {isSubmitting ? '...' : 'ผ่าน'}
        </button>
        <button
          onClick={onPlay}
          disabled={selectedCount === 0 || isSubmitting}
          style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' } as React.CSSProperties}
          className="bg-[#f0c040] disabled:bg-[#f0c040]/25 text-[#0f0a00] disabled:text-[#0f0a00]/40 font-bold rounded-xl lg:rounded-2xl transition-[transform,opacity] duration-75 active:scale-95 shadow-[0_0_12px_rgba(240,192,64,0.4)] disabled:shadow-none py-1 lg:py-3 px-4 lg:px-10 text-xs lg:text-base min-h-[28px] lg:min-h-[48px]"
        >
          {isSubmitting ? '⏳' : `ลงไพ่ (${selectedCount})`}
        </button>
      </div>
    </div>
  );
}
