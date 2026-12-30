'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '../../utils/socket';
import { ForbiddenGameState } from '../../server/domain/forbidden/types';
import { LAO_FORBIDDEN_WORDS } from '../../server/domain/forbidden/words';

const LIFE_OPTIONS = [
  { label: '1 ຊີວິດ', value: 1 },
  { label: '2 ຊີວິດ', value: 2 },
  { label: '3 ຊີວິດ', value: 3 },
  { label: '5 ຊີວິດ', value: 5 },
];

export default function ForbiddenGameClient({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [room, setRoom] = useState<ForbiddenGameState | null>(null);
  const [myId, setMyId] = useState('');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const socket = getSocket();
    const nickname = localStorage.getItem(`nickname_${roomId}`) || 'ຜູ້ຫຼິ້ນ';

    const syncId = () => setMyId(socket.id || '');
    syncId();

    const handleRoomUpdate = (updated: ForbiddenGameState) => {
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
      <main className="min-h-screen font-lao flex flex-col items-center justify-center bg-slate-950 text-slate-300 gap-3 p-6">
        <div className="w-8 h-8 border-2 border-fuchsia-500/30 border-t-fuchsia-400 rounded-full animate-spin" />
        <p className="text-sm">ກຳລັງເຊື່ອມຕໍ່ຫ້ອງ {roomId}...</p>
      </main>
    );
  }

  const players = Object.values(room.players);
  const me = room.players[myId];
  const isHost = room.hostId === myId;
  const others = players.filter((p) => p.id !== myId);

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(roomId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="min-h-screen font-lao bg-slate-950 text-slate-100 p-4 sm:p-6 max-w-5xl mx-auto flex flex-col gap-5">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-fuchsia-950/60 border border-fuchsia-500/40 flex items-center justify-center text-2xl">
            🙊
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              ຄຳຕ້ອງຫ້າມ <span className="text-xs font-medium text-fuchsia-300">ພາສາລາວ</span>
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-slate-400">ລະຫັດຫ້ອງ:</span>
              <span className="font-mono font-bold text-sm text-fuchsia-300 tracking-wider">{roomId}</span>
              <button
                onClick={copyRoomCode}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition"
              >
                {copied ? 'ຄັດລອກແລ້ວ ✓' : 'ຄັດລອກ'}
              </button>
            </div>
          </div>
        </div>

        <button
          onClick={() => router.push('/')}
          className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 transition"
        >
          ໜ້າຫຼັກ
        </button>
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
                👥 ຜູ້ຫຼິ້ນໃນຫ້ອງ ({players.length} / 16 ຄົນ)
              </h2>
              <span className="text-[11px] text-fuchsia-300 font-medium">
                {LAO_FORBIDDEN_WORDS.length} ຄຳລາວ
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
                      {p.id === room.hostId ? '👑 ຫົວໜ້າຫ້ອງ' : p.isBot ? 'ບອທທົດສອບ' : 'ຜູ້ຫຼິ້ນ'}
                    </div>
                  </div>
                  {isHost && p.id !== room.hostId && (
                    <button
                      onClick={() => getSocket().emit('kick_player', { roomId, playerId: p.id })}
                      className="text-[10px] px-2 py-1 rounded bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300 shrink-0"
                    >
                      ເຕະ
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
                  ❤️ ເລືອກຈຳນວນຊີວິດຕໍ່ຄົນ
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {LIFE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() =>
                        getSocket().emit('forbidden_set_lives', { roomId, lives: opt.value })
                      }
                      className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                        room.startingLives === opt.value
                          ? 'bg-fuchsia-600/30 border-fuchsia-400 text-fuchsia-200'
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
                  className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white"
                >
                  🤖 ເພີ່ມບອທ
                </button>
                <button
                  onClick={() => getSocket().emit('start_game', { roomId })}
                  disabled={players.length < 2}
                  className="px-7 py-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-40 text-sm font-black text-white shadow-lg shadow-fuchsia-600/20"
                >
                  ເລີ່ມເກມ 🙊
                </button>
              </div>
              {players.length < 2 && (
                <p className="text-[11px] text-amber-400 text-right">
                  ຕ້ອງມີຜູ້ຫຼິ້ນຢ່າງໜ້ອຍ 2 ຄົນເພື່ອເລີ່ມເກມ
                </p>
              )}
            </div>
          ) : (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-400">
              ⏳ ກຳລັງລໍຖ້າຫົວໜ້າຫ້ອງເລີ່ມເກມ...
            </div>
          )}
        </div>
      )}

      {/* === PLAYING === */}
      {room.phase === 'PLAYING' && (
        <div className="flex flex-col gap-5">
          {/* My own hidden card */}
          <div className="rounded-3xl p-6 border-2 border-fuchsia-500/40 bg-gradient-to-br from-fuchsia-950/50 to-slate-950 text-center flex flex-col items-center gap-2">
            <span className="text-xs font-bold text-fuchsia-300 uppercase tracking-wider">
              ຄຳຕ້ອງຫ້າມຂອງເຈົ້າ ({me?.name})
            </span>
            <div className="text-3xl sm:text-4xl font-black text-slate-300 tracking-widest my-1">
              {me?.isEliminated ? '☠️ ຕົກຮອບແລ້ວ' : '🙈 ??? (ເບິ່ງບໍ່ໄດ້)'}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-bold text-rose-400">
                {'❤️'.repeat(Math.max(0, me?.lives || 0))}
                {'🖤'.repeat(Math.max(0, room.startingLives - (me?.lives || 0)))}
              </span>
              <span className="text-xs text-slate-400">
                (ໂດນຈັບໄດ້ {me?.hits || 0} ຄັ້ງ)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              ລົມຫຼອກລໍ້ໝູ່ໃຫ້ເຜີເວົ້າຄຳຕ້ອງຫ້າມຂອງເຂົາເຈົ້າ — ຖ້າໃຜເວົ້າຖືກ ກົດປຸ່ມ &ldquo;💥 ເວົ້າຖືກແລ້ວ!&rdquo; ທັນທີ
            </p>
          </div>

          {/* Friends' Forbidden Words (visible to everyone EXCEPT the owner) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {others.map((p) => (
              <div
                key={p.id}
                className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 transition ${
                  p.isEliminated
                    ? 'bg-slate-950/50 border-slate-900 opacity-55'
                    : 'bg-slate-900/70 border-slate-700 hover:border-fuchsia-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-base text-white">{p.name}</div>
                    <div className="text-xs mt-0.5">
                      {'❤️'.repeat(Math.max(0, p.lives))}
                      {'🖤'.repeat(Math.max(0, room.startingLives - p.lives))}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      p.isEliminated
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-emerald-950/60 border border-emerald-500/30 text-emerald-300'
                    }`}
                  >
                    {p.isEliminated ? 'ຕົກຮອບ' : 'ຍັງລອດ'}
                  </span>
                </div>

                {/* Big clear Lao forbidden word */}
                <div className="rounded-xl bg-slate-950 border border-fuchsia-500/30 py-4 px-3 text-center">
                  <div className="text-[10px] text-slate-400 mb-1">ຄຳຕ້ອງຫ້າມ</div>
                  <div className="text-2xl sm:text-3xl font-black text-fuchsia-300 leading-snug">
                    {p.word || '—'}
                  </div>
                </div>

                {!p.isEliminated && (
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        getSocket().emit('forbidden_hit', { roomId, targetId: p.id })
                      }
                      className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black transition shadow-md shadow-rose-600/20"
                    >
                      💥 ເວົ້າຖືກແລ້ວ!
                    </button>
                    {isHost && (
                      <button
                        onClick={() =>
                          getSocket().emit('forbidden_reroll', { roomId, targetId: p.id })
                        }
                        title="ປ່ຽນຄຳໃໝ່"
                        className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition"
                      >
                        🔄
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </section>

          {/* Hit History */}
          {room.history.length > 0 && (
            <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
              <h3 className="text-xs font-bold text-slate-400 mb-2">📜 ປະຫວັດຄົນເຜີເວົ້າຄຳຕ້ອງຫ້າມ</h3>
              <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                {room.history.map((item, idx) => (
                  <div
                    key={`${item.timestamp}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-950/70 border border-slate-800/80 rounded-lg px-3 py-2"
                  >
                    <span>
                      💥 <strong className="text-white">{item.playerName}</strong> ເຜີເວົ້າ{' '}
                      <strong className="text-fuchsia-300">&ldquo;{item.word}&rdquo;</strong>
                    </span>
                    <span className="text-slate-500 text-[11px]">ຈັບໂດຍ {item.calledBy}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* === GAME OVER === */}
      {room.phase === 'GAME_OVER' && (
        <section className="bg-slate-900/80 border border-fuchsia-500/40 rounded-3xl p-6 flex flex-col gap-5">
          <div className="text-center flex flex-col items-center gap-2">
            <span className="text-5xl">🏆</span>
            <h2 className="text-3xl font-black text-fuchsia-300">
              ຜູ້ຊະນະ: {room.winnerName || '-'}
            </h2>
            <p className="text-xs text-slate-300">ສະເຫຼີຍຄຳຕ້ອງຫ້າມຂອງທຸກຄົນ!</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {players.map((p) => (
              <div
                key={p.id}
                className={`p-4 rounded-xl border flex flex-col gap-1 ${
                  p.id === room.winnerId
                    ? 'bg-fuchsia-950/40 border-fuchsia-400'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm text-white">{p.name}</span>
                  <span className="text-[11px] text-slate-400">ໂດນ {p.hits} ຄັ້ງ</span>
                </div>
                <div className="text-lg font-black text-fuchsia-300">
                  {p.word || '—'}
                </div>
              </div>
            ))}
          </div>

          {isHost && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => getSocket().emit('reset_game', { roomId })}
                className="px-8 py-3.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-black text-sm shadow-lg shadow-fuchsia-600/20"
              >
                ຫຼິ້ນຮອບໃໝ່ (ຫ້ອງເດີມ) ↻
              </button>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
