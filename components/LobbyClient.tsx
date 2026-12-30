'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '../utils/socket';
import { GameRoom } from '../types';
import { sounds } from '../utils/sounds';

export default function LobbyClient({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [nickname, setNickname] = useState('');

  useEffect(() => {
    const savedName = localStorage.getItem(`nickname_${roomId}`);
    if (savedName) {
      setNickname(savedName);
    }

    const socket = getSocket();

    // Rejoin just in case socket disconnected/refreshed
    socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นนิรนาม' });

    socket.on('room_update', (updatedRoom: GameRoom) => {
      setRoom(updatedRoom);
      
      // If game has started, redirect to game screen
      if (updatedRoom.status !== 'lobby') {
        router.push(`/game?room=${encodeURIComponent(roomId)}`);
      }
    });

    sounds.play('werewolfBGM');

    return () => {
      socket.off('room_update');
      sounds.stop('werewolfBGM');
    };
  }, [roomId, router]);

  if (!room) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950">
        <div className="w-12 h-12 rounded-full border-2 border-slate-800 border-t-rose-600 animate-spin mb-4"></div>
        <p className="text-xs text-slate-500 font-mono uppercase">กำลังเชื่อมต่อเซิร์ฟเวอร์ห้อง {roomId}...</p>
      </div>
    );
  }

  const playersList = Object.values(room.players);

  return (
    <main className="min-h-screen flex flex-col p-6 max-w-xl mx-auto justify-between">
      {/* Top Header */}
      <div className="flex justify-between items-center bg-slate-900/40 border border-slate-800 p-4 rounded-2xl mt-4">
        <div>
          <span className="text-[10px] font-mono tracking-widest text-slate-500 uppercase">รหัสห้องเล่นเกม</span>
          <h1 className="text-2xl font-black text-white font-mono tracking-wider">{roomId}</h1>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-mono tracking-widest text-slate-500 uppercase">ชื่อของคุณ</span>
          <p className="text-sm font-bold text-rose-500">{nickname || 'กำลังโหลด...'}</p>
        </div>
      </div>

      {/* Main Info Box */}
      <div className="my-8 flex-1 flex flex-col gap-6 justify-center">
        <div className="text-center py-6">
          <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto mb-4 animate-bounce">
            <span className="text-lg">⏳</span>
          </div>
          <h2 className="text-xl font-bold text-white">อยู่ระหว่างรอเริ่มบอร์ดเกม</h2>
          <p className="text-xs text-slate-400 mt-2 max-w-[285px] mx-auto leading-relaxed">
            ผู้ดำเนินรายการกำลังเตรียมการ์ดและจัดสำรับบทบาท กรุณาเปิดหน้านี้รอไว้
          </p>
        </div>

        {/* Player Counter */}
        <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex justify-between items-center border-b border-white/[0.04] pb-2 text-xs font-medium text-slate-400">
            <span>สมาชิกในห้อง</span>
            <span>{playersList.length} คน</span>
          </div>

          <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
            {playersList.map((player) => (
              <div
                key={player.id}
                className={`flex justify-between items-center p-3 rounded-xl border transition ${
                  player.name === nickname
                    ? 'bg-rose-950/10 border-rose-500/30'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <span className="text-xs font-bold text-slate-200">{player.name}</span>
                {player.name === nickname ? (
                  <span className="text-[9px] font-bold text-rose-400 bg-rose-950/60 border border-rose-500/20 px-2 py-0.5 rounded">
                    คุณ
                  </span>
                ) : (
                  <span className="text-[9px] text-slate-500 bg-slate-900 px-2 py-0.5 rounded">
                    ผู้เล่นคนอื่น
                  </span>
                )}
              </div>
            ))}

            {playersList.length === 0 && (
              <p className="text-center text-xs text-slate-600 py-4">ไม่มีผู้เล่นเข้าร่วมขณะนี้</p>
            )}
          </div>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="text-center py-4 border-t border-white/[0.04] text-[9px] text-slate-700 font-mono">
        ULTIMATE WEREWOLF LOBBY • KEEP THIS SCREEN OPEN
      </div>
    </main>
  );
}
