import React, { useEffect, useRef } from 'react';

interface GameLogProps {
  logs: string[];
}

export default function GameLog({ logs }: GameLogProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logs to bottom when updated
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogIcon = (log: string) => {
    if (log.includes('หมาป่า')) return '🐺';
    if (log.includes('ประหาร') || log.includes('แขวนคอ')) return '🗳️';
    if (log.includes('เสียชีวิต') || log.includes('ตาย')) return '💀';
    if (log.includes('คุ้มครอง') || log.includes('ทหารยาม')) return '🛡️';
    if (log.includes('หมอดู') || log.includes('ทำนาย')) return '🔮';
    if (log.includes('ค่ำคืน')) return '🌙';
    if (log.includes('เช้าวันใหม่')) return '☀️';
    if (log.includes('ลัทธิ')) return '🌀';
    if (log.includes('เป่าปี่')) return '🎵';
    if (log.includes('บาทหลวง')) return '✝️';
    if (log.includes('เริ่มเกม') || log.includes('สร้างห้อง')) return '🎮';
    return '📝';
  };

  return (
    <div className="w-full glass-panel rounded-2xl p-6 flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          📜 บันทึกเหตุการณ์ (Game Logs)
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          ประวัติการกระทำและสถานการณ์ในหมู่บ้าน
        </p>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[220px] bg-slate-950/60 rounded-xl border border-slate-800 p-4 overflow-y-auto flex flex-col gap-2.5 scroll-smooth"
      >
        {logs.map((log, index) => {
          const icon = getLogIcon(log);
          const isHeader = log.startsWith('===') || log.includes('เริ่มต้น');
          
          return (
            <div
              key={index}
              className={`text-xs flex items-start gap-2.5 ${
                isHeader 
                  ? 'text-rose-400 font-bold border-y border-white/[0.04] py-1 text-center justify-center' 
                  : 'text-slate-300'
              }`}
            >
              {!isHeader && <span className="text-sm select-none">{icon}</span>}
              <span className="leading-relaxed whitespace-pre-wrap">{log}</span>
            </div>
          );
        })}

        {logs.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
            ยังไม่มีประวัติการบันทึกข้อมูล
          </div>
        )}
      </div>
    </div>
  );
}
