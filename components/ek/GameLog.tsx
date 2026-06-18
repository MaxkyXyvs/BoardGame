import React, { useEffect, useRef } from 'react';

export default function GameLog({ logs }: { logs: string[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogStyle = (log: string) => {
    if (log.includes('💥') || log.includes('ระเบิด') || log.includes('ตาย')) return 'text-rose-400 bg-rose-950/30 border-l-2 border-rose-600/50';
    if (log.includes('🛑') || log.includes('NOPE') || log.includes('ขัดขวาง')) return 'text-orange-300 bg-orange-950/20 border-l-2 border-orange-600/40';
    if (log.includes('🔮') || log.includes('อนาคต')) return 'text-pink-300 bg-pink-950/20 border-l-2 border-pink-600/40';
    if (log.includes('🛠') || log.includes('กู้ระเบิด') || log.includes('Defuse')) return 'text-emerald-300 bg-emerald-950/20 border-l-2 border-emerald-600/40';
    if (log.includes('🏆') || log.includes('ชนะ') || log.includes('Winner')) return 'text-amber-300 bg-amber-950/20 border-l-2 border-amber-600/40';
    return 'text-rose-200/60 bg-rose-950/10';
  };

  return (
    <div className="h-full w-full bg-[#160303]/80 border border-rose-900/30 rounded-xl p-3 flex flex-col backdrop-blur-sm">
      <h3 className="text-[10px] font-black text-rose-300/50 mb-2 uppercase tracking-widest flex items-center gap-1.5">
        📜 <span>บันทึกเหตุการณ์</span>
      </h3>
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
        {logs.map((log, idx) => (
          <div key={idx} className={`text-xs rounded px-2 py-1.5 leading-tight ${getLogStyle(log)}`}>
            {log}
          </div>
        ))}
      </div>
    </div>
  );
}
