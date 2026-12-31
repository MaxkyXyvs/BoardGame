import React from 'react';
import Image from 'next/image';
import { Role } from '../types';
import { useLanguage } from './LanguageContext';

import { assetPath } from '../utils/assetPath';

interface RoleCardProps {
  role: Role;
  revealed?: boolean;
}

export default function RoleCard({ role, revealed = true }: RoleCardProps) {
  const { language } = useLanguage();
  const isWerewolf = role.team === 'werewolf';
  const isVillager = role.team === 'villager';

  const themeClasses = isWerewolf
    ? 'border-rose-500/30 bg-gradient-to-b from-rose-950/80 to-slate-900/90 shadow-[0_0_20px_rgba(244,63,94,0.15)] text-rose-200'
    : isVillager
    ? 'border-blue-500/30 bg-gradient-to-b from-blue-950/80 to-slate-900/90 shadow-[0_0_20px_rgba(59,130,246,0.15)] text-blue-200'
    : 'border-amber-500/30 bg-gradient-to-b from-amber-950/80 to-slate-900/90 shadow-[0_0_20px_rgba(245,158,11,0.15)] text-amber-200';

  const roleName = language === 'la' && role.nameLa ? role.nameLa : role.nameTh;
  const roleDesc = language === 'la' && role.descriptionLa ? role.descriptionLa : role.descriptionTh;

  return (
    <div className="w-full h-full perspective-1000 group mx-auto">
      <div 
        className={`w-full h-full relative transition-transform duration-700 preserve-3d shadow-2xl rounded-2xl ${revealed ? '[transform:rotateY(180deg)]' : ''}`}
      >
        {/* ================= BACK OF CARD (Unrevealed State) ================= */}
        <div className="absolute inset-0 backface-hidden rounded-2xl border-2 border-slate-700 bg-slate-900 flex flex-col items-center justify-center p-6 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800 to-slate-950 opacity-40"></div>
          {/* Mysterious back-pattern */}
          <div className="w-16 h-16 rounded-full border border-slate-700/50 flex items-center justify-center mb-4 relative z-10">
            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center animate-pulse">
              <span className="text-xl text-slate-500 font-bold">?</span>
            </div>
          </div>
          <h3 className="text-slate-400 font-medium text-lg relative z-10 tracking-widest uppercase">
            {language === 'la' ? 'ບົດບາດລັບ' : 'บทบาทลับ'}
          </h3>
          <p className="text-slate-600 text-xs text-center mt-2 relative z-10 max-w-[180px]">
            {role ? (language === 'la' ? 'ແຕະປຸ່ມເຊັກບົດບາດເພື່ອສ່ອງເບິ່ງຕົວຕົນລັບຂອງທ່ານ' : 'แตะปุ่มเช็คบทบาทเพื่อส่องดูตัวตนลับของคุณ') : 'ปกปิด'}
          </p>
        </div>

        {/* ================= FRONT OF CARD (Revealed State) ================= */}
        <div 
          className={`absolute inset-0 backface-hidden [transform:rotateY(180deg)] rounded-2xl border-2 ${themeClasses} flex flex-col overflow-hidden bg-slate-950`}
        >
          {/* Shine effect animation */}
          <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden rounded-xl">
            <div className="absolute top-0 -left-[100%] w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12 animate-[shimmer_3s_ease-in-out_infinite]"></div>
          </div>

          {/* Top Section: Image & Name */}
          <div className="relative h-3/5 w-full border-b border-white/10">
            {role.imageUrl ? (
              <div className="absolute inset-0 overflow-hidden">
                <Image
                  src={assetPath(role.imageUrl)}
                  alt={roleName || role.nameEn}
                  fill
                  sizes="(max-width: 768px) 150px, 240px"
                  style={{
                    objectFit: (role.imageScale as any) || 'cover',
                    objectPosition: role.imagePosition || 'center'
                  }}
                  className="transition-all duration-300"
                />
              </div>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent" />
            )}
            
            {/* Dark overlay at top for name readability */}
            <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-black/90 via-black/40 to-transparent pointer-events-none" />
            
            {/* English Name - Vertical on the left edge */}
            <div 
              className="absolute top-4 left-2 bottom-4 z-10 flex items-center justify-center pointer-events-none"
            >
              <div className="bg-black/30 backdrop-blur-md py-4 px-1 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)]">
                <span 
                  className="text-[9px] opacity-90 tracking-[0.3em] font-mono uppercase text-white drop-shadow-md whitespace-nowrap"
                  style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                >
                  {role.nameEn}
                </span>
              </div>
            </div>

            {/* Name Header (Thai/Lao only) */}
            <div className="absolute top-0 left-0 right-0 z-10 pt-3 px-8 text-center pointer-events-none">
              <h2 className="text-xl font-extrabold tracking-wider drop-shadow-lg text-white leading-tight">
                {roleName}
              </h2>
            </div>

            {/* Team Badge */}
            <div className="absolute bottom-3 right-3 z-10">
              <span className={`flex items-center gap-1.5 text-[10px] font-bold tracking-widest px-2.5 py-1 rounded-full border uppercase backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.5)] ${
                isWerewolf
                  ? 'bg-rose-950/80 border-rose-500/50 text-rose-300 shadow-rose-900/50'
                  : isVillager
                  ? 'bg-blue-950/80 border-blue-500/50 text-blue-300 shadow-blue-900/50'
                  : 'bg-amber-950/80 border-amber-500/50 text-amber-300 shadow-amber-900/50'
              }`}>
                <span className="text-sm">{isWerewolf ? '🐺' : isVillager ? '🧑‍🌾' : '🎭'}</span>
                {isWerewolf ? (language === 'la' ? 'ຝ່າຍໝາປ່າ' : 'ฝ่ายหมาป่า') : isVillager ? (language === 'la' ? 'ຝ່າຍຊາວບ້ານ' : 'ฝ่ายชาวบ้าน') : (language === 'la' ? 'ອິດສະຫຼະ' : 'ฝ่ายที่สาม / อิสระ')}
              </span>
            </div>
            
            {/* Decorative bottom gradient for smooth transition */}
            <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none" />
          </div>

          {/* Bottom Section: Content */}
          <div className="relative flex-1 flex flex-col p-5 bg-gradient-to-b from-slate-950 to-slate-900">
            {/* Decorative divider line */}
            <div className="flex justify-center mb-4">
              <div className={`w-12 h-1 rounded-full ${
                isWerewolf ? 'bg-rose-500/70 shadow-[0_0_8px_rgba(244,63,94,0.5)]' : isVillager ? 'bg-blue-500/70 shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'bg-amber-500/70 shadow-[0_0_8px_rgba(245,158,11,0.5)]'
              }`}></div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar flex items-center justify-center">
              <p className="text-sm leading-relaxed text-slate-200 font-medium text-center drop-shadow-sm px-1">
                {roleDesc}
              </p>
            </div>

            {/* Bottom Priority/Status Badge */}
            <div className="flex justify-between items-center mt-4 pt-3 border-t border-white/10 text-[10px] font-mono opacity-50">
              <span>{language === 'la' ? 'ລໍາດັບຕື່ນ:' : 'ลำดับตื่น:'} {role.nightPriority === -1 ? (language === 'la' ? 'ບໍ່ຕື່ນ' : 'ไม่ตื่น') : `#${role.nightPriority}`}</span>
              <span>ID: {role.id.substring(0, 10)}</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
