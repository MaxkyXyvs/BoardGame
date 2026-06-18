'use client';

import React, { useEffect, useRef } from 'react';

interface GameLogProps {
  logs: string[];
}

export default function GameLog({ logs }: GameLogProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="w-full flex flex-col gap-1.5 rounded-2xl bg-black/40 p-3 border border-[#10b981]/10 shadow-lg text-slate-300">
      <h3 className="text-xs font-black font-mono tracking-widest text-[#34d399] border-b border-emerald-950 pb-1.5 uppercase flex items-center gap-1.5 select-none">
        <span>📜 ประวัติบันทึกการเล่น (Logs)</span>
      </h3>

      <div
        ref={containerRef}
        className="h-[clamp(80px,15vh,160px)] lg:h-[clamp(100px,25vh,200px)] overflow-y-auto pr-1 flex flex-col gap-1 custom-scrollbar text-[10px] lg:text-xs leading-relaxed font-sans"
      >
        {logs.length === 0 ? (
          <span className="text-slate-600 italic select-none">ยังไม่มีบันทึกข้อมูล...</span>
        ) : (
          logs.map((log, index) => {
            const isAlert = log.includes('🚨') || log.includes('⚠️');
            const isWinner = log.includes('🏆') || log.includes('🥇');
            const isCut = log.includes('💥');
            
            let textColor = 'text-slate-300';
            if (isAlert) textColor = 'text-amber-400 font-medium';
            else if (isWinner) textColor = 'text-yellow-400 font-bold';
            else if (isCut) textColor = 'text-red-400 font-bold';
            else if (log.includes('ผ่าน')) textColor = 'text-slate-500 italic';
            else if (log.includes('ลงใหม่') || log.includes('เริ่ม')) textColor = 'text-[#34d399] font-medium';

            return (
              <div
                key={index}
                className={`py-0.5 border-b border-slate-900/40 last:border-0 ${textColor}`}
              >
                {log}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
