import React from 'react';
import { Player } from '../types';

interface PlayerGridProps {
  players: Record<string, Player>;
  moderatorMode?: boolean;
  hideRoles?: boolean;
  onKillPlayer?: (id: string) => void;
  onRevivePlayer?: (id: string) => void;
  onMutePlayer?: (id: string) => void;
  onKickPlayer?: (id: string) => void;
}

export default function PlayerGrid({
  players,
  moderatorMode = false,
  hideRoles = false,
  onKillPlayer,
  onRevivePlayer,
  onMutePlayer,
  onKickPlayer
}: PlayerGridProps) {
  const playerList = Object.values(players);

  return (
    <div className="w-full glass-panel rounded-2xl p-6 flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          👥 ทำเนียบผู้เล่น ({playerList.length} คน)
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          {moderatorMode 
            ? 'ตรวจสอบสถานะ บทบาท และควบคุมผู้เล่นเรียลไทม์' 
            : 'รายชื่อผู้เล่นและสถานะปัจจุบันในหมู่บ้าน'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {playerList.map((player) => {
          const isAlive = player.isAlive;
          const role = player.role;
          const team = role?.team;

          const teamBorder = !role || hideRoles
            ? 'border-slate-800'
            : team === 'werewolf'
            ? 'border-rose-950/40 bg-rose-950/5'
            : team === 'villager'
            ? 'border-blue-950/40 bg-blue-950/5'
            : 'border-amber-950/40 bg-amber-950/5';

          return (
            <div
              key={player.id}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition ${
                isAlive ? teamBorder : 'border-slate-900 bg-slate-950/40 opacity-55'
              }`}
            >
              {/* Top Details */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-start">
                  <h3 className={`font-bold text-sm truncate max-w-[120px] ${isAlive ? 'text-white' : 'text-slate-500 line-through'}`}>
                    {player.name}
                  </h3>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                    isAlive 
                      ? 'bg-green-950 border border-green-500/30 text-green-400' 
                      : 'bg-slate-900 border border-slate-700/50 text-slate-500'
                  }`}>
                    {isAlive ? 'มีชีวิต' : 'เสียชีวิต 💀'}
                  </span>
                </div>

                {/* Role (revealed for host unless Blind Mode is enabled) */}
                {role && !hideRoles && (
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className={`text-[10px] font-bold ${
                      team === 'werewolf' ? 'text-rose-400' : team === 'villager' ? 'text-blue-400' : 'text-amber-400'
                    }`}>
                      {role.nameTh}
                    </span>
                    <span className="text-[8px] opacity-40 font-mono uppercase">({role.nameEn})</span>
                  </div>
                )}
                {role && hideRoles && (
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-slate-500">🔒 ซ่อนบทบาท</span>
                  </div>
                )}
              </div>

              {/* Status Badges */}
              <div className="flex flex-wrap gap-1">
                {player.isMuted && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-950 border border-purple-500/30 text-purple-400">
                    🔇 โดนใบ้
                  </span>
                )}
                {player.isHypnotized && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-500/30 text-indigo-400">
                    🌀 สะกดจิต
                  </span>
                )}
                {player.isCult && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/30 text-emerald-400">
                    🔥 ลัทธิ
                  </span>
                )}
                {player.loverId && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-pink-950 border border-pink-500/30 text-pink-400">
                    💘 คู่รัก
                  </span>
                )}
                {player.isSilverBullet && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-500/30 text-zinc-400">
                    🔫 กระสุนเงิน
                  </span>
                )}
              </div>

              {/* Moderator Controls */}
              {moderatorMode && (
                <div className="flex gap-1.5 mt-2 pt-2 border-t border-white/[0.04]">
                  {onKickPlayer ? (
                    <button
                      onClick={() => onKickPlayer(player.id)}
                      className="flex-1 py-1 text-[10px] bg-red-950/40 hover:bg-red-900/40 border border-red-500/30 text-red-300 rounded transition"
                    >
                      เตะออก 👢
                    </button>
                  ) : (
                    <>
                      {isAlive ? (
                        <button
                          onClick={() => onKillPlayer?.(player.id)}
                          className="flex-1 py-1 text-[10px] bg-red-950/40 hover:bg-red-900/40 border border-red-500/30 text-red-300 rounded transition"
                        >
                          ฆ่า 💀
                        </button>
                      ) : (
                        <button
                          onClick={() => onRevivePlayer?.(player.id)}
                          className="flex-1 py-1 text-[10px] bg-green-950/40 hover:bg-green-900/40 border border-green-500/30 text-green-300 rounded transition"
                        >
                          ชุบ ✨
                        </button>
                      )}
                      <button
                        onClick={() => onMutePlayer?.(player.id)}
                        className={`px-2 py-1 text-[10px] rounded border transition ${
                          player.isMuted
                            ? 'bg-purple-600 text-white border-purple-500'
                            : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        ใบ้
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {playerList.length === 0 && (
          <div className="col-span-full py-8 text-center text-xs text-slate-500">
            ยังไม่มีผู้เล่นเข้ามาในระบบห้องล็อบบี้ขณะนี้
          </div>
        )}
      </div>
    </div>
  );
}
