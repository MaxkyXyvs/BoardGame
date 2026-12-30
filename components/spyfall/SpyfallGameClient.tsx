'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '../../utils/socket';
import { SpyfallGameState } from '../../server/domain/spyfall/types';
import { SPYFALL_LOCATIONS } from '../../server/domain/spyfall/locations';

const DURATION_OPTIONS = [
  { label: '3 นาที', seconds: 180 },
  { label: '5 นาที', seconds: 300 },
  { label: '8 นาที', seconds: 480 },
  { label: '10 นาที', seconds: 600 },
];

export default function SpyfallGameClient({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<SpyfallGameState | null>(null);
  const [myId, setMyId] = useState<string>('');
  const [cardHidden, setCardHidden] = useState(true);
  const [crossedOut, setCrossedOut] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ทั้งหมด');
  const [showGuessModal, setShowGuessModal] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const socket = getSocket();
    const nickname = localStorage.getItem(`nickname_${roomId}`) || 'ผู้เล่น';

    const syncId = () => setMyId(socket.id || '');
    syncId();

    const handleRoomUpdate = (updated: SpyfallGameState) => {
      setMyId(socket.id || '');
      setRoom((prev) => {
        // Reset card hidden & crossed out on new round
        if (prev && prev.roundNumber !== updated.roundNumber && updated.phase === 'PLAYING') {
          setCardHidden(true);
          setCrossedOut({});
          setShowGuessModal(false);
        }
        return updated;
      });
    };

    const handleError = (msg: string) => {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 3500);
    };

    const handleJoinError = (msg: string) => {
      alert(msg);
      router.push('/');
    };

    socket.on('connect', syncId);
    socket.on('room_update', handleRoomUpdate);
    socket.on('game_error', handleError);
    socket.on('join_error', handleJoinError);

    socket.emit('join_room', { roomId, name: nickname });

    return () => {
      socket.off('connect', syncId);
      socket.off('room_update', handleRoomUpdate);
      socket.off('game_error', handleError);
      socket.off('join_error', handleJoinError);
    };
  }, [roomId, router]);

  // Countdown timer
  useEffect(() => {
    if (!room || room.phase !== 'PLAYING' || !room.roundEndsAt) {
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(0, Math.floor((room.roundEndsAt! - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0 && room.hostId === myId) {
        getSocket().emit('spyfall_time_up', { roomId });
      }
    };

    updateTimer();
    const id = setInterval(updateTimer, 500);
    return () => clearInterval(id);
  }, [room?.phase, room?.roundEndsAt, room?.hostId, myId, roomId]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(SPYFALL_LOCATIONS.map((l) => l.category)));
    return ['ทั้งหมด', ...cats];
  }, []);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SPYFALL_LOCATIONS.filter((loc) => {
      if (selectedCategory !== 'ทั้งหมด' && loc.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  if (!room) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-300 gap-3 p-6">
        <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin" />
        <p className="text-sm">กำลังเชื่อมต่อห้อง Spyfall {roomId}...</p>
      </main>
    );
  }

  const players = Object.values(room.players);
  const me = room.players[myId];
  const isHost = room.hostId === myId;
  const isSpy = me?.isSpy === true;
  const minutes = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const seconds = (timeLeft % 60).toString().padStart(2, '0');
  const votedCount = players.filter((p) => p.votedFor !== null).length;

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(roomId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const toggleCross = (locId: string) => {
    setCrossedOut((prev) => ({ ...prev, [locId]: !prev[locId] }));
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 max-w-5xl mx-auto flex flex-col gap-5">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-2xl">
            🕵️
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              SPYFALL <span className="text-xs font-medium text-cyan-400">จับสายลับ</span>
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-slate-400">ห้อง:</span>
              <span className="font-mono font-bold text-sm text-cyan-300 tracking-wider">{roomId}</span>
              <button
                onClick={copyRoomCode}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition"
              >
                {copied ? 'คัดลอกแล้ว ✓' : 'คัดลอก'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {room.phase === 'PLAYING' && (
            <div
              className={`px-3.5 py-2 rounded-xl font-mono font-black text-lg border ${
                timeLeft <= 60
                  ? 'bg-rose-950/50 border-rose-500/40 text-rose-400 animate-pulse'
                  : 'bg-slate-950 border-slate-700 text-cyan-300'
              }`}
            >
              ⏱ {minutes}:{seconds}
            </div>
          )}
          <button
            onClick={() => router.push('/')}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 transition"
          >
            หน้าแรก
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-bold px-4 py-3 rounded-xl text-center">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* === LOBBY === */}
      {room.phase === 'LOBBY' && (
        <div className="flex flex-col gap-5">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                👥 ผู้เล่นในห้อง ({players.length} / 12 คน)
              </h2>
              <span className="text-[11px] text-cyan-400 font-medium">
                {SPYFALL_LOCATIONS.length} สถานที่ • {SPYFALL_LOCATIONS.length * 8} บทบาท
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-white truncate">{p.name}</div>
                    <div className="text-[10px] text-slate-400">
                      {p.id === room.hostId ? '👑 หัวหน้าห้อง' : p.isBot ? 'บอททดสอบ' : 'ผู้เล่น'}
                    </div>
                  </div>
                  {isHost && p.id !== room.hostId && (
                    <button
                      onClick={() => getSocket().emit('kick_player', { roomId, playerId: p.id })}
                      className="text-[10px] px-2 py-1 rounded bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300 shrink-0"
                    >
                      เตะ
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {isHost ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-2">
                  ⏱ เลือกเวลาต่อรอบ
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {DURATION_OPTIONS.map((opt) => (
                    <button
                      key={opt.seconds}
                      onClick={() =>
                        getSocket().emit('spyfall_set_duration', {
                          roomId,
                          seconds: opt.seconds,
                        })
                      }
                      className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                        room.durationSeconds === opt.seconds
                          ? 'bg-cyan-600/30 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 justify-end pt-2 border-t border-slate-800">
                <button
                  onClick={() => getSocket().emit('add_bot', { roomId })}
                  className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white transition"
                >
                  🤖 เพิ่มบอท
                </button>
                <button
                  onClick={() => getSocket().emit('start_game', { roomId })}
                  disabled={players.length < 3}
                  className="px-7 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-sm font-black text-white shadow-lg shadow-cyan-600/20 transition"
                >
                  เริ่มเกม Spyfall 🕵️
                </button>
              </div>
              {players.length < 3 && (
                <p className="text-[11px] text-amber-400 text-right">
                  ต้องมีผู้เล่นอย่างน้อย 3 คน (หรือกดเพิ่มบอทเพื่อทดสอบ)
                </p>
              )}
            </div>
          ) : (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-400">
              ⏳ กำลังรอหัวหน้าห้องเริ่มเกม...
            </div>
          )}
        </div>
      )}

      {/* === PLAYING === */}
      {room.phase === 'PLAYING' && (
        <div className="flex flex-col gap-5">
          {/* Secret Role Card (Tap to Reveal / Hide) */}
          <button
            onClick={() => setCardHidden(!cardHidden)}
            className={`w-full rounded-3xl p-6 border-2 transition-all text-center ${
              cardHidden
                ? 'bg-slate-900/90 border-slate-700 hover:border-cyan-500/50'
                : isSpy
                ? 'bg-gradient-to-br from-rose-950/90 to-slate-950 border-rose-500/70 shadow-lg shadow-rose-900/30'
                : 'bg-gradient-to-br from-cyan-950/80 to-slate-950 border-cyan-500/60 shadow-lg shadow-cyan-900/30'
            }`}
          >
            {cardHidden ? (
              <div className="flex flex-col items-center gap-2 py-4">
                <span className="text-4xl">🔒</span>
                <p className="text-lg font-black text-white">แตะเพื่อดูบทบาทและสถานที่ของคุณ</p>
                <p className="text-xs text-slate-400">ซ่อนไว้เพื่อกันเพื่อนข้างๆ แอบมองหน้าจอ</p>
              </div>
            ) : isSpy ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <span className="text-5xl">🕵️</span>
                <div className="text-xs font-mono uppercase tracking-widest text-rose-400">คุณคือ</div>
                <h2 className="text-3xl font-black text-rose-300">สายลับ (SPY)</h2>
                <p className="text-xs text-rose-200/80 max-w-md mt-1">
                  เนียนตอบคำถามให้รอด แล้วแอบฟังว่าเพื่อนคุยเรื่องสถานที่อะไรอยู่! ถ้ามั่นใจกดทายสถานที่ด้านล่างได้เลย
                </p>
                <span className="mt-2 text-[10px] text-slate-400">(แตะอีกครั้งเพื่อซ่อน)</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-2">
                <span className="text-5xl">{room.locationEmoji}</span>
                <div className="text-xs font-mono uppercase tracking-widest text-cyan-400">สถานที่</div>
                <h2 className="text-3xl font-black text-white">{room.locationName}</h2>
                <div className="mt-2 px-4 py-1.5 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-sm font-bold text-cyan-200">
                  บทบาทของคุณ: {me?.role || '-'}
                </div>
                <span className="mt-2 text-[10px] text-slate-400">(แตะอีกครั้งเพื่อซ่อน)</span>
              </div>
            )}
          </button>

          {/* Info + Action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
            <div className="text-xs text-slate-300">
              🎤 ผู้เริ่มถามคนแรก:{' '}
              <span className="font-bold text-cyan-300">
                {room.firstAskerId ? room.players[room.firstAskerId]?.name : '-'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {isSpy && (
                <button
                  onClick={() => setShowGuessModal(true)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black transition shadow-md shadow-rose-600/20"
                >
                  🎯 ทายสถานที่ (สายลับ)
                </button>
              )}
              <button
                onClick={() => getSocket().emit('spyfall_start_voting', { roomId })}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black transition"
              >
                🚨 ขอโหวตจับสายลับ
              </button>
            </div>
          </div>

          {/* 50-Location Checklist */}
          <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  🗺️ รายชื่อสถานที่ทั้งหมด ({SPYFALL_LOCATIONS.length} แห่ง)
                </h3>
                <p className="text-[11px] text-slate-400">
                  แตะที่สถานที่เพื่อขีดฆ่า/จดช่วยตัดตัวเลือก (ไม่ส่งผลกับคนอื่น)
                </p>
              </div>
              <input
                type="text"
                placeholder="🔍 ค้นหาสถานที่..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none sm:w-56"
              />
            </div>

            {/* Category filter */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition ${
                    selectedCategory === cat
                      ? 'bg-cyan-600/30 border-cyan-400 text-cyan-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {filteredLocations.map((loc) => {
                const isCrossed = !!crossedOut[loc.id];
                return (
                  <button
                    key={loc.id}
                    onClick={() => toggleCross(loc.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs transition flex items-center gap-2 ${
                      isCrossed
                        ? 'bg-slate-950/40 border-slate-900 text-slate-600 line-through opacity-60'
                        : 'bg-slate-950/90 border-slate-800 hover:border-cyan-500/40 text-slate-200'
                    }`}
                  >
                    <span className="text-base shrink-0">{loc.emoji}</span>
                    <span className="truncate font-medium">{loc.name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* === VOTING === */}
      {room.phase === 'VOTING' && (
        <section className="bg-slate-900/70 border border-amber-500/40 rounded-2xl p-6 flex flex-col gap-5">
          <div className="text-center">
            <h2 className="text-2xl font-black text-amber-300">🚨 โหวตจับสายลับ!</h2>
            <p className="text-xs text-slate-300 mt-1">
              {room.voteCallerId ? `${room.players[room.voteCallerId]?.name} เปิดโหวต — ` : ''}
              โหวตแล้ว {votedCount} / {players.length} คน
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {players
              .filter((p) => p.id !== myId)
              .map((p) => {
                const picked = me?.votedFor === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => getSocket().emit('spyfall_vote', { roomId, targetId: p.id })}
                    className={`p-4 rounded-xl border font-bold text-sm transition flex items-center justify-between ${
                      picked
                        ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-800 hover:border-amber-500/50 text-white'
                    }`}
                  >
                    <span>{p.name}</span>
                    {picked && <span className="text-xs">✓ เลือกแล้ว</span>}
                  </button>
                );
              })}
          </div>

          {isHost && (
            <div className="flex justify-center">
              <button
                onClick={() => getSocket().emit('spyfall_cancel_voting', { roomId })}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300"
              >
                ยกเลิกการโหวต กลับไปซักถามต่อ
              </button>
            </div>
          )}
        </section>
      )}

      {/* === SPY GUESS === */}
      {room.phase === 'SPY_GUESS' && (
        <section className="bg-slate-900/80 border border-rose-500/50 rounded-2xl p-6 flex flex-col gap-4">
          <div className="text-center">
            <h2 className="text-2xl font-black text-rose-400">🎯 โอกาสสุดท้ายของสายลับ!</h2>
            <p className="text-xs text-slate-300 mt-1">
              {isSpy
                ? 'เลือกสถานที่ให้ถูกต้องเพื่อพลิกกลับมาชนะ!'
                : 'กำลังรอสายลับทายสถานที่...'}
            </p>
          </div>

          {isSpy && (
            <>
              <input
                type="text"
                placeholder="🔍 ค้นหาสถานที่..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 max-h-[50vh] overflow-y-auto pr-1">
                {filteredLocations.map((loc) => (
                  <button
                    key={loc.id}
                    onClick={() =>
                      getSocket().emit('spyfall_spy_guess', { roomId, locationId: loc.id })
                    }
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-rose-400 hover:bg-rose-950/40 text-left text-xs text-slate-100 flex items-center gap-2 transition"
                  >
                    <span className="text-base">{loc.emoji}</span>
                    <span className="truncate font-medium">{loc.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* === GAME OVER === */}
      {room.phase === 'GAME_OVER' && (
        <section className="bg-slate-900/80 border border-slate-700 rounded-3xl p-6 flex flex-col gap-5">
          <div className="text-center flex flex-col items-center gap-2">
            <span className="text-5xl">{room.winner?.team === 'spy' ? '🕵️' : '🎉'}</span>
            <h2
              className={`text-3xl font-black ${
                room.winner?.team === 'spy' ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {room.winner?.team === 'spy' ? 'ฝ่ายสายลับชนะ!' : 'ฝ่ายชาวบ้านชนะ!'}
            </h2>
            <p className="text-sm text-slate-300">{room.winner?.reason}</p>
            <div className="mt-2 px-5 py-2 rounded-2xl bg-slate-950 border border-slate-700 text-base font-bold text-white">
              เฉลยสถานที่: {room.locationEmoji} {room.locationName}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {players.map((p) => (
              <div
                key={p.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between ${
                  p.isSpy
                    ? 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                    : 'bg-slate-950 border-slate-800 text-slate-200'
                }`}
              >
                <span className="font-bold text-sm">{p.name}</span>
                <span className="text-xs font-bold">
                  {p.isSpy ? '🕵️ สายลับ' : p.role}
                </span>
              </div>
            ))}
          </div>

          {isHost && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => getSocket().emit('reset_game', { roomId })}
                className="px-8 py-3.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black text-sm shadow-lg shadow-cyan-600/20 transition"
              >
                เล่นรอบใหม่ (ห้องเดิม) ↻
              </button>
            </div>
          )}
        </section>
      )}

      {/* Spy Guess Modal during PLAYING phase */}
      {showGuessModal && room.phase === 'PLAYING' && isSpy && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-3xl p-5 max-w-3xl w-full max-h-[85vh] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-rose-400">🎯 เลือกสถานที่ที่คิดว่าเป็นคำตอบ</h3>
              <button
                onClick={() => setShowGuessModal(false)}
                className="px-3 py-1 rounded-lg bg-slate-800 text-xs text-slate-300 hover:text-white"
              >
                ปิด
              </button>
            </div>
            <input
              type="text"
              placeholder="🔍 ค้นหาสถานที่..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 overflow-y-auto pr-1">
              {filteredLocations.map((loc) => (
                <button
                  key={loc.id}
                  onClick={() => {
                    setShowGuessModal(false);
                    getSocket().emit('spyfall_spy_guess', { roomId, locationId: loc.id });
                  }}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-rose-400 hover:bg-rose-950/40 text-left text-xs text-white flex items-center gap-2 transition"
                >
                  <span className="text-base">{loc.emoji}</span>
                  <span className="truncate font-medium">{loc.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
