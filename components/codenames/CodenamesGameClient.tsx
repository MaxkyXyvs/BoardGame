'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '../../utils/socket';
import { CardColor, CodenamesGameState, Team } from '../../server/domain/codenames/types';

function cardStyle(color: CardColor | null, revealed: boolean, isSpymaster: boolean): string {
  if (revealed) {
    if (color === 'red') return 'bg-rose-600 border-rose-400 text-white shadow-inner';
    if (color === 'blue') return 'bg-blue-600 border-blue-400 text-white shadow-inner';
    if (color === 'assassin') return 'bg-black border-red-500 text-red-400 shadow-lg';
    return 'bg-slate-600 border-slate-400 text-slate-100';
  }

  if (isSpymaster && color) {
    if (color === 'red') return 'bg-rose-950/70 border-rose-500/80 text-rose-200 ring-1 ring-rose-500/40';
    if (color === 'blue') return 'bg-blue-950/70 border-blue-500/80 text-blue-200 ring-1 ring-blue-500/40';
    if (color === 'assassin') return 'bg-zinc-950 border-zinc-400 text-red-400 ring-2 ring-red-500/60';
    return 'bg-slate-900/70 border-slate-700 text-slate-400';
  }

  return 'bg-amber-50/95 border-amber-200 text-slate-900 hover:bg-white hover:scale-[1.02] cursor-pointer shadow-sm';
}

