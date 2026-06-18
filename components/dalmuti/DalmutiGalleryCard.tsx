import React from 'react';
import Image from 'next/image';
import { DalmutiCardInfo } from '../../utils/dalmutiCards';
import { useLanguage } from '../LanguageContext';

interface DalmutiGalleryCardProps {
  card: DalmutiCardInfo;
}

export default function DalmutiGalleryCard({ card }: DalmutiGalleryCardProps) {
  const { language } = useLanguage();
  
  const isJester = card.theme === 'jester';
  const isRoyal = card.theme === 'royal';
  const isNoble = card.theme === 'noble';

  const themeClasses = isJester
    ? 'border-purple-500/50 bg-gradient-to-b from-purple-950/80 to-slate-900/90 shadow-[0_0_20px_rgba(168,85,247,0.2)] text-purple-200'
    : isRoyal
    ? 'border-amber-400/50 bg-gradient-to-b from-amber-950/80 to-slate-900/90 shadow-[0_0_20px_rgba(251,191,36,0.2)] text-amber-200'
    : isNoble
    ? 'border-red-500/50 bg-gradient-to-b from-red-950/80 to-slate-900/90 shadow-[0_0_20px_rgba(239,68,68,0.15)] text-red-200'
    : 'border-slate-500/40 bg-gradient-to-b from-slate-800/80 to-slate-900/90 shadow-[0_0_20px_rgba(148,163,184,0.1)] text-slate-300';

  const cardName = language === 'la' && card.nameLA ? card.nameLA : card.nameTH;
  const cardDesc = language === 'la' && card.descriptionLA ? card.descriptionLA : card.descriptionTH;

  return (
    <div className="w-full h-full perspective-1000 group mx-auto">
      <div className={`w-full h-full relative shadow-2xl rounded-2xl border-2 ${themeClasses} flex flex-col overflow-hidden bg-slate-950`}>
        
        {/* Shine effect animation */}
        <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden rounded-xl">
          <div className="absolute top-0 -left-[100%] w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12 animate-[shimmer_3s_ease-in-out_infinite]"></div>
        </div>

        {/* Top Section */}
        <div className="relative h-3/5 w-full border-b border-white/10 flex flex-col items-center justify-center bg-black/20">
          {card.imageUrl ? (
            <div className="absolute inset-0 overflow-hidden">
              <Image
                src={card.imageUrl}
                alt={cardName}
                fill
                sizes="(max-width: 768px) 120px, 200px"
                style={{
                  objectFit: (card.imageScale as any) || 'cover',
                  objectPosition: card.imagePosition || 'center'
                }}
              />
            </div>
          ) : (
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/20 to-transparent mix-blend-overlay"></div>
          )}
          
          {/* Dark overlay at top/bottom for readability */}
          <div className="absolute top-0 inset-x-0 h-20 bg-gradient-to-b from-black/90 via-black/40 to-transparent pointer-events-none" />
          <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

          <div className="absolute top-2 left-2 lg:top-4 lg:left-4 z-10">
            <span className={`text-2xl lg:text-4xl font-serif font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] ${isJester ? 'text-purple-300' : isRoyal ? 'text-amber-300' : 'text-slate-200'}`}>
              {isJester ? 'J' : card.rank}
            </span>
          </div>
          <div className="absolute bottom-2 right-2 lg:bottom-4 lg:right-4 rotate-180 z-10">
            <span className={`text-2xl lg:text-4xl font-serif font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] ${isJester ? 'text-purple-300' : isRoyal ? 'text-amber-300' : 'text-slate-200'}`}>
              {isJester ? 'J' : card.rank}
            </span>
          </div>
 
          {!card.imageUrl && (
            <div className="z-10 flex flex-col items-center">
              <div className={`text-4xl lg:text-6xl mb-2 lg:mb-4 drop-shadow-2xl ${isJester ? 'text-purple-400' : isRoyal ? 'text-amber-400' : isNoble ? 'text-red-400' : 'text-slate-400'}`}>
                {isJester ? '🃏' : isRoyal ? '👑' : isNoble ? '⚜️' : '🌾'}
              </div>
            </div>
          )}
 
          {/* English Name - Vertical on the left edge */}
          <div className="absolute top-4 left-2 bottom-4 z-10 flex items-center justify-center pointer-events-none hidden sm:flex">
            <div className="bg-black/30 backdrop-blur-md py-4 px-1 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)] opacity-50">
              <span 
                className="text-[9px] opacity-90 tracking-[0.3em] font-mono uppercase text-white drop-shadow-md whitespace-nowrap"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                {card.name}
              </span>
            </div>
          </div>
 
          {/* Name Header */}
          <div className="absolute bottom-2 lg:bottom-4 left-0 right-0 z-10 text-center pointer-events-none">
            <h2 className="text-base sm:text-lg lg:text-2xl font-black tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] text-white">
              {cardName}
            </h2>
          </div>
        </div>
 
        {/* Bottom Section: Content */}
        <div className="relative flex-1 flex flex-col p-2.5 lg:p-5 bg-gradient-to-b from-slate-950 to-slate-900">
          <div className="flex justify-center mb-1.5 lg:mb-4">
            <div className={`w-8 h-0.5 lg:w-12 lg:h-1 rounded-full ${
              isJester ? 'bg-purple-500/70 shadow-[0_0_8px_rgba(168,85,247,0.5)]' : 
              isRoyal ? 'bg-amber-500/70 shadow-[0_0_8px_rgba(251,191,36,0.5)]' :
              isNoble ? 'bg-red-500/70 shadow-[0_0_8px_rgba(239,68,68,0.5)]' :
              'bg-slate-500/70 shadow-[0_0_8px_rgba(148,163,184,0.5)]'
            }`}></div>
          </div>
 
          <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col items-center justify-start pt-1 lg:pt-2">
            <p className="text-[10px] sm:text-xs lg:text-sm leading-normal lg:leading-relaxed text-slate-200 font-medium text-center drop-shadow-sm px-1 lg:px-2">
              {cardDesc}
            </p>
          </div>
 
          <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/10 text-[8px] lg:text-[10px] font-mono opacity-60">
            <span className="flex items-center gap-1">
              <span>{language === 'la' ? 'ມີໃນກອງ:' : 'มีในกอง:'}</span>
              <strong className="text-white bg-white/10 px-1 lg:px-1.5 py-0.5 rounded">{card.count} {language === 'la' ? 'ໃບ' : 'ใบ'}</strong>
            </span>
            <span className="uppercase tracking-widest">{card.theme}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
