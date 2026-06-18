'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '../../utils/socket';
import { TienLenGameState, Card } from './types';
import CardHand from './CardHand';
import PlayArea from './PlayArea';
import BombButton from './BombButton';
import ScoreBoard from './ScoreBoard';
import GameLog from './GameLog';
import { sounds } from '../../utils/sounds';
import confetti from 'canvas-confetti';

interface TienLenGameClientProps {
  roomId: string;
}

export default function TienLenGameClient({ roomId }: TienLenGameClientProps) {
  const router = useRouter();
  const [gameState, setGameState] = useState<TienLenGameState | null>(null);
  const [playerId, setPlayerId] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(true);
  const [activeReactions, setActiveReactions] = useState<Record<string, string>>({});
  
  // Drawer states
  const [showLogDrawer, setShowLogDrawer] = useState(false);
  const [showScoreDrawer, setShowScoreDrawer] = useState(false);

  const prevStateRef = useRef<any>(null);

  // Play sounds and haptics when state updates
  useEffect(() => {
    if (!gameState) return;

    if (prevStateRef.current) {
      const prev = prevStateRef.current;

      // 1. Play cardDraw when game starts
      if (gameState.phase === 'PLAYING' && (prev.phase === 'LOBBY' || prev.phase === 'GAME_OVER')) {
        sounds.play('cardDraw');
        setShowLogDrawer(false);
        setShowScoreDrawer(false);
      }

      // 2. Play cardPlay when card is played
      if (gameState.phase === 'PLAYING' && prev.phase === 'PLAYING') {
        const getHandSum = (state: any) => {
          return Object.values(state.players).reduce((sum: number, p: any) => {
            return sum + (p.hand?.length || p.handCount || 0);
          }, 0);
        };
        if (getHandSum(gameState) < getHandSum(prev)) {
          sounds.play('cardPlay');
        }
      }

      // 3. Play explosion sound if bomb log occurs
      if (gameState.logs.length > prev.logs.length) {
        const latestLogs = gameState.logs.slice(prev.logs.length);
        for (const log of latestLogs) {
          if (log.includes('💥') || log.includes('ระเบิด') || log.includes('ตัดไพ่')) {
            sounds.play('explosion');
            // Heavy explosion screen shake haptics
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate([200, 100, 200]);
            }
          }
        }
      }

      // 4. Play confetti on game over winner
      if (gameState.phase === 'GAME_OVER' && prev.phase === 'PLAYING') {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
        });
      }

      // 5. Turn active vibration alert
      const prevIsMyTurn = prev.phase === 'PLAYING' && prev.playerOrder[prev.currentPlayerIndex] === playerId;
      const currentIsMyTurn = gameState.phase === 'PLAYING' && gameState.playerOrder[gameState.currentPlayerIndex] === playerId;
      if (currentIsMyTurn && !prevIsMyTurn) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([60, 40, 60]);
        }
      }
    }

    prevStateRef.current = gameState;
  }, [gameState, playerId]);

  // Handle socket connections
  useEffect(() => {
    const savedName = localStorage.getItem(`nickname_${roomId}`);
    const socket = getSocket();
    setPlayerId(socket.id || '');
    setIsConnected(socket.connected);

    socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นสิบสาม' });

    const handleConnect = () => {
      setIsConnected(true);
      setPlayerId(socket.id || '');
      socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นสิบสาม' });
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    sounds.play('dalmutiBGM');

    socket.on('room_update', (state: TienLenGameState) => {
      setGameState(state);
      setPlayerId(socket.id || '');
    });

    socket.on('join_error', (msg: string) => {
      alert(msg);
      router.push('/');
    });

    socket.on('game_error', (msg: string) => {
      alert(`⚠️ ${msg}`);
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

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('room_update');
      socket.off('join_error');
      socket.off('game_error');
      socket.off('player_reaction', handleReaction);
      sounds.stop('dalmutiBGM');
    };
  }, [roomId, router]);

  if (!gameState) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#051c11] text-[#34d399] font-bold">
        กำลังโหลดข้อมูลโต๊ะเล่นไพ่...
      </div>
    );
  }

  const isHost = gameState.hostId === playerId;
  const me = gameState.players[playerId];
  const isMyTurn = gameState.phase === 'PLAYING' && gameState.playerOrder[gameState.currentPlayerIndex] === playerId;

  // Selected card objects
  const selectedCards: Card[] = [];
  if (me && me.hand) {
    for (const cid of selectedCardIds) {
      const card = me.hand.find(c => c.id === cid);
      if (card) selectedCards.push(card);
    }
  }

  // --- Circular Seat Positioning ---
  const numPlayers = gameState.playerOrder.length;
  const myIdx = gameState.playerOrder.indexOf(playerId);

  let rightPlayerId: string | null = null;
  let topPlayerId: string | null = null;
  let leftPlayerId: string | null = null;

  if (myIdx !== -1) {
    if (numPlayers === 4) {
      rightPlayerId = gameState.playerOrder[(myIdx + 1) % 4];
      topPlayerId = gameState.playerOrder[(myIdx + 2) % 4];
      leftPlayerId = gameState.playerOrder[(myIdx + 3) % 4];
    } else if (numPlayers === 3) {
      rightPlayerId = gameState.playerOrder[(myIdx + 1) % 3];
      leftPlayerId = gameState.playerOrder[(myIdx + 2) % 3];
    } else if (numPlayers === 2) {
      topPlayerId = gameState.playerOrder[(myIdx + 1) % 2];
    }
  }

  // --- Handlers ---
  const handleToggleSelect = (cardId: string) => {
    setSelectedCardIds(prev =>
      prev.includes(cardId) ? prev.filter(id => id !== cardId) : [...prev, cardId]
    );
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomId);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleStartGame = () => {
    getSocket().emit('start_game', { roomId });
  };

  const handleAddBot = () => {
    getSocket().emit('add_bot', { roomId });
  };

  const handleResetGame = () => {
    getSocket().emit('reset_game', { roomId });
  };

  const handlePlayCards = () => {
    if (selectedCardIds.length === 0) return;
    getSocket().emit('tienlen_play_cards', { roomId, cardIds: selectedCardIds });
    setSelectedCardIds([]);
  };

  const handlePass = () => {
    getSocket().emit('tienlen_pass', { roomId });
    setSelectedCardIds([]);
  };

  const handleCut = () => {
    if (selectedCardIds.length === 0) return;
    getSocket().emit('tienlen_cut', { roomId, cardIds: selectedCardIds });
    setSelectedCardIds([]);
  };

  const handleKickPlayer = (pid: string) => {
    getSocket().emit('kick_player', { roomId, playerId: pid });
  };

  const renderOpponentSeat = (opponentId: string | null, positionClass: string) => {
    if (!opponentId) return null;
    const opponent = gameState.players[opponentId];
    if (!opponent) return null;

    const isOpponentTurn = gameState.phase === 'PLAYING' && gameState.playerOrder[gameState.currentPlayerIndex] === opponentId;
    const hasPassed = gameState.passedPlayers.includes(opponentId);
    const cardCount = opponent.handCount || opponent.hand?.length || 0;

    return (
      <div className={`absolute ${positionClass} flex flex-col items-center gap-1 z-20`}>
        {/* Profile Circle */}
        <div className={`
          relative rounded-full flex items-center justify-center font-bold select-none border-2 transition-all duration-300 shadow-lg
          ${isOpponentTurn
            ? 'bg-emerald-950/80 border-emerald-400 ring-2 ring-emerald-400/25 shadow-[0_0_14px_rgba(52,211,153,0.45)] animate-pulse'
            : 'bg-black/50 border-[#10b981]/20 text-slate-300'
          }
        `}
          style={{ width: 'clamp(40px,8.5vw,52px)', height: 'clamp(40px,8.5vw,52px)', fontSize: 'clamp(12px,2.5vw,16px)' }}
        >
          {opponentId.startsWith('bot_') ? '🤖' : opponent.name.charAt(0).toUpperCase()}

          {activeReactions[opponentId] && (
            <div className="absolute -top-7 left-1/2 -translate-x-1/2 text-2xl animate-bounce pointer-events-none z-30 drop-shadow-[0_4px_6px_rgba(0,0,0,0.4)]">
              {activeReactions[opponentId]}
            </div>
          )}

          {!opponent.isConnected && (
            <div className="absolute inset-0 rounded-full bg-red-950/80 flex items-center justify-center text-[8px] font-black text-red-400 uppercase">หลุด</div>
          )}
          {hasPassed && (
            <div className="absolute inset-0 rounded-full bg-black/65 flex items-center justify-center text-[9px] font-black text-slate-400 uppercase tracking-wide">ผ่าน</div>
          )}
          {gameState.phase === 'PLAYING' && (
            <div className="absolute -bottom-1 -right-1 bg-emerald-950 border border-emerald-600/50 text-emerald-300 text-[9px] font-black rounded-full flex items-center justify-center font-mono shadow-sm"
              style={{ width: 'clamp(16px,3.5vw,20px)', height: 'clamp(16px,3.5vw,20px)' }}>
              {cardCount}
            </div>
          )}
        </div>

        {/* Name & chip card */}
        <div className="bg-black/45 backdrop-blur-sm px-2 py-0.5 rounded-lg border border-[#10b981]/10 flex flex-col items-center text-center shadow-md select-none"
          style={{ maxWidth: 'clamp(60px,14vw,80px)' }}>
          <span className="font-bold truncate text-slate-200 w-full leading-tight" style={{ fontSize: 'clamp(8px,1.7vw,10px)' }}>
            {opponent.name}
          </span>
          <span className="text-yellow-400 font-mono leading-none mt-0.5" style={{ fontSize: 'clamp(7px,1.5vw,9px)' }}>
            🪙 {opponent.chipBalance}
          </span>
          {gameState.phase === 'PLAYING' && cardCount === 1 && (
            <span className="bg-red-600 text-white font-extrabold px-1 rounded-sm uppercase tracking-wide mt-0.5 animate-bounce" style={{ fontSize: '7px' }}>
              ใกล้ชนะ!
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="w-full h-full min-h-screen text-slate-100 flex flex-col overflow-hidden relative selection:bg-[#10b981]/35"
      style={{
        width: '100dvw',
        height: '100dvh',
        overflow: 'hidden',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        background: 'radial-gradient(ellipse 80% 60% at 50% 40%, #0c291a 0%, #04150c 55%, #020b06 100%)',
      }}
    >
      {/* Turn active screen border glow */}
      {isMyTurn && (
        <div className="absolute inset-0 pointer-events-none z-45 border-2 border-emerald-400/30 animate-pulse shadow-[inset_0_0_20px_rgba(52,211,153,0.12)] lg:shadow-[inset_0_0_40px_rgba(52,211,153,0.22)]" />
      )}

      {/* 1. Header Bar */}
      <div className="flex justify-between items-center z-10 border-b border-[#10b981]/15 px-3 pt-2 pb-2 shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push('/')}
            className="text-[10px] lg:text-xs px-3 py-1.5 rounded-lg bg-black/40 border border-[#10b981]/20 hover:border-[#10b981]/40 font-bold text-emerald-200/60 transition"
          >
            🚪 ออก
          </button>
          <span className="text-xs lg:text-sm font-black font-mono tracking-widest text-[#34d399] uppercase select-none hidden sm:block">
            เตี๊ยนเลน
          </span>
        </div>

        {gameState.phase === 'PLAYING' && (
          <div className="flex gap-1.5">
            <button
              onClick={() => { setShowLogDrawer(!showLogDrawer); setShowScoreDrawer(false); }}
              className={`text-[10px] lg:text-xs px-3 py-1.5 rounded-lg border font-bold transition flex items-center gap-1 ${
                showLogDrawer ? 'bg-emerald-700/60 border-emerald-500/50 text-white' : 'bg-black/40 border-[#10b981]/20 text-emerald-300/60 hover:border-[#10b981]/40'
              }`}
            >
              📜 <span className="hidden sm:inline">บันทึก</span>
            </button>
            <button
              onClick={() => { setShowScoreDrawer(!showScoreDrawer); setShowLogDrawer(false); }}
              className={`text-[10px] lg:text-xs px-3 py-1.5 rounded-lg border font-bold transition flex items-center gap-1 ${
                showScoreDrawer ? 'bg-emerald-700/60 border-emerald-500/50 text-white' : 'bg-black/40 border-[#10b981]/20 text-emerald-300/60 hover:border-[#10b981]/40'
              }`}
            >
              👥 <span className="hidden sm:inline">ผู้เล่น</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-1 bg-black/40 px-2.5 py-1.5 rounded-xl border border-[#10b981]/15">
          <span className="text-[9px] text-emerald-300/40">ห้อง:</span>
          <span className="text-xs font-black font-mono tracking-wider text-yellow-400">{roomId}</span>
          <button onClick={handleCopyCode} className="text-[9px] ml-0.5 bg-[#10b981]/10 hover:bg-[#10b981]/25 text-[#34d399] border border-[#10b981]/20 font-bold px-1 py-0.5 rounded transition">
            {isCopied ? '✓' : 'คัดลอก'}
          </button>
        </div>
      </div>

      {/* Emoji Reaction Bar */}
      <div className="flex justify-center shrink-0 my-1 z-20">
        <div className="flex gap-1 bg-black/45 backdrop-blur-sm border border-[#10b981]/20 rounded-full px-2.5 py-1 z-10">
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

      {/* 2. Main Play Board */}
      {gameState.phase === 'LOBBY' ? (
        <div className="flex-1 flex flex-col lg:flex-row justify-center items-center gap-5 max-w-4xl mx-auto w-full z-10 min-h-0 overflow-y-auto py-3 px-3">
          
          <div className="flex-1 flex flex-col gap-4 w-full">
            <div className="text-center lg:text-left">
              <h2 className="text-2xl lg:text-3xl font-black text-white drop-shadow leading-tight">🀄 ห้องเตรียมสู้ไพ่</h2>
              <p className="text-[10px] lg:text-xs text-emerald-300/40 mt-0.5">เล่นได้ตั้งแต่ 2 ถึง 4 คน</p>
            </div>

            <div className="w-full rounded-2xl bg-black/25 border border-[#10b981]/20 p-4 shadow-xl flex flex-col gap-3">
              <div className="flex justify-between items-center border-b border-[#10b981]/10 pb-2">
                <span className="text-xs font-black text-[#34d399]">ผู้เล่น ({gameState.playerOrder.length}/4)</span>
                {isHost && gameState.playerOrder.length < 4 && (
                  <button onClick={handleAddBot}
                    className="px-2.5 py-1 rounded bg-[#10b981]/10 hover:bg-[#10b981]/25 border border-[#10b981]/20 text-[#34d399] text-[9px] font-bold transition">
                    🤖 เพิ่มบอท
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                {gameState.playerOrder.map((pid) => {
                  const player = gameState.players[pid];
                  if (!player) return null;
                  return (
                    <div key={pid} className="flex justify-between items-center p-2 rounded-xl bg-black/20 border border-[#10b981]/10">
                      <span className="text-xs font-bold flex items-center gap-1.5 text-slate-200">
                        {pid.startsWith('bot_') ? '🤖' : '👤'} {player.name}
                        {gameState.hostId === pid && <span className="text-[8px] bg-yellow-500/20 border border-yellow-500/25 text-yellow-400 font-bold px-1 rounded-sm">โฮสต์</span>}
                        {activeReactions[pid] && <span className="text-lg animate-bounce ml-1">{activeReactions[pid]}</span>}
                      </span>
                      {isHost && pid !== playerId && (
                        <button onClick={() => handleKickPlayer(pid)}
                          className="text-[9px] text-rose-400 hover:text-rose-300 font-medium bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded transition">
                          เตะ
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {isHost ? (
                <button onClick={handleStartGame} disabled={gameState.playerOrder.length < 2}
                  className="w-full mt-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:from-black/30 disabled:to-black/30 disabled:text-emerald-900/50 text-white text-xs font-black rounded-xl tracking-widest transition shadow-[0_0_20px_rgba(52,211,153,0.2)] disabled:shadow-none uppercase">
                  เริ่มเกม ({gameState.playerOrder.length} คน)
                </button>
              ) : (
                <div className="text-center py-2 text-[10px] text-emerald-300/30 font-mono animate-pulse">
                  รอหัวหน้าห้องเริ่มเกม...
                </div>
              )}
            </div>
          </div>

          <div className="w-full lg:w-[340px] bg-black/30 border border-[#10b981]/15 rounded-2xl p-4 shadow-xl flex flex-col gap-2 text-xs text-emerald-200/80 leading-relaxed max-h-72 lg:max-h-none overflow-y-auto custom-scrollbar">
            <h3 className="font-extrabold text-sm text-[#34d399] text-center border-b border-[#10b981]/10 pb-1.5">
              📜 กฎสรุปเตี๊ยนเลน
            </h3>
            <div className="flex flex-col gap-2">
              <div>
                <strong className="text-white">🃏 ลำดับแต้ม (อ่อน→แข็ง):</strong>
                <p className="font-mono text-[10px] text-slate-400">3 &lt; 4 &lt; ... &lt; A &lt; 2 (2 ใหญ่สุด)</p>
              </div>
              <div>
                <strong className="text-white">⚜️ ลำดับดอก (อ่อน→แข็ง):</strong>
                <p className="font-mono text-[10px] text-slate-400">♣ &lt; ♦ &lt; ♥ &lt; ♠</p>
              </div>
              <div className="border-t border-[#10b981]/10 pt-2">
                <strong className="text-white">💥 บอมบ์ตัดไพ่ 2:</strong>
                <ul className="list-disc list-inside text-[10px] space-y-1 text-slate-300 mt-1 pl-1">
                  <li><strong className="text-emerald-400">3 คู่เรียง:</strong> ตัดไพ่ 2 เดี่ยว</li>
                  <li><strong className="text-emerald-400">สี่ตัด:</strong> ตัดไพ่ 2 เดี่ยว หรือ 3 คู่เรียง</li>
                  <li><strong className="text-emerald-400">4 คู่เรียง:</strong> ตัดได้ทุกบอมบ์</li>
                </ul>
              </div>
            </div>
          </div>

        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between relative min-h-0 px-2 pb-0 pt-1">

          <div className="flex-1 w-full max-w-3xl mx-auto relative flex items-center justify-center min-h-0">
            
            {renderOpponentSeat(leftPlayerId, 'left-0 top-1/2 -translate-y-1/2')}

            {renderOpponentSeat(topPlayerId, 'top-1 left-1/2 -translate-x-1/2')}

            {renderOpponentSeat(rightPlayerId, 'right-0 top-1/2 -translate-y-1/2')}

            {/* Pulsing Bot thinking status banner */}
            {(() => {
              const curId = gameState.playerOrder[gameState.currentPlayerIndex];
              const isBot = curId?.startsWith('bot_');
              if (isBot && gameState.phase === 'PLAYING') {
                return (
                  <div className="absolute top-12 left-1/2 -translate-x-1/2 z-20 animate-pulse">
                    <span className="bg-emerald-950/90 border border-emerald-400/30 text-emerald-400 text-xs px-3 py-1.5 rounded-full font-bold shadow-[0_0_15px_rgba(52,211,153,0.2)]">
                      🤖 {gameState.players[curId]?.name || 'บอท'} กำลังคิด...
                    </span>
                  </div>
                );
              }
              return null;
            })()}

            <div className="w-[52%] lg:w-[46%] aspect-[16/8] flex items-center justify-center relative max-w-[340px]">
              <BombButton
                selectedCards={selectedCards}
                pile={gameState.pile}
                hasPassed={me?.passed || false}
                onCut={handleCut}
                isMyTurn={isMyTurn}
              />
              <PlayArea pile={gameState.pile} players={gameState.players} />
            </div>

            {showLogDrawer && (
              <div className="absolute left-0 top-0 bottom-0 w-[240px] lg:w-[280px] z-30 animate-in slide-in-from-left-4 duration-300">
                <GameLog logs={gameState.logs} />
              </div>
            )}

            {showScoreDrawer && (
              <div className="absolute right-0 top-0 bottom-0 w-[240px] lg:w-[280px] z-30 animate-in slide-in-from-right-4 duration-300">
                <ScoreBoard gameState={gameState} myId={playerId} />
              </div>
            )}
          </div>

          {/* Bottom action bar + hand */}
          <div className="shrink-0 flex flex-col gap-1.5 border-t border-[#10b981]/15 pt-2 relative" style={{ paddingBottom: 'env(safe-area-inset-bottom, 8px)' }}>
            
            <div className="flex justify-between items-center px-1">
              <div className="text-[10px] text-emerald-300/50 font-mono flex items-center gap-2">
                <span>เลือก: <strong className="text-[#34d399] font-bold">{selectedCardIds.length}</strong> ใบ</span>
                {selectedCardIds.length > 0 && (
                  <button onClick={() => setSelectedCardIds([])} className="text-rose-400 hover:text-rose-300 font-bold underline cursor-pointer">
                    ล้าง
                  </button>
                )}
              </div>

              <div className="text-[10px] px-2.5 py-0.5 rounded bg-black/40 border border-[#10b981]/15 font-bold font-mono">
                {(() => {
                  const curId = gameState.playerOrder[gameState.currentPlayerIndex];
                  const curPlayer = gameState.players[curId];
                  const isBot = curId?.startsWith('bot_');
                  if (isMyTurn) return <span className="text-emerald-400 animate-pulse">✨ ถึงตาคุณ!</span>;
                  if (isBot && gameState.phase === 'PLAYING') {
                    return <span className="text-yellow-400 animate-pulse">🤖 {curPlayer?.name || 'บอท'} (กำลังคิด...)</span>;
                  }
                  return (
                    <span className="text-emerald-300/40">
                      ตา: {curPlayer?.name || '...'}
                    </span>
                  );
                })()}
              </div>

              <div className="flex gap-1.5">
                <button onClick={handlePass} disabled={!isMyTurn || gameState.pile === null}
                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-black/40 border border-[#10b981]/20 hover:border-[#10b981]/40 disabled:opacity-30 disabled:pointer-events-none text-emerald-200/70 transition min-h-[36px]">
                  ผ่าน
                </button>
                <button onClick={handlePlayCards} disabled={!isMyTurn || selectedCardIds.length === 0}
                  className="px-4 py-1.5 text-xs font-black rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-black/30 disabled:text-emerald-900/40 text-white shadow-[0_0_12px_rgba(52,211,153,0.25)] disabled:shadow-none transition min-h-[36px]">
                  ลงไพ่ ({selectedCardIds.length})
                </button>
              </div>
            </div>

            {/* Card Hand — transparent, no bg container */}
            <div className="tienlen-hand-container relative overflow-hidden">
              {me ? (
                <CardHand
                  hand={me.hand}
                  selectedIds={selectedCardIds}
                  onToggleSelect={handleToggleSelect}
                  isFirstPlay={gameState.isFirstGame && gameState.pile === null && gameState.roundHistory.length === 0}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-emerald-300/30 italic text-xs">
                  กำลังรับชมเกม...
                </div>
              )}
            </div>
          </div>

          {gameState.phase === 'GAME_OVER' && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
              <div className="w-full max-w-sm bg-gradient-to-b from-[#0a1f12] to-[#050f09] border-2 border-emerald-700/40 rounded-2xl p-5 shadow-[0_0_60px_rgba(52,211,153,0.2)] text-center flex flex-col gap-3 items-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />
                <div className="w-14 h-14 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-3xl shadow-lg animate-bounce">🏆</div>
                <div>
                  <h2 className="text-xl font-black text-yellow-400">การแข่งขันสิ้นสุด!</h2>
                  <p className="text-[10px] text-emerald-300/40 mt-0.5">ผู้ชนะ: {gameState.previousWinnerId ? gameState.players[gameState.previousWinnerId]?.name : 'ไม่ระบุ'}</p>
                </div>
                <div className="w-full bg-black/30 border border-emerald-900/30 rounded-xl p-3 flex flex-col gap-1.5">
                  <h4 className="text-[9px] font-black tracking-widest text-[#34d399] uppercase text-left border-b border-emerald-950/60 pb-1">สรุปชิป</h4>
                  {Object.values(gameState.players).map(p => (
                    <div key={p.id} className="flex justify-between items-center text-xs font-mono">
                      <span className="text-slate-300 font-bold truncate max-w-[65%]">{p.name}</span>
                      <span className="text-yellow-400 font-bold">🪙 {p.chipBalance}</span>
                    </div>
                  ))}
                </div>
                {isHost ? (
                  <button onClick={handleResetGame}
                    className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs font-black rounded-xl tracking-wider transition shadow-[0_0_20px_rgba(52,211,153,0.25)] uppercase">
                    เริ่มกระดานถัดไป
                  </button>
                ) : (
                  <span className="text-[10px] text-emerald-300/30 italic animate-pulse">รอหัวหน้าห้องเริ่มใหม่...</span>
                )}
              </div>
            </div>
          )}

        </div>
      )}
      {activeReactions[playerId] && (
        <div className="fixed bottom-36 left-1/2 -translate-x-1/2 text-4xl animate-bounce pointer-events-none z-50 drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)]">
          {activeReactions[playerId]}
        </div>
      )}

      {!isConnected && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
          <div className="glass-panel border-emerald-500/30 rounded-3xl p-8 max-w-sm flex flex-col items-center gap-4 shadow-2xl relative overflow-hidden bg-slate-900/90 text-slate-200">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent" />
            <div className="w-16 h-16 rounded-full border border-emerald-500/20 bg-emerald-950/20 flex items-center justify-center mb-2 animate-bounce">
              <span className="text-3xl">⚠️</span>
            </div>
            <h3 className="text-lg font-bold text-white">การเชื่อมต่อขาดหาย</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-[240px]">
              สัญญาณอินเทอร์เน็ตหลุดชั่วคราว กำลังพยายามเชื่อมต่อห้องเล่นเกมใหม่อีกครั้ง...
            </p>
            <div className="w-8 h-8 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin mt-2"></div>
          </div>
        </div>
      )}
    </div>
  );
}