export default function CodenamesGameClient({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<CodenamesGameState | null>(null);
  const [myId, setMyId] = useState('');
  const [clueWord, setClueWord] = useState('');
  const [clueNumber, setClueNumber] = useState(2);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const socket = getSocket();
    const nickname = localStorage.getItem(`nickname_${roomId}`) || 'ผู้เล่น';

    const syncId = () => setMyId(socket.id || '');
    syncId();

    const handleRoomUpdate = (updated: CodenamesGameState) => {
      setMyId(socket.id || '');
      setRoom(updated);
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

  if (!room) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-300 gap-3 p-6">
        <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" />
        <p className="text-sm">กำลังเชื่อมต่อห้อง Codenames {roomId}...</p>
      </main>
    );
  }

  const players = Object.values(room.players);
  const redTeam = players.filter((p) => p.team === 'red');
  const blueTeam = players.filter((p) => p.team === 'blue');
  const me = room.players[myId];
  const isHost = room.hostId === myId;
  const isSpymaster = me?.isSpymaster === true;
  const isMyTurn = me?.team === room.currentTeam;
  const canGiveClue = room.phase === 'PLAYING' && isMyTurn && isSpymaster && !room.currentClue;
  const canGuess = room.phase === 'PLAYING' && isMyTurn && !isSpymaster && Boolean(room.currentClue);

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(roomId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmitClue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clueWord.trim()) return;
    getSocket().emit('codenames_give_clue', {
      roomId,
      word: clueWord.trim(),
      number: clueNumber,
    });
    setClueWord('');
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-6 max-w-6xl mx-auto flex flex-col gap-4">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-600/40 to-blue-600/40 border border-slate-600 flex items-center justify-center text-2xl">
            🔐
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              CODENAMES <span className="text-xs font-medium text-indigo-300">รหัสลับ</span>
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-slate-400">ห้อง:</span>
              <span className="font-mono font-bold text-sm text-indigo-300 tracking-wider">{roomId}</span>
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
          {room.phase !== 'LOBBY' && (
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-sm font-black">
              <span className="text-rose-400">🔴 {room.redRemaining}</span>
              <span className="text-slate-600">vs</span>
              <span className="text-blue-400">🔵 {room.blueRemaining}</span>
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
        <div className="bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-bold px-4 py-2.5 rounded-xl text-center">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* === LOBBY === */}
      {room.phase === 'LOBBY' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(['red', 'blue'] as Team[]).map((team) => {
              const members = team === 'red' ? redTeam : blueTeam;
              const isRed = team === 'red';
              return (
                <div
                  key={team}
                  className={`rounded-2xl p-5 border flex flex-col gap-3 ${
                    isRed
                      ? 'bg-rose-950/25 border-rose-500/40'
                      : 'bg-blue-950/25 border-blue-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className={`text-lg font-black ${isRed ? 'text-rose-400' : 'text-blue-400'}`}>
                      {isRed ? '🔴 ทีมแดง' : '🔵 ทีมน้ำเงิน'} ({members.length} คน)
                    </h2>
                    <button
                      onClick={() =>
                        getSocket().emit('codenames_join_team', { roomId, team })
                      }
                      disabled={me?.team === team}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition disabled:opacity-40 ${
                        isRed
                          ? 'bg-rose-600/30 hover:bg-rose-600/50 border-rose-500/50 text-rose-200'
                          : 'bg-blue-600/30 hover:bg-blue-600/50 border-blue-500/50 text-blue-200'
                      }`}
                    >
                      {me?.team === team ? 'อยู่ทีมนี้แล้ว' : 'ย้ายมาทีมนี้'}
                    </button>
                  </div>

                  <div className="flex flex-col gap-2 min-h-[100px]">
                    {members.map((p) => (
                      <div
                        key={p.id}
                        className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-sm text-white truncate">{p.name}</span>
                          {p.isSpymaster && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold shrink-0">
                              👑 หัวหน้าทีม
                            </span>
                          )}
                        </div>
                        {isHost && p.id !== room.hostId && (
                          <button
                            onClick={() =>
                              getSocket().emit('kick_player', { roomId, playerId: p.id })
                            }
                            className="text-[10px] px-2 py-1 rounded bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 shrink-0"
                          >
                            เตะ
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => getSocket().emit('codenames_toggle_spymaster', { roomId })}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition ${
                me?.isSpymaster
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
            >
              {me?.isSpymaster ? '👑 คุณเป็นหัวหน้าทีม (กดเพื่อเปลี่ยน)' : '🙋 สมัครเป็นหัวหน้าทีม (Spymaster)'}
            </button>

            {isHost ? (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => getSocket().emit('add_bot', { roomId })}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white"
                >
                  🤖 เพิ่มบอท
                </button>
                <button
                  onClick={() => getSocket().emit('codenames_randomize_teams', { roomId })}
                  className="px-4 py-2.5 rounded-xl bg-indigo-900/50 hover:bg-indigo-800/60 border border-indigo-500/40 text-xs font-bold text-indigo-200"
                >
                  🎲 สุ่มทีม + หัวหน้า
                </button>
                <button
                  onClick={() => getSocket().emit('start_game', { roomId })}
                  disabled={
                    redTeam.filter((p) => !p.isBot).length < 2 ||
                    blueTeam.filter((p) => !p.isBot).length < 2
                  }
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-black text-white shadow-lg shadow-emerald-600/20"
                >
                  เริ่มเกม 🔐
                </button>
              </div>
            ) : (
              <span className="text-xs text-slate-400">⏳ รอหัวหน้าห้องเริ่มเกม...</span>
            )}
          </div>
          {(redTeam.filter((p) => !p.isBot).length < 2 ||
            blueTeam.filter((p) => !p.isBot).length < 2) && (
            <p className="text-xs text-amber-400 text-center">
              แต่ละทีมต้องมีผู้เล่นจริงอย่างน้อย 2 คน (หัวหน้าทีม 1 + ลูกทีม 1 รวมอย่างน้อย 4 คน)
              เนื่องจากบอทยังไม่สามารถใบ้คำหรือทายคำแทนได้
              {redTeam.filter((p) => !p.isBot).length +
                blueTeam.filter((p) => !p.isBot).length >=
                4 && ' — กด "สุ่มทีม + หัวหน้า" หรือย้ายทีม'}
            </p>
          )}
        </div>
      )}

      {/* === PLAYING & GAME OVER === */}
      {room.phase !== 'LOBBY' && (
        <div className="flex flex-col gap-4">
          {/* Status / Clue Bar */}
          {room.phase === 'PLAYING' ? (
            <div
              className={`rounded-2xl p-4 border flex flex-col sm:flex-row items-center justify-between gap-3 ${
                room.currentTeam === 'red'
                  ? 'bg-rose-950/35 border-rose-500/50'
                  : 'bg-blue-950/35 border-blue-500/50'
              }`}
            >
              <div className="text-center sm:text-left">
                <div className="text-xs font-bold text-slate-300">
                  ตาของ:{' '}
                  <span className={room.currentTeam === 'red' ? 'text-rose-400' : 'text-blue-400'}>
                    {room.currentTeam === 'red' ? '🔴 ทีมแดง' : '🔵 ทีมน้ำเงิน'}
                  </span>
                  {' • '}
                  <span className="text-slate-400">
                    คุณเป็น {isSpymaster ? '👑 หัวหน้าทีม (เห็นสีทั้งหมด)' : '🕵️ ลูกทีม (ทายคำ)'}
                  </span>
                </div>
                {room.currentClue ? (
                  <div className="mt-1 text-lg sm:text-xl font-black text-white">
                    คำใบ้: <span className="text-amber-300">&ldquo;{room.currentClue.word} {room.currentClue.number}&rdquo;</span>
                    <span className="ml-2 text-xs font-medium text-slate-300">
                      (เหลือสิทธิ์ทาย:{' '}
                      {room.currentClue.remainingGuesses < 0 ? 'ไม่จำกัด' : room.currentClue.remainingGuesses})
                    </span>
                  </div>
                ) : (
                  <div className="mt-1 text-sm text-slate-300">
                    ⏳ กำลังรอหัวหน้าทีม{room.currentTeam === 'red' ? 'แดง' : 'น้ำเงิน'}ให้คำใบ้...
                  </div>
                )}
              </div>

              {isMyTurn && room.currentClue && (
                <button
                  onClick={() => getSocket().emit('codenames_end_turn', { roomId })}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white shrink-0"
                >
                  จบตา ➔
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-2xl p-5 bg-slate-900/90 border border-emerald-500/50 text-center flex flex-col items-center gap-2">
              <h2
                className={`text-2xl sm:text-3xl font-black ${
                  room.winner?.team === 'red' ? 'text-rose-400' : 'text-blue-400'
                }`}
              >
                🎉 ทีม{room.winner?.team === 'red' ? 'แดง' : 'น้ำเงิน'}ชนะ!
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">{room.winner?.reason}</p>
              {isHost && (
                <button
                  onClick={() => getSocket().emit('reset_game', { roomId })}
                  className="mt-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black"
                >
                  เล่นรอบใหม่ (ห้องเดิม) ↻
                </button>
              )}
            </div>
          )}

          {/* Spymaster Clue Input */}
          {canGiveClue && (
            <form
              onSubmit={handleSubmitClue}
              className="bg-slate-900/80 border border-amber-500/40 rounded-2xl p-4 flex flex-wrap items-center gap-3"
            >
              <input
                type="text"
                placeholder="พิมพ์คำใบ้ 1 คำ..."
                value={clueWord}
                onChange={(e) => setClueWord(e.target.value)}
                className="flex-1 min-w-[160px] bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
              />
              <select
                value={clueNumber}
                onChange={(e) => setClueNumber(Number(e.target.value))}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white font-bold"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                  <option key={n} value={n}>
                    {n} คำ
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
              >
                ส่งคำใบ้ 📢
              </button>
            </form>
          )}

          {/* 5x5 Word Board */}
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
            {room.board.map((card) => {
              const showColor = card.revealed || isSpymaster || room.phase === 'GAME_OVER';
              return (
                <button
                  key={card.index}
                  disabled={!canGuess || card.revealed}
                  onClick={() =>
                    getSocket().emit('codenames_guess', { roomId, cardIndex: card.index })
                  }
                  className={`aspect-[4/3] sm:aspect-[16/10] rounded-xl border-2 px-1.5 py-2 flex flex-col items-center justify-center text-center transition-all select-none ${cardStyle(
                    showColor ? card.color : null,
                    card.revealed,
                    isSpymaster || room.phase === 'GAME_OVER'
                  )} ${!canGuess && !card.revealed ? 'cursor-default' : ''}`}
                >
                  <span className="text-[11px] sm:text-sm md:text-base font-black leading-tight break-words">
                    {card.word}
                  </span>
                  {showColor && card.color === 'assassin' && (
                    <span className="text-[10px] sm:text-xs mt-0.5">☠️</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Game Log */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              ประวัติการเล่น
            </h3>
            <div className="max-h-32 overflow-y-auto flex flex-col gap-1 text-xs text-slate-300">
              {room.logs.slice(-10).reverse().map((line, i) => (
                <div key={i} className="py-0.5 border-b border-slate-800/60 last:border-0">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
