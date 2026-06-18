import React from 'react';

interface OpponentsProps {
  state: any;
  myId: string;
  selectedTargetId?: string | null;
  onSelectTarget?: (id: string | null) => void;
}

export default function Opponents({ state, myId, selectedTargetId, onSelectTarget }: OpponentsProps) {
  const allPlayers = Object.values(state.players) as any[];
  const opponents = allPlayers.filter(p => p.id !== myId);

  return (
    <div className="flex justify-center gap-4 md:gap-8 w-full flex-wrap">
      {opponents.map((opp) => {
        const isCurrentTurn = state.playerOrder[state.currentPlayerIndex] === opp.id;
        const isSelected = selectedTargetId === opp.id;
        
        return (
          <div 
            key={opp.id} 
            className={`flex flex-col items-center ${opp.isAlive ? 'cursor-pointer' : ''}`}
            onClick={() => {
              if (opp.isAlive && onSelectTarget) {
                onSelectTarget(isSelected ? null : opp.id);
              }
            }}
          >
            <div className={`relative w-16 h-16 md:w-20 md:h-20 rounded-full border-4 flex items-center justify-center text-2xl transition-all ${
              isSelected
                ? 'border-green-400 bg-green-950/50 shadow-[0_0_20px_rgba(74,222,128,0.6)]'
                : isCurrentTurn 
                ? 'border-amber-400 bg-amber-900/50 shadow-[0_0_20px_rgba(251,191,36,0.6)] animate-pulse' 
                : 'border-slate-700 bg-slate-800 hover:border-slate-500'
            }`}>
              {opp.isAlive ? '🐱' : '💀'}
              {state.hostId === opp.id && (
                <span className="absolute -top-2 -right-2 text-xl">👑</span>
              )}
            </div>
            <div className="mt-2 text-center">
              <p className={`text-xs md:text-sm font-bold ${isSelected ? 'text-green-400' : isCurrentTurn ? 'text-amber-400' : 'text-slate-300'}`}>
                {opp.name}
              </p>
              {opp.isAlive ? (
                <p className="text-[10px] text-slate-400 bg-slate-900 px-2 rounded mt-1">ไพ่: {opp.handCount}</p>
              ) : (
                <p className="text-[10px] text-rose-500 bg-rose-950 px-2 rounded mt-1">ตายแล้ว</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
