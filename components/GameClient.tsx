'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '../utils/socket';
import { GameRoom } from '../types';
import RoleCard from './RoleCard';
import NightPhaseUI from './NightPhaseUI';
import VotePanel from './VotePanel';
import GameLog from './GameLog';
import { sounds } from '../utils/sounds';
import confetti from 'canvas-confetti';
import { useLanguage } from './LanguageContext';

export default function GameClient({ roomId }: { roomId: string }) {
  const { language } = useLanguage();
  const router = useRouter();
  
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [nickname, setNickname] = useState('');
  const [myId, setMyId] = useState('');
  const [roleRevealed, setRoleRevealed] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [nightFeedback, setNightFeedback] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(true);
  const [reactionLog, setReactionLog] = useState<{ id: string; name: string; reaction: string }[]>([]);
  const roomRef = useRef<GameRoom | null>(null);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  useEffect(() => {
    const savedName = localStorage.getItem(`nickname_${roomId}`);
    if (savedName) {
      setNickname(savedName);
    }

    const socket = getSocket();
    setMyId(socket.id || '');
    setIsConnected(socket.connected);

    socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นนิรนาม' });

    const handleConnect = () => {
      setIsConnected(true);
      setMyId(socket.id || '');
      socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นนิรนาม' });
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    socket.on('room_update', (updatedRoom: GameRoom) => {
      const prevRoom = roomRef.current;
      if (prevRoom) {
        if (prevRoom.status !== updatedRoom.status) {
          if (updatedRoom.status === 'night') {
            sounds.play('wolfHowl');
          } else if (updatedRoom.status === 'day_discussion') {
            sounds.play('morningChime');
          } else if (updatedRoom.status === 'game_over') {
            sounds.play('killGong');
            confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.6 }
            });
          }
        }
      }

      setRoom(updatedRoom);
    });

    socket.on('join_error', (msg: string) => {
      alert(msg);
      router.push('/');
    });

    socket.on('game_error', (msg: string) => {
      alert(msg);
    });

    socket.on('night_action_feedback', (feedback: string) => {
      setNightFeedback(feedback);
    });

    const handleReaction = ({ playerId: senderId, reaction }: { playerId: string; reaction: string }) => {
      const senderName = roomRef.current?.players[senderId]?.name || 'ผู้ดำเนินรายการ';
      const newLog = { id: Math.random().toString(), name: senderName, reaction };
      setReactionLog(prev => [newLog, ...prev].slice(0, 3));
      setTimeout(() => {
        setReactionLog(prev => prev.filter(x => x.id !== newLog.id));
      }, 3000);
    };

    socket.on('player_reaction', handleReaction);

    sounds.play('werewolfBGM');

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('room_update');
      socket.off('join_error');
      socket.off('game_error');
      socket.off('night_action_feedback');
      socket.off('player_reaction', handleReaction);
      sounds.stop('werewolfBGM');
    };
  }, [roomId]);

  useEffect(() => {
    if (room?.status === 'lobby') {
      router.push(`/lobby/${roomId}`);
    }
  }, [room?.status, roomId, router]);

  useEffect(() => {
    if (room?.status === 'day_discussion' && room.discussionEndsAt) {
      const updateTimer = () => {
        const remaining = Math.max(0, Math.floor((room.discussionEndsAt! - Date.now()) / 1000));
        setTimeLeft(remaining);
      };
      updateTimer();
      const timer = setInterval(updateTimer, 1000);
      return () => clearInterval(timer);
    } else {
      setTimeLeft(null);
    }
  }, [room?.status, room?.discussionEndsAt]);

  if (!room) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950">
        <div className="w-12 h-12 rounded-full border-2 border-slate-800 border-t-rose-600 animate-spin mb-4"></div>
        <p className="text-xs text-slate-500 font-mono uppercase">กำลังเชื่อมต่อข้อมูลบอร์ดเกม...</p>
      </div>
    );
  }

  const me = room.players[myId];
  const isReconnecting = !me && Object.values(room.players).some(p => p.name === nickname);

  if (isReconnecting) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950">
        <div className="w-12 h-12 rounded-full border-2 border-slate-800 border-t-blue-600 animate-spin mb-4"></div>
        <p className="text-xs text-slate-500 font-mono uppercase">กำลังเชื่อมต่อเซสชันของคุณอีกครั้ง...</p>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950 text-center">
        <h2 className="text-lg font-bold text-white mb-2">ไม่พบผู้เล่นในเซสชันห้องนี้</h2>
        <button
          onClick={() => router.push('/')}
          className="mt-4 px-5 py-2.5 bg-rose-600 rounded-xl text-xs font-bold"
        >
          กลับหน้าหลัก
        </button>
      </div>
    );
  }

  const handleNightActionSubmit = (targetId1?: string, targetId2?: string) => {
    if (me.role) {
      const socket = getSocket();
      socket.emit('submit_night_action', {
        roomId,
        roleId: room.currentPhase?.roleId || me.role.id,
        targetId1,
        targetId2
      });
    }
  };

  const handleVoteSubmit = (targetId: string) => {
    const socket = getSocket();
    socket.emit('submit_vote', { roomId, targetId });
  };

  if (room.status === 'game_over') {
    const isWinner = room.winner?.playerIds.includes(myId);
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(225,29,72,0.08) 0%, rgba(225,29,72,0) 70%)' }}></div>
        <div className="z-10 flex flex-col items-center gap-6">
          <div className="w-20 h-20 rounded-full border border-amber-500/40 bg-amber-950/15 flex items-center justify-center mb-2 animate-pulse">
            <span className="text-4xl">🏆</span>
          </div>

          <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">
            {isWinner ? 'คุณเป็นผู้ชนะ!' : 'สิ้นสุดการแข่งขัน'}
          </h1>
          
          <div className="glass-panel border-amber-500/30 rounded-2xl p-5 max-w-sm">
            <p className="text-sm text-slate-300 leading-relaxed font-bold">
              {room.winner?.messageTh}
            </p>
          </div>

          <button
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
          >
            กลับหน้าหลัก
          </button>
        </div>
      </main>
    );
  }

  if (room.status === 'role_reveal') {
    return (
      <main className="min-h-screen flex flex-col p-4 md:p-6 max-w-2xl mx-auto justify-center items-center gap-6">
        <h2 className="text-2xl font-black text-amber-500 animate-pulse">ตรวจสอบบทบาทของคุณ</h2>
        <RoleCard role={me.role!} revealed={roleRevealed} />
        <button
          onClick={() => {
            sounds.play('click');
            setRoleRevealed(!roleRevealed);
          }}
          className="text-xs px-5 py-2.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800 hover:text-white text-slate-400 font-bold transition"
        >
          {roleRevealed ? '🛡️ ซ่อนบทบาทลับ' : '👁️ แตะเพื่อเปิดดูบทบาทลับ'}
        </button>
        <p className="text-xs text-slate-500 mt-4">รอผู้ดำเนินรายการเข้าสู่คืนแรก...</p>
      </main>
    );
  }

  if (!me.isAlive) {
    return (
      <main className="min-h-screen flex flex-col p-6 max-w-xl mx-auto justify-between select-none">
        <div className="flex flex-col gap-6 items-center justify-center flex-1 my-8">
          <div className="w-16 h-16 rounded-full border border-purple-500/20 bg-purple-950/10 flex items-center justify-center animate-pulse">
            <span className="text-3xl">💀</span>
          </div>
          <h2 className="text-2xl font-black text-purple-400">คุณเสียชีวิตแล้วในเกมนี้</h2>
          <p className="text-xs text-slate-500 text-center max-w-[280px] leading-relaxed">
            คุณสามารถนั่งฟังเหตุการณ์และติดตามผลโหวต แต่อภิสิทธิ์ในการกระทำช่วงคืน/โหวตกลางวันจะถูกระงับ
          </p>

          <div className="w-full mt-4">
            <GameLog logs={room.logs} />
          </div>
        </div>

        <button
          onClick={() => router.push('/')}
          className="w-full py-3 bg-slate-900 border border-slate-800 text-slate-400 font-bold text-xs rounded-xl hover:text-white transition"
        >
          กลับหน้าหลัก
        </button>
      </main>
    );
  }

  const isNight = room.status === 'night';
  const currentPhase = room.currentPhase;

  return (
    <main className="min-h-screen flex flex-col p-4 md:p-6 max-w-2xl mx-auto justify-between gap-6">
      {isNight && currentPhase && (
        <NightPhaseUI
          currentPhase={currentPhase}
          player={me}
          livingPlayers={Object.values(room.players).filter((p) => p.isAlive)}
          onSubmitAction={handleNightActionSubmit}
          feedback={nightFeedback}
        />
      )}

      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-900/40 border border-slate-800 p-4 rounded-2xl">
        <div className="flex justify-between items-center w-full sm:w-auto gap-6">
          <div>
            <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase">ห้องเล่นเกม</span>
            <h2 className="text-lg font-black text-white font-mono">{roomId}</h2>
          </div>
          
          {/* Emoji Reaction Bar */}
          <div className="flex gap-1 bg-black/40 backdrop-blur-sm border border-slate-800 rounded-full px-2.5 py-1 z-10">
            {['👍', '👎', '😂', '😮', '😡', '💀', '💣'].map(emoji => (
              <button
                key={emoji}
                onClick={() => { sounds.play('click'); getSocket().emit('send_reaction', { roomId, reaction: emoji }); }}
                className="hover:scale-125 transition text-base active:scale-95 px-1"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <div className="text-center w-full sm:w-auto">
          <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase">เฟสปัจจุบัน</span>
          <p className="text-xs font-bold text-rose-500">
            {room.status === 'night'
              ? `คืนที่ ${room.nightCount} (ตื่นหลับตา)`
              : room.status === 'day_discussion'
              ? 'หารือกลางวัน'
              : room.status === 'day_voting'
              ? 'เปิดโหวตกลางวัน'
              : 'เกริ่นตอนเช้า'}
          </p>
        </div>
        <div className="text-right">
          <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase">บทบาทของคุณ</span>
          <p className="text-xs font-bold text-blue-400">{language === 'la' && me.role?.nameLa ? me.role.nameLa : me.role?.nameTh}</p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-6 gap-4">
        <RoleCard role={me.role!} revealed={roleRevealed} />
        
        <button
          onClick={() => {
            sounds.play('click');
            setRoleRevealed(!roleRevealed);
          }}
          className="text-xs px-5 py-2.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800 hover:text-white text-slate-400 font-bold transition"
        >
          {roleRevealed ? '🛡️ ซ่อนบทบาทลับ' : '👁️ แตะเพื่อเปิดดูบทบาทลับ'}
        </button>
      </div>

      {timeLeft !== null && room.status === 'day_discussion' && (
        <div className="flex flex-col items-center justify-center my-2">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest mb-1">เวลาหารือที่เหลือ</span>
          <span className="text-4xl font-mono text-blue-400 font-bold">
            {Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}
          </span>
        </div>
      )}

      {room.status === 'day_voting' && (
        <VotePanel
          players={room.players}
          myId={myId}
          votes={room.votes}
          onSubmitVote={handleVoteSubmit}
        />
      )}

      <div className="w-full flex flex-col gap-4">
        <GameLog logs={room.logs} />
      </div>

      <div className="text-center text-[9px] font-mono text-slate-700 py-2 border-t border-white/[0.04]">
        WEREWOLF DELUXE CLIENT • ROOM {roomId}
      </div>

      {/* Floating Reaction Notification List */}
      <div className="fixed top-20 left-4 z-50 flex flex-col gap-2 pointer-events-none">
        {reactionLog.map(r => (
          <div key={r.id} className="bg-slate-900/95 border border-slate-800 rounded-2xl px-4 py-2 text-xs text-slate-200 flex items-center gap-2 shadow-2xl animate-in slide-in-from-left-4 duration-300">
            <span className="font-bold text-amber-400">{r.name}:</span>
            <span className="text-lg animate-bounce">{r.reaction}</span>
          </div>
        ))}
      </div>

      {!isConnected && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
          <div className="glass-panel border-amber-500/30 rounded-3xl p-8 max-w-sm flex flex-col items-center gap-4 shadow-2xl relative overflow-hidden bg-slate-900/90">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent" />
            <div className="w-16 h-16 rounded-full border border-amber-500/20 bg-amber-950/20 flex items-center justify-center mb-2 animate-bounce">
              <span className="text-3xl">⚠️</span>
            </div>
            <h3 className="text-lg font-bold text-white">การเชื่อมต่อขาดหาย</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-[240px]">
              สัญญาณอินเทอร์เน็ตหลุดชั่วคราว กำลังพยายามเชื่อมต่อห้องเล่นเกมใหม่อีกครั้ง...
            </p>
            <div className="w-8 h-8 rounded-full border-2 border-amber-500/20 border-t-amber-500 animate-spin mt-2"></div>
          </div>
        </div>
      )}
    </main>
  );
}
