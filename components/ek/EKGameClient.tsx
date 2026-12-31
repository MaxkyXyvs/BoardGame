'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { getSocket } from '../../utils/socket';
import { EKGameState, EKPlayer } from '../../server/domain/exploding-kittens/types';
import PlayerHand from './PlayerHand';
import GameLog from './GameLog';
import EKGallery from './EKGallery';
import { sounds } from '../../utils/sounds';

const IMG_MAP: Record<string, string> = {
  EXPLODING_KITTEN: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/exploding-kitten.webp`,
  DEFUSE: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/defuse.webp`,
  SEE_THE_FUTURE: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/see-the-future.webp`,
  SHUFFLE: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/shuffle.webp`,
  SKIP: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/skip.webp`,
  NOPE: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/nope.webp`,
  ATTACK: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/attack.webp`,
  FAVOR: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/favor.webp`,
  CAT_1: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-watermelon.webp`,
  CAT_2: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-taco.webp`,
  CAT_3: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-beard.webp`,
  CAT_4: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-potato.webp`,
  CAT_5: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-rainbow.webp`,
};

export default function EKGameClient({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [gameState, setGameState] = useState<any>(null);
  const [playerId, setPlayerId] = useState<string>('');
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [defuseIndex, setDefuseIndex] = useState<number>(0);
  const [showGallery, setShowGallery] = useState(false);
  const [dismissedFutureRevealId, setDismissedFutureRevealId] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const prevStateRef = React.useRef<any>(null);

  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  useEffect(() => {
    if (!gameState) return;
    if (prevStateRef.current) {
      const prev = prevStateRef.current;
      if (prev.deckCount > gameState.deckCount) sounds.play('cardDraw');
      if (gameState.discardPile.length > prev.discardPile.length) {
        sounds.play('cardPlay');
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([20, 30, 20]);
      }
      Object.keys(gameState.players).forEach((pId) => {
        const prevPlayer = prev.players[pId];
        const currentPlayer = gameState.players[pId];
        if (prevPlayer && currentPlayer && prevPlayer.isAlive && !currentPlayer.isAlive) sounds.play('explosion');
      });
      const prevPendingCard = prev.pendingAction?.cardPlayed?.type;
      const currentPendingCard = gameState.pendingAction?.cardPlayed?.type;
      if (currentPendingCard === 'SEE_THE_FUTURE' && prevPendingCard !== 'SEE_THE_FUTURE') sounds.play('seeFuture');
      if (gameState.nopeCount > (prev.nopeCount || 0)) sounds.play('nope');
      const prevIsMyTurn = prev.phase === 'PLAYING' && prev.playerOrder[prev.currentPlayerIndex] === playerId && prev.players[playerId]?.isAlive;
      const currentIsMyTurn = gameState.phase === 'PLAYING' && gameState.playerOrder[gameState.currentPlayerIndex] === playerId && gameState.players[playerId]?.isAlive;
      if (currentIsMyTurn && !prevIsMyTurn) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([80, 50, 80]);
      }
    }
    prevStateRef.current = gameState;
  }, [gameState, playerId]);

  useEffect(() => {
    const socket = getSocket();
    setPlayerId(socket.id || '');
    setIsConnected(socket.connected);
    const savedName = localStorage.getItem(`nickname_${roomId}`);
    socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นนิรนาม' });

    const handleConnect = () => {
      setIsConnected(true);
      setPlayerId(socket.id || '');
      socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นนิรนาม' });
    };
    const handleDisconnect = () => setIsConnected(false);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('room_update', (state: any) => setGameState(state));
    socket.on('join_error', (msg: string) => { alert(msg); router.push('/'); });
    socket.on('game_error', (msg: string) => alert(msg));

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('room_update');
      sounds.stop('ekBGM');
    };
  }, [roomId, router]);

  useEffect(() => {
    if (gameState?.phase === 'WAITING_FOR_DEFUSE' && gameState?.defusingPlayerId === playerId) {
      setDefuseIndex(0);
    }
  }, [gameState?.phase, gameState?.defusingPlayerId, playerId]);

  if (!gameState) {
    return (
      <div className="flex items-center justify-center h-full text-white" style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 40%, #1a0505 0%, #0a0202 55%, #040000 100%)' }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-rose-500/40 border-t-rose-500 animate-spin" />
          <span className="text-rose-300/60 text-sm">กำลังโหลดห้องเล่น...</span>
        </div>
      </div>
    );
  }

  const isHost = gameState.hostId === playerId;
  const me = gameState.players[playerId];

  const selectedRequiresTarget = (() => {
    if (!me || selectedCards.length === 0) return false;
    if (selectedCards.length === 1) {
      const card = me.hand.find((c: any) => c.id === selectedCards[0]);
      return card?.type === 'FAVOR';
    }
    if (selectedCards.length === 2) {
      const card1 = me.hand.find((c: any) => c.id === selectedCards[0]);
      const card2 = me.hand.find((c: any) => c.id === selectedCards[1]);
      return card1 && card2 && card1.type === card2.type;
    }
    return false;
  })();
  const canPlaySelected = selectedCards.length > 0 && (!selectedRequiresTarget || targetId !== null);

  const handlePlayCards = () => {
    if (selectedCards.length === 0) return;
    getSocket().emit('ek_play_card', { roomId, cardIds: selectedCards, targetId });
    setSelectedCards([]);
    setTargetId(null);
  };

  const handleDrawCard = () => getSocket().emit('ek_draw_card', { roomId });
  const handleNope = (cardId: string) => getSocket().emit('ek_nope', { roomId, cardId });
  const handleDefuse = (insertIndex: number) => getSocket().emit('ek_defuse_kitten', { roomId, insertIndex });
  const handleGiveFavor = (cardId: string) => getSocket().emit('ek_give_favor', { roomId, cardId });

  const isMyTurn = gameState.playerOrder[gameState.currentPlayerIndex] === playerId && gameState.phase === 'PLAYING';
  const amIDead = !me?.isAlive;
  const curTurnId = gameState.playerOrder[gameState.currentPlayerIndex];
  const curTurnPlayer = gameState.players[curTurnId];
  const isBotCurrentTurn = curTurnId?.startsWith('bot_') && gameState.phase === 'PLAYING';
  const isBotDefusing = gameState.phase === 'WAITING_FOR_DEFUSE' && gameState.defusingPlayerId?.startsWith('bot_');
  const isBotFavoring = gameState.phase === 'WAITING_FOR_FAVOR' && gameState.favorTargetId?.startsWith('bot_');
  const isBotThinking = isBotCurrentTurn || isBotDefusing || isBotFavoring;

  // ─── LOBBY ────────────────────────────────────────────────────────────────
  if (gameState.phase === 'LOBBY') {
    return (
      <div
        className="min-h-dvh text-slate-200 font-sans flex flex-col items-center justify-start overflow-y-auto"
        style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% 30%, #200808 0%, #0a0202 60%, #040000 100%)',
          paddingLeft: 'env(safe-area-inset-left)',
          paddingRight: 'env(safe-area-inset-right)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <div className="w-full max-w-md px-4 pt-8 pb-8 flex flex-col gap-4">

          {/* Header */}
          <div className="text-center relative">
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-32 h-32 rounded-full opacity-10 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(239,68,68,0.9) 0%, transparent 70%)' }} />
            <h1 className="text-3xl font-black text-amber-400 tracking-widest font-serif drop-shadow-[0_0_20px_rgba(245,158,11,0.5)]">
              💣 EXPLODING<br />KITTENS
            </h1>
            <p className="text-xs text-rose-300/50 mt-1">หลีกเลี่ยงและเอาตัวรอดจากเจ้าเหมียวระเบิด</p>
          </div>

          {/* Room Code */}
          <div className="bg-black/50 border border-rose-900/40 rounded-2xl p-4 flex flex-col items-center gap-2">
            <span className="text-[10px] text-rose-300/40 uppercase tracking-widest">รหัสห้อง</span>
            <div className="flex items-center gap-3">
              <span className="text-3xl font-mono font-black text-white tracking-[0.3em]">{roomId}</span>
              <button
                onClick={copyRoomId}
                className="bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/30 text-amber-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95"
              >
                {isCopied ? '✓ คัดลอก' : '📋 คัดลอก'}
              </button>
            </div>
          </div>

          {/* Players */}
          <div className="bg-[#160303]/90 border border-rose-900/30 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-rose-200/80 text-sm">ผู้เล่นในห้อง</h2>
              <span className="text-xs font-mono bg-rose-950/40 border border-rose-900/30 text-rose-300/60 px-2.5 py-0.5 rounded-full">
                {Object.keys(gameState.players).length} / 5
              </span>
            </div>

            <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
              {Object.values(gameState.players).map((p: any) => (
                <div key={p.id} className={`flex justify-between items-center rounded-xl px-3 py-2.5 border transition-all ${p.id === playerId ? 'bg-amber-500/10 border-amber-500/25' : 'bg-black/30 border-rose-900/20'}`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-lg shrink-0">{p.id.startsWith('bot_') ? '🤖' : '🐱'}</span>
                    <div className="min-w-0">
                      <span className={`font-bold text-sm truncate block ${p.id === playerId ? 'text-amber-400' : 'text-slate-200'}`}>{p.name}</span>
                      <div className="flex items-center gap-1 mt-0.5">
                        {p.id === gameState.hostId && <span className="text-[9px] bg-amber-500/20 border border-amber-500/30 text-amber-400 px-1.5 py-0.5 rounded font-bold">👑 HOST</span>}
                        {p.id === playerId && <span className="text-[9px] text-amber-300/60 font-medium">คุณ</span>}
                      </div>
                    </div>
                  </div>
                  {isHost && p.id !== playerId && (
                    <button
                      onClick={() => getSocket().emit('kick_player', { roomId, playerId: p.id })}
                      className="text-[10px] text-rose-400/70 hover:text-rose-300 bg-rose-950/30 border border-rose-800/30 px-2 py-1 rounded-lg transition shrink-0 ml-2"
                    >
                      เตะ
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Rules mini */}
          <div className="bg-rose-950/20 border border-rose-900/20 rounded-xl p-3.5">
            <h3 className="text-[10px] font-extrabold text-amber-400/70 uppercase tracking-widest mb-2 text-center">กฎสำคัญ</h3>
            <ul className="space-y-1.5 text-xs text-rose-200/70">
              <li>🛠️ <span className="font-bold text-white">Defuse</span> — ปลดชนวนแมวระเบิด แล้วซ่อนกลับกองตำแหน่งที่เลือก</li>
              <li>🛑 <span className="font-bold text-white">Nope!</span> — ขัดขวางการ์ดใดก็ได้ ยกเว้นระเบิด</li>
              <li>⚔️ <span className="font-bold text-white">Attack</span> — บังคับคนถัดไปเล่น 2 เทิร์น คุณข้ามเทิร์น</li>
            </ul>
          </div>

          {/* Gallery button */}
          <button
            onClick={() => { sounds.play('click'); setShowGallery(true); }}
            className="w-full py-2.5 rounded-xl bg-rose-950/30 border border-rose-800/30 hover:border-rose-700/50 text-amber-400/80 font-bold text-sm transition-all flex items-center justify-center gap-2"
          >
            🐱 คู่มือการ์ดทั้งหมด
          </button>

          {/* Actions */}
          {isHost ? (
            <div className="flex flex-col gap-2">
              <button
                onClick={() => getSocket().emit('add_bot', { roomId })}
                disabled={Object.keys(gameState.players).length >= 5}
                className="w-full py-3 rounded-xl bg-[#1e0808] hover:bg-[#2a0a0a] disabled:opacity-40 disabled:pointer-events-none text-rose-200 font-bold text-sm border border-rose-900/40 hover:border-rose-700/40 transition-all flex items-center justify-center gap-2"
              >
                🤖 เพิ่มบอท
              </button>
              <button
                onClick={() => getSocket().emit('start_game', { roomId })}
                disabled={Object.keys(gameState.players).length < 2}
                className="w-full py-4 rounded-xl font-black text-base transition-all disabled:opacity-40 disabled:pointer-events-none"
                style={{
                  background: Object.keys(gameState.players).length >= 2
                    ? 'linear-gradient(135deg, #d97706, #f59e0b)'
                    : undefined,
                  color: Object.keys(gameState.players).length >= 2 ? '#000' : undefined,
                  boxShadow: Object.keys(gameState.players).length >= 2 ? '0 0 30px rgba(245,158,11,0.4)' : undefined,
                }}
              >
                🚀 เริ่มเกม ({Object.keys(gameState.players).length} คน)
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="w-full bg-black/30 border border-rose-900/20 text-rose-300/40 text-center text-xs py-4 rounded-xl flex items-center justify-center gap-2">
                <div className="w-3 h-3 rounded-full border border-rose-500/40 border-t-rose-500 animate-spin" />
                รอหัวหน้าห้องเริ่มเกม...
              </div>
              <button
                onClick={() => router.push('/')}
                className="w-full py-2.5 rounded-xl bg-black/30 border border-rose-900/20 text-rose-300/50 font-bold text-sm transition hover:text-rose-200/70"
              >
                🚪 ออกจากห้อง
              </button>
            </div>
          )}
        </div>
        {showGallery && <EKGallery onClose={() => setShowGallery(false)} />}
      </div>
    );
  }

  // ─── GAME OVER ────────────────────────────────────────────────────────────
  if (gameState.phase === 'GAME_OVER') {
    const sortedPlayers = Object.values(gameState.players)
      .map((p: any) => ({ ...p, isWinner: p.id === gameState.winnerId }))
      .sort((a: any, b: any) => {
        if (a.isWinner) return -1;
        if (b.isWinner) return 1;
        if (a.isAlive && !b.isAlive) return -1;
        if (!a.isAlive && b.isAlive) return 1;
        return 0;
      });

    return (
      <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm overflow-y-auto flex items-start justify-center p-4 py-8">
        <div className="w-full max-w-sm flex flex-col gap-4">

          {/* Trophy */}
          <div className="text-center">
            <div className="text-6xl mb-2 animate-bounce inline-block">🏆</div>
            <h1 className="text-2xl font-black text-amber-400 tracking-wider font-serif">จบการแข่งขัน!</h1>
            <p className="text-xs text-rose-300/50 mt-1 uppercase tracking-widest font-mono">Survival Standings</p>
          </div>

          {/* Rankings */}
          <div className="bg-[#160303]/95 border border-amber-500/20 rounded-2xl p-4 flex flex-col gap-2">
            {sortedPlayers.map((p: any, i: number) => (
              <div key={p.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${p.isWinner ? 'bg-amber-500/10 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.1)]' : p.isAlive ? 'bg-rose-950/20 border-rose-900/30' : 'bg-black/30 border-rose-950/20 opacity-50'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border shrink-0 ${p.isWinner ? 'bg-amber-500 border-amber-400 text-black' : p.isAlive ? 'bg-rose-950 border-rose-800 text-rose-300' : 'bg-black border-rose-950 text-rose-800'}`}>
                  {p.isWinner ? '👑' : p.isAlive ? '🐱' : '💀'}
                </div>
                <div className="flex-1 min-w-0">
                  <span className={`font-bold text-sm block truncate ${p.isWinner ? 'text-amber-300' : 'text-slate-200'}`}>{p.name}</span>
                  <span className="text-[9px] text-rose-300/40 uppercase tracking-wider font-mono">
                    {p.isWinner ? '🎉 Winner!' : p.isAlive ? 'Survived' : 'Exploded 💥'}
                  </span>
                </div>
                <span className={`text-xs font-mono px-2 py-0.5 rounded border shrink-0 ${p.isAlive ? 'text-rose-300 border-rose-900/50 bg-rose-950/30' : 'text-rose-900 border-rose-950/30 bg-black/30'}`}>
                  {p.isAlive ? `🃏 ${p.handCount ?? p.hand?.length ?? 0}` : '💥'}
                </span>
              </div>
            ))}
          </div>

          {/* Game Log */}
          <div className="bg-black/50 border border-rose-950/40 rounded-xl p-3">
            <h3 className="text-[10px] font-black text-rose-300/40 mb-2 uppercase tracking-widest">บันทึกการเล่น</h3>
            <div className="max-h-28 overflow-y-auto space-y-0.5 text-[11px] text-rose-200/60 custom-scrollbar">
              {gameState.logs.slice().reverse().map((log: string, idx: number) => (
                <div key={idx} className="border-b border-rose-950/30 pb-0.5 last:border-0">{log}</div>
              ))}
            </div>
          </div>

          {/* Action */}
          {isHost ? (
            <button
              onClick={() => { sounds.play('click'); getSocket().emit('reset_game', { roomId }); }}
              className="w-full py-4 rounded-xl font-black text-base text-black uppercase tracking-widest transition-all active:scale-95"
              style={{ background: 'linear-gradient(135deg, #d97706, #f59e0b)', boxShadow: '0 0 30px rgba(245,158,11,0.35)' }}
            >
              🔄 กลับสู่ล็อบบี้
            </button>
          ) : (
            <div className="w-full bg-black/30 border border-rose-900/20 text-rose-300/30 text-center text-xs py-4 rounded-xl flex items-center justify-center gap-2">
              <div className="w-3 h-3 rounded-full border border-rose-500/40 border-t-rose-500 animate-spin" />
              รอหัวหน้าห้องเริ่มใหม่...
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── PLAYING ──────────────────────────────────────────────────────────────
  const hasNope = me && !amIDead && me.hand.some((c: any) => c.type === 'NOPE');
  const canNope = gameState.phase === 'WAITING_FOR_NOPE' && hasNope;

  return (
    <div
      className="text-slate-200 font-sans flex flex-col relative selection:bg-rose-500/30"
      style={{
        width: '100dvw',
        height: '100dvh',
        overflow: 'hidden',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        background: 'radial-gradient(ellipse 80% 60% at 50% 40%, #1a0505 0%, #0a0202 55%, #040000 100%)',
      }}
    >
      {/* My-turn glow border */}
      {isMyTurn && !amIDead && (
        <div className="absolute inset-0 pointer-events-none z-40 border-2 border-rose-500/40 animate-pulse shadow-[inset_0_0_30px_rgba(244,63,94,0.2)]" />
      )}

      {/* Bot thinking overlay banner */}
      {isBotThinking && (
        <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-center py-1.5 px-3"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(30,5,5,0.85) 20%, rgba(30,5,5,0.85) 80%, transparent)' }}>
          <div className="flex items-center gap-2 text-xs text-amber-400/80 font-bold">
            <div className="flex gap-0.5">
              {[0, 1, 2].map(i => (
                <div key={i} className="w-1.5 h-1.5 rounded-full bg-amber-400/60 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
            🤖 บอทกำลังคิด...
          </div>
        </div>
      )}

      {/* ── TOP BAR ── */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 pt-2 pb-2 border-b border-rose-900/20">
        {/* Left: Exit + Turn info */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => router.push('/')}
            className="text-[10px] px-2.5 py-1.5 rounded-lg bg-black/50 border border-rose-900/30 hover:border-rose-700/50 font-bold text-rose-200/50 transition shrink-0"
          >
            🚪
          </button>
          <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border min-w-0 ${isMyTurn ? 'bg-amber-500/10 border-amber-500/30' : 'bg-black/40 border-rose-900/20'}`}>
            <span className="text-[9px] text-rose-300/40 shrink-0">เทิร์น:</span>
            <span className={`text-xs font-black truncate ${isMyTurn ? 'text-amber-400 animate-pulse' : 'text-rose-200/70'}`}>
              {isMyTurn
                ? `✨ คุณ${gameState.turnsRemaining > 1 ? ` (×${gameState.turnsRemaining})` : ''}`
                : curTurnId?.startsWith('bot_')
                  ? `🤖 ${curTurnPlayer?.name || 'บอท'}`
                  : curTurnPlayer?.name || '...'}
            </span>
          </div>
        </div>

        {/* Right: Room code + Gallery */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 bg-black/40 px-2 py-1.5 rounded-lg border border-rose-900/20">
            <span className="text-[9px] text-rose-300/40">ห้อง:</span>
            <span className="text-xs font-black font-mono text-amber-400">{roomId}</span>
            <button onClick={copyRoomId} className="text-[9px] ml-0.5 bg-rose-950/30 hover:bg-rose-900/50 text-rose-200/60 border border-rose-900/20 font-bold px-1 py-0.5 rounded transition">
              {isCopied ? '✓' : '📋'}
            </button>
          </div>
          <button
            onClick={() => { sounds.play('click'); setShowGallery(true); }}
            className="bg-black/40 border border-rose-900/30 hover:border-rose-700/50 text-amber-400 font-bold rounded-lg transition active:scale-95 text-[10px] px-2.5 py-1.5"
          >
            🐱
          </button>
        </div>
      </div>

      {/* ── OPPONENTS ROW ── */}
      <div className="shrink-0 overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
        <div className="flex gap-2 min-w-max px-2 py-2 justify-center">
          {(Object.values(gameState.players) as any[])
            .filter((p: any) => p.id !== playerId)
            .map((opp: any) => {
              const isCurrentTurn = gameState.playerOrder[gameState.currentPlayerIndex] === opp.id;
              const isSelected = targetId === opp.id;
              return (
                <div
                  key={opp.id}
                  className="flex flex-col items-center cursor-pointer shrink-0 gap-1 px-1"
                  onClick={() => { if (opp.isAlive && selectedRequiresTarget) setTargetId(isSelected ? null : opp.id); }}
                >
                  <div className={`rounded-full border-2 flex items-center justify-center relative transition-all
                    ${isSelected ? 'border-emerald-400 bg-emerald-950/60 shadow-[0_0_14px_rgba(74,222,128,0.5)]'
                      : isCurrentTurn ? 'border-amber-400 bg-amber-950/60 shadow-[0_0_14px_rgba(251,191,36,0.5)] animate-pulse'
                      : opp.isAlive ? 'border-rose-900/50 bg-rose-950/40'
                      : 'border-slate-800 bg-slate-900 opacity-35'}`}
                    style={{ width: 'clamp(38px,9vw,50px)', height: 'clamp(38px,9vw,50px)', fontSize: 'clamp(15px,3.5vw,20px)' }}
                  >
                    {opp.id.startsWith('bot_') ? '🤖' : opp.isAlive ? '🐱' : '💀'}
                    {gameState.hostId === opp.id && <span className="absolute -top-1.5 -right-1 text-[10px]">👑</span>}
                    {selectedRequiresTarget && opp.isAlive && (
                      <div className={`absolute inset-0 rounded-full border-2 transition-all ${isSelected ? 'border-emerald-400' : 'border-white/20 animate-ping'}`} />
                    )}
                  </div>
                  <p className={`font-bold truncate text-center leading-tight ${isSelected ? 'text-emerald-400' : isCurrentTurn ? 'text-amber-400' : 'text-rose-200/60'}`}
                    style={{ fontSize: 'clamp(8px,1.8vw,10px)', maxWidth: '54px' }}>
                    {opp.name}
                  </p>
                  <span className={`font-mono px-1.5 py-0.5 rounded border text-[8px] font-bold ${opp.isAlive ? 'bg-rose-950/30 border-rose-900/40 text-rose-300/70' : 'bg-black/30 border-rose-950/30 text-rose-900/60'}`}>
                    {opp.isAlive ? `🃏 ${opp.handCount}` : '💀'}
                  </span>
                </div>
              );
            })}
        </div>
      </div>

      {/* ── DECK + DISCARD + STATUS ── */}
      <div className="shrink-0 flex justify-center items-center gap-6 px-2 py-1">

        {/* Deck */}
        <div className="flex flex-col items-center gap-1">
          <div
            onClick={isMyTurn && !amIDead && gameState.phase === 'PLAYING' ? handleDrawCard : undefined}
            className={`relative rounded-xl border-2 flex items-center justify-center transition-all
              ${isMyTurn && !amIDead && gameState.phase === 'PLAYING'
                ? 'cursor-pointer active:scale-95 border-amber-500/60 bg-gradient-to-br from-amber-950 to-rose-950 shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:shadow-[0_0_30px_rgba(245,158,11,0.45)]'
                : 'border-rose-950/40 bg-rose-950/20 opacity-60'}`}
            style={{ width: 'clamp(52px,11vw,70px)', height: 'clamp(72px,15vw,96px)', fontSize: 'clamp(20px,4.5vw,26px)' }}
          >
            🎴
            {isMyTurn && !amIDead && gameState.phase === 'PLAYING' && (
              <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-amber-500 rounded-full border border-black animate-pulse" />
            )}
          </div>
          <span className="font-bold text-rose-300/50 font-mono text-[9px]">จั่ว ({gameState.deckCount})</span>
        </div>

        {/* Nope status or phase indicator */}
        <div className="flex flex-col items-center gap-1 min-w-[80px]">
          {gameState.phase === 'WAITING_FOR_NOPE' ? (
            <div className="flex flex-col items-center gap-1 bg-rose-950/30 border border-rose-700/30 rounded-xl px-3 py-2">
              <span className="text-[10px] text-rose-300/60 font-bold uppercase tracking-wider animate-pulse">⏳ NOPE Window</span>
              <span className="text-[10px] text-rose-200/50">{gameState.pendingAction?.cardPlayed?.name}</span>
              {gameState.nopeCount > 0 && (
                <span className={`text-[9px] font-bold ${gameState.nopeCount % 2 !== 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {gameState.nopeCount % 2 !== 0 ? '❌ ถูกยกเลิก' : '✅ ทำงานอยู่'}
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1 opacity-40">
              <span className="text-lg">⚡</span>
              <span className="text-[9px] text-rose-300/40 font-mono">กองหลัก</span>
            </div>
          )}
        </div>

        {/* Discard */}
        <div className="flex flex-col items-center gap-1">
          <div className="bg-rose-950/20 border-2 border-rose-900/40 rounded-xl relative overflow-hidden"
            style={{ width: 'clamp(52px,11vw,70px)', height: 'clamp(72px,15vw,96px)' }}>
            {gameState.discardPile.length > 0 ? (() => {
              const topCard = gameState.discardPile[gameState.discardPile.length - 1];
              return (
                <div className="absolute inset-0 flex flex-col p-1 bg-rose-950/30">
                  <span className="font-extrabold px-0.5 rounded uppercase tracking-wider bg-rose-950/60 text-rose-300/60 border border-rose-900/30 self-start mb-0.5 leading-none" style={{ fontSize: '5px' }}>
                    {topCard.type.replace(/_/g, ' ')}
                  </span>
                  <div className="w-full flex-1 rounded-lg overflow-hidden border border-rose-900/30 relative">
                    <Image src={IMG_MAP[topCard.type] || `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/exploding-kittens-icon.webp`} alt={topCard.name} fill sizes="80px" className="object-cover" />
                  </div>
                  <div className="w-full text-center font-bold text-rose-200/60 mt-0.5" style={{ fontSize: '6px' }}>{topCard.name}</div>
                </div>
              );
            })() : <div className="absolute inset-0 flex items-center justify-center"><span className="text-rose-900/50" style={{ fontSize: '9px' }}>ทิ้ง</span></div>}
          </div>
          <span className="font-bold text-rose-300/50 font-mono text-[9px]">ทิ้ง ({gameState.discardPile.length})</span>
        </div>
      </div>

      {/* ── HAND AREA ── */}
      <div className="flex-1 min-h-0 flex flex-col justify-end" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        {!amIDead && me ? (
          <PlayerHand
            hand={me.hand}
            selectedCards={selectedCards}
            onSelectCard={(id) => setSelectedCards(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id])}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-rose-950/15 border border-rose-900/30 rounded-2xl mx-3 mb-2">
            <span className="text-lg font-bold text-rose-500/50">💀 คุณตายแล้ว 💀</span>
          </div>
        )}

        {/* Action buttons */}
        {!amIDead && me && (
          <div className="shrink-0 px-3 flex gap-2 z-10 items-stretch mb-2 mt-1"
            style={{ minHeight: 'calc(48px + env(safe-area-inset-bottom, 4px))' }}>

            {canNope && (
              <button
                onClick={() => { const n = me.hand.find((c: any) => c.type === 'NOPE'); if (n) handleNope(n.id); }}
                className="flex-1 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-black rounded-xl transition animate-pulse shadow-lg shadow-rose-900/60 text-sm py-3"
              >
                🛑 NOPE!
              </button>
            )}

            {isMyTurn && gameState.phase === 'PLAYING' && (
              <>
                <button
                  onClick={handlePlayCards}
                  disabled={!canPlaySelected}
                  className="flex-1 border font-bold rounded-xl transition text-sm py-3 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
                  style={{
                    background: canPlaySelected ? 'rgba(190,18,60,0.6)' : 'rgba(30,5,5,0.4)',
                    borderColor: canPlaySelected ? 'rgba(244,63,94,0.6)' : 'rgba(120,5,5,0.3)',
                    color: canPlaySelected ? '#fff' : 'rgba(255,100,100,0.3)',
                    boxShadow: canPlaySelected ? '0 0 16px rgba(244,63,94,0.25)' : 'none',
                  }}
                >
                  {selectedCards.length > 0 && selectedRequiresTarget && !targetId
                    ? '🎯 เลือกเป้า'
                    : selectedCards.length > 0
                      ? `▶ เล่น (${selectedCards.length})`
                      : '▶ เล่นการ์ด'}
                </button>
                <button
                  onClick={handleDrawCard}
                  className="flex-1 font-black rounded-xl border transition text-sm py-3 active:scale-95"
                  style={{
                    background: 'linear-gradient(135deg, #d97706, #b45309)',
                    borderColor: 'rgba(245,158,11,0.5)',
                    color: '#000',
                    boxShadow: '0 0 16px rgba(245,158,11,0.3)',
                  }}
                >
                  🎴 จั่ว
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* ── DEFUSE MODAL ── */}
      {gameState.phase === 'WAITING_FOR_DEFUSE' && gameState.defusingPlayerId === playerId && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-[#160303] border border-amber-600/40 rounded-2xl p-5 w-full max-w-sm text-center shadow-[0_0_60px_rgba(245,158,11,0.2)] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-amber-500/60 to-transparent" />
            <div className="w-12 h-12 bg-red-500/10 border border-red-700/30 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl animate-bounce">🚨</div>
            <h2 className="text-lg font-black text-amber-400 mb-1">กู้ระเบิดสำเร็จ!</h2>
            <p className="text-xs text-rose-200/60 mb-4">เลือกตำแหน่งซ่อน <span className="text-red-400 font-extrabold">แมวระเบิด</span> กลับเข้ากอง</p>

            <div className="flex flex-col items-center gap-3 my-3 py-3 bg-black/30 rounded-xl border border-rose-900/30 px-4">
              {(() => {
                const total = gameState.deckCount;
                const above = defuseIndex;
                const below = total - defuseIndex;
                return (
                  <div className="flex flex-col items-center w-full gap-1">
                    {above > 0
                      ? <div className="w-full max-w-[180px] py-1.5 bg-rose-950/30 border border-rose-900/30 rounded-lg text-xs text-rose-300/60">🎴 บน ({above} ใบ)</div>
                      : <div className="text-[10px] text-red-400/60 italic h-7 flex items-center">วางบนสุด — คนถัดไปโดนทันที!</div>}
                    <div className="w-full max-w-[200px] py-2 bg-gradient-to-r from-red-700 to-amber-600 border border-red-600/60 rounded-lg text-white font-extrabold text-xs animate-pulse flex items-center justify-center gap-1.5">
                      🐱 แมวระเบิด
                    </div>
                    {below > 0
                      ? <div className="w-full max-w-[180px] py-1.5 bg-rose-950/30 border border-rose-900/30 rounded-lg text-xs text-rose-300/60">🎴 ล่าง ({below} ใบ)</div>
                      : <div className="text-[10px] text-emerald-400/60 italic h-7 flex items-center">วางล่างสุด — ปลอดภัยที่สุด</div>}
                  </div>
                );
              })()}
            </div>

            <div className="flex justify-between text-[10px] text-rose-300/40 font-bold px-1 mb-1">
              <span>บนสุด</span><span>ล่างสุด</span>
            </div>
            <input type="range" min={0} max={gameState.deckCount} value={defuseIndex}
              onChange={(e) => setDefuseIndex(parseInt(e.target.value))}
              className="w-full h-2.5 bg-black/40 rounded-lg appearance-none cursor-pointer accent-amber-500 border border-rose-900/30 mb-2" />
            <div className="text-xs font-semibold mb-3">
              {defuseIndex === 0 && <span className="text-red-400 font-extrabold">💥 บนสุด (อันตราย!)</span>}
              {defuseIndex === gameState.deckCount && <span className="text-emerald-400 font-extrabold">🛡️ ล่างสุด (ปลอดภัย!)</span>}
              {defuseIndex > 0 && defuseIndex < gameState.deckCount && <span className="text-amber-300">แทรกตำแหน่ง <span className="text-amber-400 font-extrabold">{defuseIndex + 1}</span> จากบน</span>}
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3">
              {([['บนสุด', 0], ['สุ่ม', -1], ['ล่างสุด', gameState.deckCount]] as [string, number][]).map(([label, val]) => (
                <button key={label}
                  onClick={() => setDefuseIndex(val === -1 ? Math.floor(Math.random() * (gameState.deckCount + 1)) : val)}
                  className={`py-2 rounded-lg text-xs font-bold border transition ${(val !== -1 && defuseIndex === val) ? 'bg-amber-600 border-amber-500 text-white' : 'bg-rose-950/30 border-rose-900/30 hover:bg-rose-900/40 text-rose-200/60'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              onClick={() => handleDefuse(defuseIndex)}
              className="w-full py-3 rounded-xl font-extrabold text-sm text-black transition active:scale-95"
              style={{ background: 'linear-gradient(135deg, #d97706, #f59e0b)', boxShadow: '0 0 20px rgba(245,158,11,0.3)' }}
            >
              ✅ ยืนยันตำแหน่ง
            </button>
          </div>
        </div>
      )}

      {/* ── FAVOR MODAL ── */}
      {gameState.phase === 'WAITING_FOR_FAVOR' && gameState.favorTargetId === playerId && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4">
          <div className="bg-[#160303] border border-purple-700/40 rounded-2xl p-5 w-full max-w-sm text-center shadow-[0_0_40px_rgba(147,51,234,0.2)] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-purple-500/60 to-transparent" />
            <h2 className="text-lg font-bold text-purple-300 mb-1">🎴 {gameState.players[gameState.favorRequesterId]?.name} ขอไพ่ 1 ใบ</h2>
            <p className="text-xs text-rose-200/50 mb-4">เลือก 1 ใบจากมือของคุณ</p>
            <div className="flex flex-wrap justify-center gap-2 max-h-48 overflow-y-auto custom-scrollbar">
              {me?.hand.map((c: any) => (
                <button key={c.id} onClick={() => handleGiveFavor(c.id)}
                  className="bg-rose-950/30 hover:bg-rose-900/50 border border-rose-900/40 hover:border-rose-700/50 px-3 py-2 rounded-lg text-xs text-rose-200/80 font-bold transition active:scale-95">
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── SEE THE FUTURE MODAL (only after Nope window resolves without cancellation) ── */}
      {gameState.phase === 'PLAYING' &&
        gameState.futureCards &&
        gameState.futureRevealId !== dismissedFutureRevealId && (
          <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4">
            <div className="bg-[#160303] border border-pink-700/40 rounded-2xl p-5 w-full max-w-sm text-center shadow-[0_0_40px_rgba(236,72,153,0.2)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-pink-500/60 to-transparent" />
              <h2 className="text-lg font-bold text-pink-300 mb-1">🔮 แอบดูอนาคต</h2>
              <p className="text-xs text-rose-200/50 mb-4">3 ใบแรกของกองจั่ว (ใบที่ 1 จะถูกจั่วก่อน)</p>
              <div className="flex justify-center gap-3 mb-4">
                {gameState.futureCards.map((card: any, idx: number) => (
                  <div key={card.id} className="flex flex-col items-center gap-1.5 w-20">
                    <span className="text-[10px] text-pink-400 font-bold">ใบที่ {idx + 1}</span>
                    <div className="w-20 h-28 bg-rose-950/30 border border-rose-900/30 rounded-lg flex flex-col p-1 overflow-hidden relative">
                      <span className="text-[5px] font-extrabold px-0.5 rounded uppercase bg-rose-950/60 text-rose-300/60 border border-rose-900/30 self-start mb-0.5 leading-none">{card.type.replace(/_/g, ' ')}</span>
                      <div className="w-full flex-1 rounded overflow-hidden border border-rose-900/20 relative">
                        <Image src={IMG_MAP[card.type] || `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/exploding-kittens-icon.webp`} alt={card.name} fill sizes="80px" className="object-cover" />
                      </div>
                      <div className="w-full text-center font-bold text-[8px] text-rose-200/60 mt-1 leading-tight">{card.name}</div>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setDismissedFutureRevealId(gameState.futureRevealId || null)}
                className="w-full py-2.5 rounded-xl bg-pink-600/80 hover:bg-pink-500 text-white font-bold text-xs transition"
              >
                เข้าใจแล้ว (ปิดหน้าต่าง)
              </button>
            </div>
          </div>
        )}

      {showGallery && <EKGallery onClose={() => setShowGallery(false)} />}

      {/* ── DISCONNECT OVERLAY ── */}
      {!isConnected && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-slate-900/90 border border-rose-500/30 rounded-3xl p-8 max-w-sm flex flex-col items-center gap-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-rose-500 to-transparent" />
            <span className="text-3xl animate-bounce">⚠️</span>
            <h3 className="text-lg font-bold text-white">การเชื่อมต่อขาดหาย</h3>
            <p className="text-xs text-rose-300/60 leading-relaxed">กำลังพยายามเชื่อมต่อใหม่...</p>
            <div className="w-8 h-8 rounded-full border-2 border-rose-500/20 border-t-rose-500 animate-spin" />
          </div>
        </div>
      )}
    </div>
  );
}
