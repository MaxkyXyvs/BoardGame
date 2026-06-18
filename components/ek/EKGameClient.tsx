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

export default function EKGameClient({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [gameState, setGameState] = useState<any>(null);
  const [playerId, setPlayerId] = useState<string>('');
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [defuseIndex, setDefuseIndex] = useState<number>(0);
  const [showGallery, setShowGallery] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [activeReactions, setActiveReactions] = useState<Record<string, string>>({});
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

      // 1. Play cardDraw sound if deckCount decreased
      if (prev.deckCount > gameState.deckCount) {
        sounds.play('cardDraw');
      }

      // 2. Play cardPlay sound if discard pile length increased
      if (gameState.discardPile.length > prev.discardPile.length) {
        sounds.play('cardPlay');
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([20, 30, 20]); // success double tap haptics
        }
      }

      // 3. Play explosion sound if any player's isAlive changed from true to false
      Object.keys(gameState.players).forEach((pId) => {
        const prevPlayer = prev.players[pId];
        const currentPlayer = gameState.players[pId];
        if (prevPlayer && currentPlayer && prevPlayer.isAlive && !currentPlayer.isAlive) {
          sounds.play('explosion');
        }
      });

      // 4. Play seeFuture sound if a SEE_THE_FUTURE pending action starts
      const prevPendingCard = prev.pendingAction?.cardPlayed?.type;
      const currentPendingCard = gameState.pendingAction?.cardPlayed?.type;
      if (currentPendingCard === 'SEE_THE_FUTURE' && prevPendingCard !== 'SEE_THE_FUTURE') {
        sounds.play('seeFuture');
      }

      // 5. Play nope sound if nopeCount increased
      if (gameState.nopeCount > (prev.nopeCount || 0)) {
        sounds.play('nope');
      }

      // 6. Turn active vibration alert
      const prevIsMyTurn = prev.phase === 'PLAYING' && prev.playerOrder[prev.currentPlayerIndex] === playerId && prev.players[playerId]?.isAlive;
      const currentIsMyTurn = gameState.phase === 'PLAYING' && gameState.playerOrder[gameState.currentPlayerIndex] === playerId && gameState.players[playerId]?.isAlive;
      
      if (currentIsMyTurn && !prevIsMyTurn) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([80, 50, 80]); // turn active alert pulse
        }
      }
    }

    prevStateRef.current = gameState;
  }, [gameState, playerId]);

  useEffect(() => {
    const socket = getSocket();
    setPlayerId(socket.id || '');
    setIsConnected(socket.connected);

    // Rejoin / sync state just in case socket disconnected or we just routed here
    const savedName = localStorage.getItem(`nickname_${roomId}`);
    socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นนิรนาม' });

    const handleConnect = () => {
      setIsConnected(true);
      setPlayerId(socket.id || '');
      socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นนิรนาม' });
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    socket.on('room_update', (state: any) => {
      setGameState(state);
    });

    socket.on('join_error', (msg: string) => {
      alert(msg);
      router.push('/');
    });

    socket.on('game_error', (msg: string) => {
      alert(msg);
    });

    const handleReaction = ({ playerId: senderId, reaction }: { playerId: string; reaction: string }) => {
      setActiveReactions(prev => ({ ...prev, [senderId]: reaction }));
      setTimeout(() => {
        setActiveReactions(prev => {
          const next = { ...prev };
          if (next[senderId] === reaction) {
            delete next[senderId];
          }
          return next;
        });
      }, 2000);
    };

    socket.on('player_reaction', handleReaction);

    sounds.play('ekBGM');

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('room_update');
      socket.off('player_reaction', handleReaction);
      sounds.stop('ekBGM');
    };
  }, [roomId, router]);

  useEffect(() => {
    if (gameState?.phase === 'WAITING_FOR_DEFUSE' && gameState?.defusingPlayerId === playerId) {
      setDefuseIndex(0);
    }
  }, [gameState?.phase, gameState?.defusingPlayerId, playerId]);

  if (!gameState) {
    return <div className="flex items-center justify-center h-full text-white">กำลังโหลดข้อมูลห้อง...</div>;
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
  })();  const canPlaySelected = selectedCards.length > 0 && (!selectedRequiresTarget || targetId !== null);

  const handlePlayCards = () => {
    if (selectedCards.length === 0) return;
    getSocket().emit('ek_play_card', { roomId, cardIds: selectedCards, targetId });
    setSelectedCards([]);
    setTargetId(null);
  };

  const handleDrawCard = () => {
    getSocket().emit('ek_draw_card', { roomId });
  };

  const handleNope = (cardId: string) => {
    getSocket().emit('ek_nope', { roomId, cardId });
  };

  const handleDefuse = (insertIndex: number) => {
    getSocket().emit('ek_defuse_kitten', { roomId, insertIndex });
  };

  const handleGiveFavor = (cardId: string) => {
    getSocket().emit('ek_give_favor', { roomId, cardId });
  };

  const isMyTurn = gameState.playerOrder[gameState.currentPlayerIndex] === playerId && gameState.phase === 'PLAYING';
  const amIDead = !me?.isAlive;

  return (
    <div className="text-slate-200 font-sans flex flex-col relative selection:bg-rose-500/30"
      style={{
        width: '100dvw',
        height: '100dvh',
        overflow: (gameState.phase === 'LOBBY' || gameState.phase === 'GAME_OVER') ? 'auto' : 'hidden',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        background: 'radial-gradient(ellipse 80% 60% at 50% 40%, #1a0505 0%, #0a0202 55%, #040000 100%)',
      }}
    >
      {/* Turn active glow border overlay */}
      {isMyTurn && !amIDead && (
        <div className="absolute inset-0 pointer-events-none z-40 border-2 border-rose-500/30 rounded-none animate-pulse shadow-[inset_0_0_20px_rgba(244,63,94,0.15)] lg:shadow-[inset_0_0_40px_rgba(244,63,94,0.25)]" />
      )}

      {gameState.phase === 'LOBBY' ? (
        <div className="flex-1 flex flex-col items-center justify-start p-4 pt-8 overflow-y-auto w-full max-w-lg mx-auto gap-5">
          {/* Title card */}
          <div className="text-center w-full bg-[#160303]/90 border border-rose-900/40 p-6 rounded-2xl shadow-[0_0_40px_-5px_rgba(239,68,68,0.15)] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none opacity-15" style={{ background: 'radial-gradient(circle, rgba(239,68,68,0.5) 0%, transparent 70%)' }} />
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-rose-600/60 to-transparent" />
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-amber-400 mb-1.5 tracking-wide sm:tracking-widest font-serif drop-shadow-[0_0_20px_rgba(245,158,11,0.4)] leading-tight text-center">
              💣 EXPLODING KITTENS
            </h1>
            <p className="text-sm text-rose-300/70 mb-5">หลีกเลี่ยงและเอาตัวรอดจากเจ้าเหมียวระเบิด</p>
            
            <button
              onClick={() => { sounds.play('click'); setShowGallery(true); }}
              className="mb-5 px-4 py-2 rounded-lg bg-rose-950/40 border border-rose-700/40 hover:border-rose-500/60 hover:bg-rose-900/40 text-amber-400 font-bold text-xs transition-all flex items-center gap-2 shadow-md mx-auto"
            >
              🐱 คู่มือการ์ดและกติกา (Card Gallery)
            </button>
            
            <div className="bg-black/40 border border-rose-900/30 rounded-xl p-4 flex flex-col items-center">
              <span className="text-xs text-rose-300/40 mb-1">รหัสห้อง</span>
              <div className="flex items-center gap-3">
                <span className="text-4xl font-mono font-black text-white tracking-widest">{roomId}</span>
                <button
                  onClick={copyRoomId}
                  className="bg-rose-950/40 hover:bg-rose-900/60 border border-rose-700/30 text-amber-400 px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1"
                >
                  {isCopied ? '✓ คัดลอกแล้ว' : '📋 คัดลอก'}
                </button>
              </div>
            </div>
          </div>

          {/* Emoji Reaction Bar */}
          <div className="flex justify-center w-full">
            <div className="flex gap-1 bg-rose-950/40 backdrop-blur-sm border border-rose-900/30 rounded-full px-2.5 py-1 z-10">
              {['👍', '👎', '😂', '😮', '😡', '💀', '💣'].map(emoji => (
                <button
                  key={emoji}
                  onClick={() => {
                    sounds.play('click');
                    getSocket().emit('send_reaction', { roomId, reaction: emoji });
                  }}
                  className="hover:scale-125 transition text-base active:scale-95 px-1.5"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Player list + actions */}
          <div className="w-full bg-[#160303]/80 border border-rose-900/30 rounded-2xl p-5 shadow-2xl">
            {/* Rule box */}
            <div className="mb-5 bg-rose-950/25 border border-rose-800/25 rounded-xl p-3.5 text-xs text-rose-200/85 shadow-inner">
              <h3 className="font-extrabold text-sm text-amber-400 mb-2 flex items-center gap-1.5 justify-center border-b border-rose-800/20 pb-1.5">
                💣 กฎเหล็กเอาชีวิตรอด
              </h3>
              <ul className="space-y-1.5 list-disc list-inside text-left">
                <li><span className="font-bold text-white">🙅‍♂️ Nope!:</span> ขัดขวางได้ทุกอย่าง ยกเว้นขัดขวางระเบิด</li>
                <li><span className="font-bold text-white">🛠️ Defuse สำคัญที่สุด:</span> เก็บไว้ให้นาน แล้วซ่อนระเบิดกลับในตำแหน่งที่คุณเลือก</li>
              </ul>
            </div>

            <div className="flex justify-between items-center mb-3 border-b border-rose-900/20 pb-2">
              <h2 className="text-rose-200/80 font-bold text-sm">ผู้เล่นในห้อง</h2>
              <span className="text-xs font-mono text-rose-300/50 bg-black/40 px-2 py-0.5 rounded-full border border-rose-900/30">
                {Object.keys(gameState.players).length} / 5
              </span>
            </div>

            <div className="flex flex-col gap-1.5 max-h-[200px] overflow-y-auto mb-4 custom-scrollbar">
              {Object.values(gameState.players).map((p: any) => (
                <div key={p.id} className="flex justify-between items-center bg-black/30 border border-rose-900/20 rounded-xl p-3">
                  <span className={`text-sm font-bold flex items-center gap-1.5 ${p.id === playerId ? 'text-amber-400' : 'text-slate-200'}`}>
                    <span>{p.id.startsWith('bot_') ? '🤖 ' : '🐱 '}{p.name}</span>
                    {p.id === gameState.hostId && <span className="text-[10px] bg-amber-500/20 border border-amber-500/30 text-amber-400 px-1.5 py-0.5 rounded font-bold">👑 โฮสต์</span>}
                    {activeReactions[p.id] && <span className="text-lg animate-bounce ml-1">{activeReactions[p.id]}</span>}
                  </span>
                  {isHost && p.id !== playerId && (
                    <button
                      onClick={() => getSocket().emit('kick_player', { roomId, playerId: p.id })}
                      className="text-[10px] text-rose-400 hover:text-rose-300 bg-rose-950/30 border border-rose-800/30 px-2 py-0.5 rounded transition"
                    >
                      เตะ
                    </button>
                  )}
                </div>
              ))}
            </div>

            {isHost ? (
              <div className="flex flex-col gap-2 w-full">
                <button
                  onClick={() => getSocket().emit('add_bot', { roomId })}
                  disabled={Object.keys(gameState.players).length >= 5}
                  className="w-full bg-[#1e0808] hover:bg-[#2a0a0a] disabled:opacity-40 disabled:pointer-events-none text-rose-200 font-bold py-3.5 rounded-xl transition text-sm border border-rose-900/40 hover:border-rose-700/50"
                >
                  🤖 เพิ่มบอททดสอบ
                </button>
                <button
                  onClick={() => getSocket().emit('start_game', { roomId })}
                  disabled={Object.keys(gameState.players).length < 2}
                  className="w-full bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e0808] disabled:text-rose-900/50 text-white font-bold py-4 rounded-xl transition shadow-[0_0_25px_-5px_rgba(245,158,11,0.45)] disabled:shadow-none text-sm"
                >
                  เริ่มเกม ({Object.keys(gameState.players).length} คน)
                </button>
              </div>
            ) : (
              <div className="w-full bg-black/30 border border-rose-900/20 text-rose-300/40 text-center text-xs py-4 rounded-xl animate-pulse">
                รอหัวหน้าห้องเริ่มเกม...
              </div>
            )}
          </div>
        </div>
      ) : gameState.phase === 'GAME_OVER' ? (
        <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md overflow-y-auto">
          <div className="min-h-full flex items-center justify-center p-4 py-8">
            <div className="bg-[#160303] border-2 border-amber-500/40 p-6 rounded-3xl max-w-md w-full shadow-[0_0_80px_-10px_rgba(245,158,11,0.35)] text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent animate-pulse" />

              <span className="text-5xl mb-3 block animate-bounce">🏆</span>
              <h1 className="text-2xl font-black text-amber-400 mb-1 tracking-wider font-serif">จบการแข่งขัน!</h1>
              <p className="text-xs text-rose-300/50 mb-4 font-mono uppercase tracking-wider">Survival Standings</p>

              <div className="flex flex-col gap-2 my-4">
                {Object.values(gameState.players)
                  .map((p: any) => ({ ...p, isWinner: p.id === gameState.winnerId }))
                  .sort((a: any, b: any) => {
                    if (a.isWinner) return -1;
                    if (b.isWinner) return 1;
                    if (a.isAlive && !b.isAlive) return -1;
                    if (!a.isAlive && b.isAlive) return 1;
                    return 0;
                  })
                  .map((p: any) => (
                    <div key={p.id} className={`flex items-center justify-between p-3 rounded-2xl border transition-all duration-300
                      ${p.isWinner
                        ? 'bg-amber-500/10 border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                        : p.isAlive
                        ? 'bg-rose-950/20 border-rose-900/30'
                        : 'bg-black/30 border-rose-950/30 opacity-50'}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-sm border
                          ${p.isWinner ? 'bg-amber-500 border-amber-400 text-black' : p.isAlive ? 'bg-rose-950 border-rose-800 text-rose-300' : 'bg-black border-rose-950 text-rose-800'}`}>
                          {p.isWinner ? '👑' : p.isAlive ? '🐱' : '💀'}
                        </span>
                        <div className="text-left">
                          <span className={`font-bold block text-sm ${p.isWinner ? 'text-amber-300' : 'text-slate-200'}`}>{p.name}</span>
                          <span className="text-[9px] text-rose-300/40 uppercase tracking-widest font-mono">
                            {p.isWinner ? 'Winner 🎉' : p.isAlive ? 'Survived' : 'Exploded 💥'}
                          </span>
                        </div>
                      </div>
                      <span className={`font-mono text-xs font-semibold px-2 py-0.5 rounded border
                        ${p.isAlive ? 'bg-rose-950/40 text-rose-300 border-rose-900/50' : 'bg-black/40 text-rose-900 border-rose-950/50'}`}>
                        {p.isAlive ? `🃏 ${p.handCount || p.hand?.length || 0} ใบ` : '💥 ระเบิด'}
                      </span>
                    </div>
                  ))}
              </div>

              <div className="mt-5 text-left">
                <h3 className="text-[10px] font-black text-rose-300/40 mb-2 uppercase tracking-widest pl-1">บันทึกการเล่น</h3>
                <div className="max-h-32 overflow-y-auto space-y-1 text-xs text-rose-200/70 bg-black/40 border border-rose-950/40 rounded-xl p-3 custom-scrollbar">
                  {gameState.logs.slice().reverse().map((log: string, idx: number) => (
                    <div key={idx} className="border-b border-rose-950/30 pb-1 last:border-0">{log}</div>
                  ))}
                </div>
              </div>

              {isHost ? (
                <button
                  onClick={() => { sounds.play('click'); getSocket().emit('reset_game', { roomId }); }}
                  className="w-full mt-5 bg-amber-600 hover:bg-amber-500 text-black font-black text-sm py-4 rounded-xl transition shadow-[0_0_25px_rgba(245,158,11,0.35)] uppercase tracking-widest"
                >
                  กลับสู่ล็อบบี้
                </button>
              ) : (
                <div className="w-full mt-5 bg-black/30 border border-rose-900/20 text-rose-300/30 text-center text-xs py-4 rounded-xl animate-pulse">
                  รอหัวหน้าห้องเริ่มใหม่...
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col w-full h-full relative gap-[4px] p-[6px] pb-0 lg:gap-2 lg:p-3 lg:pb-0">

          {/* Emoji Reaction Bar */}
          <div className="flex justify-center shrink-0 my-0.5">
            <div className="flex gap-1 bg-rose-950/40 backdrop-blur-sm border border-rose-900/30 rounded-full px-2.5 py-1 z-10">
              {['👍', '👎', '😂', '😮', '😡', '💀', '💣'].map(emoji => (
                <button
                  key={emoji}
                  onClick={() => {
                    sounds.play('click');
                    getSocket().emit('send_reaction', { roomId, reaction: emoji });
                  }}
                  className="hover:scale-125 transition text-base active:scale-95 px-1.5"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* ── TOP BAR ── */}
          <div className="flex items-center justify-between gap-2 shrink-0 border-b border-rose-900/20 pb-2">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => router.push('/')}
                className="text-[10px] lg:text-xs px-3 py-1.5 rounded-lg bg-black/40 border border-rose-900/30 hover:border-rose-700/50 font-bold text-rose-200/60 transition"
              >
                🚪 ออก
              </button>
              <div className="flex items-center gap-1.5 bg-black/40 border border-rose-900/20 rounded-lg px-2.5 py-1.5 min-w-0">
                <span className="text-[9px] text-rose-300/40 shrink-0">เทิร์น:</span>
                <span className={`text-xs font-black truncate ${isMyTurn ? 'text-amber-400 animate-pulse' : 'text-rose-200/60'}`}>
                  {(() => {
                    const curId = gameState.playerOrder[gameState.currentPlayerIndex];
                    const curPlayer = gameState.players[curId];
                    const isBot = curId?.startsWith('bot_');
                    if (isMyTurn) return `✨ คุณ${gameState.turnsRemaining > 1 ? ` (x${gameState.turnsRemaining})` : ''}`;
                    if (isBot && gameState.phase === 'PLAYING') return `🤖 ${curPlayer?.name || 'บอท'} (กำลังคิด...)`;
                    return curPlayer?.name || '...';
                  })()}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1 bg-black/40 px-2.5 py-1.5 rounded-lg border border-rose-900/20">
                <span className="text-[9px] text-rose-300/40">ห้อง:</span>
                <span className="text-xs font-black font-mono tracking-wider text-amber-400">{roomId}</span>
                <button onClick={copyRoomId} className="text-[9px] ml-0.5 bg-rose-950/30 hover:bg-rose-900/50 text-rose-200/60 border border-rose-900/20 font-bold px-1 py-0.5 rounded transition">
                  {isCopied ? '✓' : '📋'}
                </button>
              </div>
              <button
                onClick={() => { sounds.play('click'); setShowGallery(true); }}
                className="bg-black/40 border border-rose-900/30 hover:border-rose-700/50 text-amber-400 font-bold rounded-xl transition active:scale-95 text-[10px] lg:text-xs flex items-center gap-1 px-3 py-1.5"
              >
                🐱 <span className="hidden sm:inline">คู่มือ</span>
              </button>
            </div>
          </div>

          {/* ── OPPONENTS ROW ── */}
          <div className="shrink-0 overflow-x-auto custom-scrollbar" style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
            <div className="flex gap-2 min-w-max px-1 pb-1 pt-0.5 justify-center">
              {(() => {
                const opponents = (Object.values(gameState.players) as any[]).filter((p: any) => p.id !== playerId);
                return opponents.map((opp: any) => {
                  const isCurrentTurn = gameState.playerOrder[gameState.currentPlayerIndex] === opp.id;
                  const isSelected = targetId === opp.id;
                  return (
                    <div key={opp.id} className="flex flex-col items-center cursor-pointer shrink-0 gap-1" onClick={() => { if (opp.isAlive) setTargetId(isSelected ? null : opp.id); }}>
                      <div className={`rounded-full border-2 flex items-center justify-center relative transition-all shadow-md
                        ${isSelected ? 'border-emerald-400 bg-emerald-950/60 shadow-[0_0_14px_rgba(74,222,128,0.5)]'
                          : isCurrentTurn ? 'border-amber-400 bg-amber-950/60 shadow-[0_0_14px_rgba(251,191,36,0.5)] animate-pulse'
                          : opp.isAlive ? 'border-rose-900/50 bg-rose-950/40' : 'border-slate-800 bg-slate-900 opacity-35'}`}
                        style={{ width: 'clamp(40px,9vw,52px)', height: 'clamp(40px,9vw,52px)', fontSize: 'clamp(16px,3.5vw,22px)' }}
                      >
                        {opp.id.startsWith('bot_') ? '🤖' : opp.isAlive ? '🐱' : '💀'}
                        {gameState.hostId === opp.id && <span className="absolute -top-1.5 -right-1 text-xs">👑</span>}
                        {activeReactions[opp.id] && (
                          <div className="absolute -top-7 left-1/2 -translate-x-1/2 text-2xl animate-bounce pointer-events-none z-30 drop-shadow-[0_4px_6px_rgba(0,0,0,0.4)]">
                            {activeReactions[opp.id]}
                          </div>
                        )}
                      </div>
                      <p className={`font-bold truncate text-center leading-tight ${isSelected ? 'text-emerald-400' : isCurrentTurn ? 'text-amber-400' : 'text-rose-200/70'}`} style={{ fontSize: 'clamp(8px,1.8vw,11px)', maxWidth: '56px' }}>{opp.name}</p>
                      <p className={`font-mono px-1.5 py-0.5 rounded-md border font-bold ${opp.isAlive ? 'bg-rose-950/30 border-rose-900/40 text-rose-300/70' : 'bg-black/30 border-rose-950/30 text-rose-900/60'}`} style={{ fontSize: '8px' }}>
                        {opp.isAlive ? `🃏 ${opp.handCount}` : '💀 ตาย'}
                      </p>
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          {/* Bot Thinking Pulsing Status Banner */}
          {(() => {
            const curId = gameState.playerOrder[gameState.currentPlayerIndex];
            const isBot = curId?.startsWith('bot_');
            if (isBot && gameState.phase === 'PLAYING') {
              return (
                <div className="text-center shrink-0 my-1 animate-pulse">
                  <span className="bg-[#1e0808]/80 border border-amber-500/30 text-amber-400 text-xs px-3 py-1.5 rounded-full font-bold shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                    🤖 {gameState.players[curId]?.name || 'บอท'} กำลังคิด...
                  </span>
                </div>
              );
            }
            return null;
          })()}

          {/* ── DECK + DISCARD ── */}
          <div className="shrink-0 flex justify-center items-center gap-4">
            <div className="flex flex-col items-center gap-1">
              <div
                onClick={isMyTurn && !amIDead ? handleDrawCard : undefined}
                className={`relative rounded-xl border-2 flex items-center justify-center shadow-lg transition-all
                  ${isMyTurn && !amIDead ? 'cursor-pointer active:scale-95 border-amber-600/60 bg-gradient-to-br from-amber-950 to-rose-950 shadow-[0_0_16px_rgba(245,158,11,0.3)] hover:shadow-[0_0_24px_rgba(245,158,11,0.45)]' : 'border-rose-950/40 bg-rose-950/20 opacity-60'}`}
                style={{ width: 'clamp(52px,11vw,72px)', height: 'clamp(74px,15.5vw,100px)', fontSize: 'clamp(20px,4.5vw,28px)' }}
              >
                🎴
                {isMyTurn && !amIDead && <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-amber-500 rounded-full border border-black animate-pulse" />}
              </div>
              <span className="font-bold text-rose-300/50 font-mono" style={{ fontSize: '9px' }}>จั่ว ({gameState.deckCount})</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="bg-rose-950/20 border-2 border-rose-900/40 rounded-xl shadow-lg relative overflow-hidden"
                style={{ width: 'clamp(52px,11vw,72px)', height: 'clamp(74px,15.5vw,100px)' }}>
                {gameState.discardPile.length > 0 ? (() => {
                  const topCard = gameState.discardPile[gameState.discardPile.length - 1];
                  const imgMap: Record<string,string> = { EXPLODING_KITTEN:'/ek-cards/exploding-kitten.webp',DEFUSE:'/ek-cards/defuse.webp',SEE_THE_FUTURE:'/ek-cards/see-the-future.webp',SHUFFLE:'/ek-cards/shuffle.webp',SKIP:'/ek-cards/skip.webp',NOPE:'/ek-cards/nope.webp',ATTACK:'/ek-cards/attack.webp',FAVOR:'/ek-cards/favor.webp',CAT_1:'/ek-cards/cat-watermelon.webp',CAT_2:'/ek-cards/cat-taco.webp',CAT_3:'/ek-cards/cat-beard.webp',CAT_4:'/ek-cards/cat-potato.webp',CAT_5:'/ek-cards/cat-rainbow.webp' };
                  return (
                    <div className="absolute inset-0 flex flex-col p-1 bg-rose-950/30">
                      <span className="font-extrabold px-0.5 rounded uppercase tracking-wider bg-rose-950/60 text-rose-300/60 border border-rose-900/30 self-start mb-0.5 leading-none" style={{ fontSize: '5px' }}>{topCard.type.replace(/_/g,' ')}</span>
                      <div className="w-full flex-1 rounded-lg overflow-hidden border border-rose-900/30 relative"><Image src={imgMap[topCard.type]||'/exploding-kittens-icon.webp'} alt={topCard.name} fill sizes="(max-width: 768px) 80px, 120px" className="object-cover" /></div>
                      <div className="w-full text-center font-bold text-rose-200/60 mt-0.5" style={{ fontSize: '6px' }}>{topCard.name}</div>
                    </div>
                  );
                })() : <div className="absolute inset-0 flex items-center justify-center"><span className="text-rose-900/50" style={{fontSize:'10px'}}>ทิ้ง</span></div>}
              </div>
              <span className="font-bold text-rose-300/50 font-mono" style={{ fontSize: '9px' }}>ทิ้ง ({gameState.discardPile.length})</span>
            </div>
          </div>

          {/* ── HAND AREA ── */}
          <div className="flex-1 min-h-0 flex flex-col justify-end" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
            {!amIDead && me ? (
              <PlayerHand
                hand={me.hand}
                selectedCards={selectedCards}
                onSelectCard={(id) => { setSelectedCards(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]); }}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center bg-rose-950/15 border border-rose-900/30 rounded-2xl">
                <span className="text-lg font-bold text-rose-500/60">💀 คุณตายแล้ว 💀</span>
              </div>
            )}

            {(!amIDead && me) && (
              <div className={`shrink-0 px-2 flex justify-between gap-2 z-10 items-center transition-all duration-200 ${
                (isMyTurn && gameState.phase === 'PLAYING') || (gameState.phase === 'WAITING_FOR_NOPE' && me.hand.some((c: any) => c.type === 'NOPE'))
                  ? 'opacity-100 mb-2 mt-1' : 'h-0 opacity-0 pointer-events-none mb-0'}`}
                style={{ height: (isMyTurn && gameState.phase === 'PLAYING') || (gameState.phase === 'WAITING_FOR_NOPE' && me.hand.some((c: any) => c.type === 'NOPE')) ? 'calc(44px + env(safe-area-inset-bottom, 4px))' : '0px' }}
              >
                {gameState.phase === 'WAITING_FOR_NOPE' && me.hand.some((c: any) => c.type === 'NOPE') && (
                  <button onClick={() => { const n = me.hand.find((c:any)=>c.type==='NOPE'); if(n) handleNope(n.id); }}
                    className="w-full bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-black rounded-xl transition animate-pulse shadow-lg shadow-rose-900/60 text-xs lg:text-sm py-3 min-h-[44px]">
                    🛑 NOPE! (ขัดขวาง)
                  </button>
                )}
                {isMyTurn && gameState.phase === 'PLAYING' && (
                  <>
                    <button onClick={handlePlayCards} disabled={selectedCards.length === 0 || !canPlaySelected}
                      className="flex-1 bg-rose-700/80 hover:bg-rose-600 active:scale-95 disabled:bg-rose-950/30 disabled:text-rose-900/50 border border-rose-600/50 disabled:border-rose-950/30 text-white font-bold rounded-xl transition shadow-[0_0_12px_rgba(244,63,94,0.25)] disabled:shadow-none text-xs lg:text-sm py-3 min-h-[44px]">
                      {selectedCards.length > 0 && selectedRequiresTarget && !targetId ? '🎯 เลือกเป้าผู้เล่น' : `เล่นการ์ด (${selectedCards.length})`}
                    </button>
                    <button onClick={handleDrawCard}
                      className="flex-1 bg-amber-600 hover:bg-amber-500 active:scale-95 text-black font-black rounded-xl border border-amber-500/60 shadow-[0_0_12px_rgba(245,158,11,0.3)] transition text-xs lg:text-sm py-3 min-h-[44px]">
                      🎴 จั่วการ์ด (จบเทิร์น)
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Modals for Defuse and Favor */}
          {gameState.phase === 'WAITING_FOR_DEFUSE' && gameState.defusingPlayerId === playerId && (
            <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
              <div className="bg-[#160303] border border-amber-600/40 rounded-2xl p-6 w-full max-w-md text-center shadow-[0_0_50px_rgba(245,158,11,0.2)] animate-in fade-in zoom-in-95 duration-200 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-amber-500/60 to-transparent" />
                <div className="w-14 h-14 bg-red-500/10 border border-red-700/30 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl animate-bounce">🚨</div>
                <h2 className="text-xl font-black text-amber-400 mb-2">กู้ระเบิดสำเร็จ!</h2>
                <p className="text-sm text-rose-200/70 mb-4">เลือกตำแหน่งซ่อน <span className="text-red-400 font-extrabold">แมวระเบิด</span> กลับเข้ากองจั่ว</p>
                {(() => {
                  const total = gameState.deckCount;
                  const cardsAbove = defuseIndex;
                  const cardsBelow = total - defuseIndex;
                  return (
                    <div className="flex flex-col items-center my-4 py-3 bg-black/30 rounded-xl border border-rose-900/30 px-4">
                      <div className="text-[10px] font-bold text-rose-300/40 mb-3 uppercase tracking-wider">โครงสร้างกองจั่ว ({total + 1} ใบ)</div>
                      <div className="flex flex-col items-center w-full gap-1">
                        {cardsAbove > 0 ? (
                          <div className="w-full max-w-[200px] py-1.5 bg-rose-950/30 border border-rose-900/30 rounded-lg text-xs text-rose-300/60 font-medium">🎴 การ์ดด้านบน ({cardsAbove} ใบ)</div>
                        ) : (
                          <div className="text-[10px] text-rose-300/40 font-semibold italic h-7 flex items-center">วางบนสุด (คนถัดไปโดนทันที!)</div>
                        )}
                        <div className="w-full max-w-[220px] py-2 bg-gradient-to-r from-red-700 to-amber-600 border border-red-600/60 rounded-lg text-white font-extrabold text-xs shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-pulse my-1 flex items-center justify-center gap-1.5">
                          <span>🐱</span> แมวระเบิด
                        </div>
                        {cardsBelow > 0 ? (
                          <div className="w-full max-w-[200px] py-1.5 bg-rose-950/30 border border-rose-900/30 rounded-lg text-xs text-rose-300/60 font-medium">🎴 การ์ดด้านล่าง ({cardsBelow} ใบ)</div>
                        ) : (
                          <div className="text-[10px] text-rose-300/40 font-semibold italic h-7 flex items-center">วางล่างสุด (ปลอดภัยที่สุด)</div>
                        )}
                      </div>
                    </div>
                  );
                })()}
                <div className="flex flex-col gap-2 my-4">
                  <div className="flex justify-between text-[10px] text-rose-300/40 font-extrabold px-1">
                    <span>บนสุด</span><span>ล่างสุด</span>
                  </div>
                  <input type="range" min={0} max={gameState.deckCount} value={defuseIndex}
                    onChange={(e) => setDefuseIndex(parseInt(e.target.value))}
                    className="w-full h-2.5 bg-black/40 rounded-lg appearance-none cursor-pointer accent-amber-500 border border-rose-900/30" />
                  <div className="text-xs font-semibold mt-1">
                    {defuseIndex === 0 && <span className="text-red-400 font-extrabold">💥 วางบนสุด (คนถัดไปโดนทันที!)</span>}
                    {defuseIndex === gameState.deckCount && <span className="text-emerald-400 font-extrabold">🛡️ วางล่างสุด (ปลอดภัยที่สุด!)</span>}
                    {defuseIndex > 0 && defuseIndex < gameState.deckCount && <span className="text-amber-300">แทรกใบที่ <span className="text-amber-400 font-extrabold">{defuseIndex + 1}</span> จากบน</span>}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-3 mb-2">
                  {[['บนสุด', 0], ['สุ่ม', -1], ['ล่างสุด', gameState.deckCount]].map(([label, val]) => (
                    <button key={label} type="button"
                      onClick={() => setDefuseIndex(val === -1 ? Math.floor(Math.random() * (gameState.deckCount + 1)) : val as number)}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition ${(val !== -1 && defuseIndex === val) ? 'bg-amber-600 border-amber-500 text-white' : 'bg-rose-950/30 border-rose-900/30 hover:bg-rose-900/40 text-rose-200/60'}`}
                    >{label}</button>
                  ))}
                </div>
                <button onClick={() => handleDefuse(defuseIndex)}
                  className="w-full mt-3 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-black font-extrabold py-3 px-6 rounded-xl transition shadow-[0_0_20px_rgba(245,158,11,0.3)] border border-amber-400/20 text-sm tracking-wide">
                  ยืนยันตำแหน่งซ่อน
                </button>
              </div>
            </div>
          )}

          {gameState.phase === 'WAITING_FOR_FAVOR' && gameState.favorTargetId === playerId && (
            <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4">
              <div className="bg-[#160303] border border-purple-700/40 rounded-2xl p-6 w-full max-w-md text-center shadow-[0_0_40px_rgba(147,51,234,0.2)] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-purple-500/60 to-transparent" />
                <h2 className="text-xl font-bold text-purple-300 mb-2">🎴 {gameState.players[gameState.favorRequesterId]?.name} ขอไพ่ 1 ใบ</h2>
                <p className="text-sm text-rose-200/60 mb-4">เลือกไพ่จากมือของคุณ 1 ใบเพื่อมอบให้</p>
                <div className="flex flex-wrap justify-center gap-2 max-h-60 overflow-y-auto custom-scrollbar">
                  {me.hand.map((c: any) => (
                    <button key={c.id} onClick={() => handleGiveFavor(c.id)}
                      className="bg-rose-950/30 hover:bg-rose-900/50 border border-rose-900/40 hover:border-rose-700/50 px-3 py-2 rounded-lg text-xs text-rose-200/80 font-bold transition">
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {gameState.phase === 'WAITING_FOR_NOPE' &&
           gameState.pendingAction?.cardPlayed.type === 'SEE_THE_FUTURE' &&
           gameState.pendingAction?.playerId === playerId &&
           gameState.futureCards && (
            <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4">
              <div className="bg-[#160303] border border-pink-700/40 rounded-2xl p-6 w-full max-w-sm text-center shadow-[0_0_40px_rgba(236,72,153,0.2)] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-pink-500/60 to-transparent" />
                <h2 className="text-xl font-bold text-pink-300 mb-2">🔮 แอบดูอนาคต</h2>
                <p className="text-xs text-rose-200/50 mb-5 font-medium">ไพ่ 3 ใบแรกของกองจั่ว (ใบแรกจะถูกจั่วก่อน)</p>
                <div className="flex justify-center gap-3 mb-5">
                  {gameState.futureCards.map((card: any, idx: number) => {
                    const imgMap: Record<string,string> = { EXPLODING_KITTEN:'/ek-cards/exploding-kitten.webp',DEFUSE:'/ek-cards/defuse.webp',SEE_THE_FUTURE:'/ek-cards/see-the-future.webp',SHUFFLE:'/ek-cards/shuffle.webp',SKIP:'/ek-cards/skip.webp',NOPE:'/ek-cards/nope.webp',ATTACK:'/ek-cards/attack.webp',FAVOR:'/ek-cards/favor.webp',CAT_1:'/ek-cards/cat-watermelon.webp',CAT_2:'/ek-cards/cat-taco.webp',CAT_3:'/ek-cards/cat-beard.webp',CAT_4:'/ek-cards/cat-potato.webp',CAT_5:'/ek-cards/cat-rainbow.webp' };
                    return (
                      <div key={card.id} className="flex flex-col items-center gap-1.5 w-20">
                        <span className="text-[10px] text-pink-400 font-bold font-mono">ใบที่ {idx + 1}</span>
                        <div className="w-20 h-28 bg-rose-950/30 border border-rose-900/30 rounded-lg flex flex-col p-1 overflow-hidden relative">
                          <span className="text-[5px] font-extrabold px-0.5 rounded uppercase bg-rose-950/60 text-rose-300/60 border border-rose-900/30 self-start mb-0.5 leading-none">{card.type.replace(/_/g,' ')}</span>
                          <div className="w-full flex-1 rounded overflow-hidden border border-rose-900/20 relative"><Image src={imgMap[card.type]||'/exploding-kittens-icon.webp'} alt={card.name} fill sizes="(max-width: 768px) 80px, 120px" className="object-cover" /></div>
                          <div className="w-full text-center font-bold text-[8px] text-rose-200/60 mt-1 leading-tight">{card.name}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[10px] text-rose-300/30 italic">หน้าต่างจะปิดอัตโนมัติเมื่อหมดเวลา Nope</p>
              </div>
            </div>
          )}

        </div>
      )}
      {showGallery && <EKGallery onClose={() => setShowGallery(false)} />}

      {activeReactions[playerId] && (
        <div className="fixed bottom-36 left-1/2 -translate-x-1/2 text-4xl animate-bounce pointer-events-none z-50 drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)]">
          {activeReactions[playerId]}
        </div>
      )}

      {!isConnected && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
          <div className="glass-panel border-rose-500/30 rounded-3xl p-8 max-w-sm flex flex-col items-center gap-4 shadow-2xl relative overflow-hidden bg-slate-900/90 text-slate-200">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-rose-500 to-transparent" />
            <div className="w-16 h-16 rounded-full border border-rose-500/20 bg-rose-950/20 flex items-center justify-center mb-2 animate-bounce">
              <span className="text-3xl">⚠️</span>
            </div>
            <h3 className="text-lg font-bold text-white">การเชื่อมต่อขาดหาย</h3>
            <p className="text-xs text-rose-300/60 leading-relaxed max-w-[240px]">
              สัญญาณอินเทอร์เน็ตหลุดชั่วคราว กำลังพยายามเชื่อมต่อห้องเล่นเกมใหม่อีกครั้ง...
            </p>
            <div className="w-8 h-8 rounded-full border-2 border-rose-500/20 border-t-rose-500 animate-spin mt-2"></div>
          </div>
        </div>
      )}
    </div>
  );
}
