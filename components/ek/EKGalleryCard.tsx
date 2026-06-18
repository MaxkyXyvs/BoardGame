import React from 'react';
import Image from 'next/image';
import { EKCardInfo } from '../../utils/ekCards';
import { useLanguage } from '../LanguageContext';

interface EKGalleryCardProps {
  card: EKCardInfo;
}

export default function EKGalleryCard({ card }: EKGalleryCardProps) {
  const { language } = useLanguage();

  const isDanger = card.theme === 'danger';
  const isAction = card.theme === 'action';
  const isCat = card.theme === 'cat';

  const themeClasses = isDanger
    ? 'border-rose-500/50 bg-gradient-to-b from-rose-950/80 to-slate-900/90 shadow-[0_0_20px_rgba(244,63,94,0.2)] text-rose-200'
    : isAction
    ? 'border-amber-500/50 bg-gradient-to-b from-amber-950/80 to-slate-900/90 shadow-[0_0_20px_rgba(245,158,11,0.2)] text-amber-200'
    : 'border-slate-500/40 bg-gradient-to-b from-slate-800/80 to-slate-900/90 shadow-[0_0_20px_rgba(148,163,184,0.1)] text-slate-300';

  const cardName = language === 'la' ? card.nameLA : card.nameTH;
  const cardDesc = language === 'la' ? card.descriptionLA : card.descriptionTH;

  return (
    <div className="w-full h-full perspective-1000 group mx-auto">
      <div className={`w-full h-full relative shadow-2xl rounded-2xl border-2 ${themeClasses} flex flex-col overflow-hidden bg-slate-950`}>
        
        {/* Shine effect animation */}
        <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden rounded-xl">
          <div className="absolute top-0 -left-[100%] w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12 animate-[shimmer_3s_ease-in-out_infinite]"></div>
        </div>

        {/* Top Section */}
        <div className="relative h-3/5 w-full border-b border-white/10 flex flex-col items-center justify-center bg-black/20">
          <div className="absolute inset-0 overflow-hidden">
            <Image
              src={card.imageUrl}
              alt={cardName}
              fill
              sizes="(max-width: 768px) 120px, 200px"
              style={{
                objectFit: 'cover',
                objectPosition: 'center'
              }}
            />
          </div>
          
          {/* Dark overlay at top/bottom for readability */}
          <div className="absolute top-0 inset-x-0 h-20 bg-gradient-to-b from-black/90 via-black/40 to-transparent pointer-events-none" />
          <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

          {/* English Name - Vertical on the left edge */}
          <div className="absolute top-4 left-2 bottom-4 z-10 flex items-center justify-center pointer-events-none hidden sm:flex">
            <div className="bg-black/30 backdrop-blur-md py-4 px-1.5 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)] opacity-50">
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
              isDanger ? 'bg-rose-500/70 shadow-[0_0_8px_rgba(244,63,94,0.5)]' : 
              isAction ? 'bg-amber-500/70 shadow-[0_0_8px_rgba(245,158,11,0.5)]' :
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
