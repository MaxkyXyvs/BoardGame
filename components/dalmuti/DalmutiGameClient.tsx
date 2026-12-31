'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '../../utils/socket';
import { DalmutiGameState, DalmutiPlayer } from './types';
import CardHand from './CardHand';
import PlayArea from './PlayArea';
import HierarchyBanner from './HierarchyBanner';
import TaxationModal from './TaxationModal';

import DalmutiGallery from './DalmutiGallery';
import { sounds } from '../../utils/sounds';

export default function DalmutiGameClient({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [gameState, setGameState] = useState<DalmutiGameState | null>(null);
  const [playerId, setPlayerId] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  // Ref for instant synchronous lock — prevents React async setState race condition
  const isSubmittingRef = React.useRef(false);

  // Helper: lock with auto-recovery after 5s if no server response.
  // Returns true if lock was acquired, false if already locked.
  const lockWithTimeout = (): boolean => {
    if (isSubmittingRef.current) return false; // Already locked
    isSubmittingRef.current = true;
    if (submitTimeoutRef.current) clearTimeout(submitTimeoutRef.current);
    setIsSubmitting(true);
    submitTimeoutRef.current = setTimeout(() => {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      setOptimisticRemovedIds([]);
      submitTimeoutRef.current = null;
    }, 5000);
    return true;
  };
  // Optimistic UI: track cards that were played but not yet confirmed by server
  const [optimisticRemovedIds, setOptimisticRemovedIds] = useState<string[]>([]);
  const [showGallery, setShowGallery] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const prevStateRef = React.useRef<any>(null);

  useEffect(() => {
    if (!gameState) return;

    if (prevStateRef.current) {
      const prev = prevStateRef.current;

      // 1. Play cardDraw sound if transitioning to PLAYING or TAXATION (game start / round start deal)
      if ((gameState.phase === 'PLAYING' || gameState.phase === 'TAXATION') && 
          (prev.phase === 'LOBBY' || prev.phase === 'GAME_OVER')) {
        sounds.play('cardDraw');
      }

      // 2. Play cardPlay sound if hand count decreases during the PLAYING phase
      if (gameState.phase === 'PLAYING' && prev.phase === 'PLAYING') {
        const getHandSum = (state: any) => {
          return Object.values(state.players).reduce((sum: number, p: any) => {
            return sum + (p.hand?.length || p.handCount || 0);
          }, 0);
        };

        const prevSum = getHandSum(prev);
        const currentSum = getHandSum(gameState);

        if (currentSum < prevSum) {
          sounds.play('cardPlay');
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([20, 30, 20]); // success double tap haptics
          }
        }
      }

      // 3. New log triggered sounds & haptics
      if (gameState.logs.length > prev.logs.length) {
        const newLogs = gameState.logs.slice(prev.logs.length);
        for (const lastLog of newLogs) {
          if (!lastLog) continue;
          // Revolution sound + heavy shaking haptic
          if (lastLog.includes('ปฏิวัติ') || lastLog.includes('กบฏ')) {
            sounds.play('revolution');
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate([150, 100, 150, 100, 300]);
            }
          }
          // Whip crack sound + sharp snap haptic
          if (lastLog.includes('ปีออน') || lastLog.includes('ทาส') || lastLog.includes('Peon') || lastLog.includes('peon')) {
            sounds.play('whip');
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate([30, 80, 40]);
            }
          }
        }
      }

      // 4. Coin sound when entering TAXATION phase + coin drop haptic
      if (gameState.phase === 'TAXATION' && prev.phase !== 'TAXATION') {
        sounds.play('coin');
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([40, 40, 40]);
        }
      }

      // 5. RankUp sound when a new round starts (roundNum increases) + celebratory haptic
      if (gameState.roundNum > prev.roundNum && gameState.roundNum > 1) {
        sounds.play('rankUp');
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([100, 50, 100, 50, 150]);
        }
      }

      // 6. Turn active vibration alert
      const prevIsMyTurn = prev.phase === 'PLAYING' && prev.playerOrder[prev.currentPlayerIndex] === playerId && !prev.players[playerId]?.hasFinishedRound;
      const currentIsMyTurn = gameState.phase === 'PLAYING' && gameState.playerOrder[gameState.currentPlayerIndex] === playerId && !gameState.players[playerId]?.hasFinishedRound;
      
      if (currentIsMyTurn && !prevIsMyTurn) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([80, 50, 80]); // turn alert vibration pulse
        }
      }

      // 7. Game Over match completion victory vibration pattern
      if (gameState.phase === 'GAME_OVER' && prev.phase !== 'GAME_OVER') {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([100, 50, 100, 50, 100, 50, 250]);
        }
      }
    }

    prevStateRef.current = gameState;
  }, [gameState, playerId]);


  useEffect(() => {
    const savedName = localStorage.getItem(`nickname_${roomId}`);
    const socket = getSocket();
    setPlayerId(socket.id || '');
    setIsConnected(socket.connected);

    socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นดัลมูตี้' });

    const handleConnect = () => {
      setIsConnected(true);
      setPlayerId(socket.id || '');
      socket.emit('join_room', { roomId, name: savedName || 'ผู้เล่นดัลมูตี้' });
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    sounds.play('dalmutiBGM');

    socket.on('room_update', (state: DalmutiGameState) => {
      setGameState(state);
      setPlayerId(socket.id || '');
      isSubmittingRef.current = false; // Unlock ref first (synchronous)
      setIsSubmitting(false);
      setOptimisticRemovedIds([]);
      if (submitTimeoutRef.current) {
        clearTimeout(submitTimeoutRef.current);
        submitTimeoutRef.current = null;
      }
    });

    // Server rejected play — restore optimistic cards and unlock
    const handlePlayRejected = () => {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      setOptimisticRemovedIds([]);
      setSelectedCardIds([]);
      if (submitTimeoutRef.current) {
        clearTimeout(submitTimeoutRef.current);
        submitTimeoutRef.current = null;
      }
    };
    socket.on('dalmuti_play_rejected', handlePlayRejected);

    socket.on('join_error', (msg: string) => {
      alert(msg);
      router.push('/');
    });

    socket.on('game_error', (msg: string) => {
      alert(msg);
    });

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('room_update');
      socket.off('dalmuti_play_rejected', handlePlayRejected);
      socket.off('join_error');
      socket.off('game_error');
      sounds.stop('dalmutiBGM');
    };
  }, [roomId, router]);

  if (!gameState) {
    return <div className="flex items-center justify-center h-screen bg-[#0f0a00] text-[#f0c040]">กำลังโหลดข้อมูลห้อง...</div>;
  }

  const isHost = gameState.hostId === playerId;
  const me = gameState.players[playerId];

  // --- Actions ---
  const handleStartGame = () => {
    getSocket().emit('start_game', { roomId });
  };

  const handlePlayCards = () => {
    if (selectedCardIds.length > 0) {
      const locked = lockWithTimeout();
      if (!locked) return; // Already submitting — block double-tap
      // Optimistic UI: instantly hide the played cards from hand
      setOptimisticRemovedIds(selectedCardIds);
      getSocket().emit('dalmuti_play_cards', { roomId, cardIds: selectedCardIds });
      setSelectedCardIds([]);
    }
  };

  const handlePass = () => {
    const locked = lockWithTimeout();
    if (!locked) return;
    getSocket().emit('dalmuti_pass', { roomId });
    setSelectedCardIds([]);
  };

  const copyRoomId = () => {
    navigator.clipboard?.writeText(roomId).catch(() => {});
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const renderLobby = () => {
    const playersList = Object.values(gameState.players);
    return (
      <div className="flex flex-col items-center max-w-lg mx-auto w-full gap-6">
        <div className="text-center w-full bg-[#1a1200] border border-[#f0c040]/30 p-6 rounded-2xl shadow-[0_0_30px_-5px_rgba(240,192,64,0.15)] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none transition-all duration-300 opacity-20" style={{ background: 'radial-gradient(circle, rgba(240,192,64,0.4) 0%, rgba(240,192,64,0) 70%)' }}></div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#f0c040] mb-2 tracking-wide sm:tracking-widest font-serif leading-tight text-center">THE GREAT DALMUTI</h1>
          <p className="text-sm text-[#f0c040]/70 mb-6">สร้างสังคมแห่งชนชั้นของคุณ</p>
          
          <button
            onClick={() => {
              setShowGallery(true);
            }}
            className="mb-6 px-4 py-2 rounded-lg bg-[#2a1d00] border border-[#f0c040]/30 hover:border-[#f0c040]/60 hover:bg-[#3a2800] text-[#f0c040] font-bold text-xs transition-all flex items-center gap-2 shadow-md mx-auto"
          >
            👑 คู่มือไพ่ (Card Gallery)
          </button>
          
          <div className="bg-[#0f0a00] border border-[#f0c040]/20 rounded-xl p-4 flex flex-col items-center">
            <span className="text-xs text-[#f0c040]/50 mb-1">รหัสห้อง (6 หลัก)</span>
            <div className="flex items-center gap-3">
              <span className="text-4xl font-mono font-bold text-white tracking-widest">{roomId}</span>
              <button 
                onClick={copyRoomId}
                className="bg-[#2a1d00] hover:bg-[#3a2800] border border-[#f0c040]/30 text-[#f0c040] px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1"
              >
                {isCopied ? '✓ คัดลอกแล้ว' : '📋 คัดลอก'}
              </button>
            </div>
          </div>
        </div>


        <div className="w-full bg-[#1a1200]/80 border border-[#f0c040]/20 rounded-2xl p-5">
          {/* Social Seating Rules Reminder */}
          <div className="mb-5 bg-[#2a1d00] border border-amber-600/30 rounded-xl p-3.5 text-xs text-amber-200/90 shadow-inner">
            <h3 className="font-extrabold text-sm text-[#f0c040] mb-2 flex items-center gap-1.5 justify-center border-b border-amber-600/20 pb-1">
              📜 กฎข้อบังคับทางชนชั้นของดัลมูตี้ (Social Rules)
            </h3>
            <ul className="space-y-2 list-disc list-inside text-left">
              <li>
                <span className="font-bold text-white">🪑 ลุกย้ายที่นั่ง:</span> เมื่อจบรอบ ทุกคนต้องย้ายเก้าอี้ไปนั่งเรียงลำดับใหม่ในชีวิตจริง (กษัตริย์ได้เก้าอี้นุ่มสบาย, Peon นั่งพื้นหรือเก้าอี้ไม้แข็งๆ)
              </li>
              <li>
                <span className="font-bold text-white">👑 บัญชาการกษัตริย์:</span> Greater Dalmuti มีสิทธิ์ขาดในการสั่ง Peons ทำภารกิจขำขันในชีวิตจริง เช่น รินน้ำ เสิร์ฟเบียร์ หรือบีบนวด
              </li>
            </ul>
          </div>

          <div className="flex justify-between items-center mb-4 border-b border-[#f0c040]/10 pb-2">
            <h2 className="text-[#f0c040] font-bold text-sm">ผู้เล่นที่รออยู่</h2>
            <span className="text-xs font-mono text-[#f0c040]/60 bg-[#2a1d00] px-2 py-0.5 rounded-full border border-[#f0c040]/20">
              {playersList.length} / 8
            </span>
          </div>
          
          <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto">
            {playersList.map(p => (
              <div key={p.id} className="flex justify-between items-center bg-[#0f0a00] border border-[#f0c040]/10 rounded-xl p-3">
                <span className={`text-sm font-bold flex items-center gap-1.5 ${p.id === playerId ? 'text-[#f0c040]' : 'text-white'}`}>
                  <span>{p.name}</span>
                </span>
                {p.id === gameState.hostId ? (
                  <span className="text-[10px] bg-[#f0c040]/20 text-[#f0c040] border border-[#f0c040]/30 px-2 py-0.5 rounded">
                    👑 หัวหน้าห้อง
                  </span>
                ) : (
                  isHost && (
                    <button
                      onClick={() => getSocket().emit('kick_player', { roomId, playerId: p.id })}
                      className="text-[10px] text-red-400 hover:text-red-300 bg-red-950/20 border border-red-900/30 px-2.5 py-1 rounded transition font-bold"
                    >
                      เตะ
                    </button>
                  )
                )}
              </div>
            ))}
          </div>

          {isHost ? (
            <div className="flex flex-col gap-2 mt-6">
              <button
                onClick={() => getSocket().emit('add_bot', { roomId })}
                disabled={playersList.length >= 8}
                className="w-full bg-[#2a1d00] hover:bg-[#3a2800] border border-[#f0c040]/30 hover:border-[#f0c040]/60 text-[#f0c040] font-bold text-sm py-3.5 rounded-xl transition flex items-center justify-center gap-1.5 shadow-md"
              >
                🤖 เพิ่มบอททดสอบ
              </button>
              <button 
                onClick={handleStartGame}
                disabled={playersList.length < 4}
                className="w-full bg-[#f0c040] hover:bg-[#e0b030] disabled:bg-[#f0c040]/20 disabled:text-[#f0c040]/40 text-[#0f0a00] font-bold text-sm py-4 rounded-xl transition shadow-[0_0_20px_-5px_rgba(240,192,64,0.5)] disabled:shadow-none"
              >
                เริ่มเกม (ต้องการผู้เล่น 4-8 คน)
              </button>
            </div>
          ) : (
            <div className="w-full mt-6 bg-[#0f0a00] border border-[#f0c040]/20 text-[#f0c040]/60 text-center text-xs py-4 rounded-xl">
              รอหัวหน้าห้องเริ่มเกม...
            </div>
          )}
        </div>
      </div>
    );
  };

  const isMyTurn = gameState?.phase === 'PLAYING' && gameState.playerOrder[gameState.currentPlayerIndex] === playerId && !me?.hasFinishedRound;

  return (
    <div className="text-slate-200 font-sans flex flex-col relative selection:bg-[#f0c040]/30"
      style={{
        width: '100dvw',
        height: '100dvh',
        overflow: gameState.phase === 'LOBBY' ? 'auto' : 'hidden',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        /* Full-screen radial gradient — gold glow center fading to near-black */
        background: 'radial-gradient(ellipse 80% 60% at 50% 40%, #1e1000 0%, #0d0700 50%, #050300 100%)',
      }}
    >

      
      {gameState.phase === 'LOBBY' ? (
        <div className="flex-1 flex flex-col items-center justify-start p-4 pt-8">
          {renderLobby()}
        </div>
      ) : (
        <div className="flex flex-col w-full h-full relative gap-[4px] p-[6px] pb-0 lg:gap-3 lg:p-3 lg:pb-0">

          {/* ── TOP: Round + Hierarchy banner ── */}
          <div className="shrink-0">
            <HierarchyBanner
              gameState={gameState}
              playerId={playerId}
            />
          </div>



          {/* ── MIDDLE: Play Area ── */}
          <div className="flex-1 flex flex-row gap-2 min-h-0">
            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              <PlayArea
                gameState={gameState}
                playerId={playerId}
                isMyTurn={isMyTurn}
                selectedCount={selectedCardIds.length}
                onPass={handlePass}
                onPlay={handlePlayCards}
                isSubmitting={isSubmitting}
                onShowGallery={() => setShowGallery(true)}
              />
            </div>
          </div>

          {/* ── BOTTOM: Player hand — no background, cards float on game bg ── */}
          <div className="shrink-0 dalmuti-hand-container" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
            <CardHand
              hand={(me?.hand || []).filter(c => !optimisticRemovedIds.includes(c.id))}
              selectedIds={selectedCardIds}
              onToggleSelect={(id) => {
                const hand = (me?.hand || []).filter(c => !optimisticRemovedIds.includes(c.id));
                const tappedCard = hand.find(c => c.id === id);
                if (!tappedCard) return;

                const JESTER_RANK = 13;
                const tappedRank = tappedCard.rank;

                setSelectedCardIds(prev => {
                  // --- Case 1: Tapping an already-selected card → deselect just that one ---
                  if (prev.includes(id)) {
                    return prev.filter(x => x !== id);
                  }

                  // --- Case 2: Tapping a Jester → just toggle it in/out, no auto-select ---
                  if (tappedRank === JESTER_RANK) {
                    return [...prev, id];
                  }

                  // --- Case 3: Tapping a normal card ---
                  // 3a. Auto-select ALL cards of the same rank from the hand
                  const sameRankIds = hand
                    .filter(c => c.rank === tappedRank)
                    .map(c => c.id);

                  // 3b. Keep Jesters that were already selected
                  const keepJesterIds = prev.filter(selId => {
                    const c = hand.find(x => x.id === selId);
                    return c && c.rank === JESTER_RANK;
                  });

                  // 3c. Drop any previously selected non-Jester cards of a different rank
                  return [...new Set([...keepJesterIds, ...sameRankIds])];
                });
              }}
            />
          </div>



          {/* Modals */}
          {gameState.phase === 'TAXATION' && (
            <TaxationModal gameState={gameState} playerId={playerId} />
          )}

          {gameState.phase === 'GAME_OVER' && (
            <div className="fixed inset-0 z-50 bg-[#0f0a00]/95 backdrop-blur-md overflow-y-auto">
              <div className="min-h-full flex items-center justify-center p-4 py-8">
              <div className="bg-[#1a1200] border-2 border-[#f0c040]/50 p-6 rounded-3xl max-w-lg w-full shadow-[0_0_80px_-10px_rgba(240,192,64,0.4)] text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#f0c040] to-transparent animate-pulse" />
                
                <span className="text-5xl mb-3 block">🏆</span>
                <h1 className="text-2xl font-black text-[#f0c040] mb-1 tracking-wider font-serif">สิ้นสุดแมตช์การแข่งขัน</h1>
                <p className="text-xs text-[#f0c040]/70 mb-4 font-mono uppercase">Match Results & Standings</p>
                
                {/* Standings List — no max-h cap, let the outer scroll handle it */}
                <div className="flex flex-col gap-2 my-4">
                  {Object.values(gameState.players)
                    .sort((a, b) => b.score - a.score)
                    .map((p, index) => {
                      const isAbsoluteWinner = index === 0;
                      return (
                        <div 
                          key={p.id} 
                          className={`
                            flex items-center justify-between p-3 rounded-2xl border transition-all duration-300
                            ${isAbsoluteWinner 
                              ? 'bg-amber-400/10 border-amber-400/40 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.1)]' 
                              : 'bg-[#0f0a00]/80 border-[#f0c040]/10 text-slate-300'}
                          `}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-sm font-mono border
                              ${isAbsoluteWinner 
                                ? 'bg-amber-400 border-amber-300 text-[#0f0a00]' 
                                : 'bg-[#1a1200] border-[#f0c040]/20 text-[#f0c040]'}
                            `}>
                              {index + 1}
                            </span>
                            <div className="text-left">
                              <span className="font-bold block text-sm">{p.name} {isAbsoluteWinner && '👑'}</span>
                              <span className="text-[10px] text-slate-400/80 uppercase tracking-widest">{p.position || 'NEUTRAL'}</span>
                            </div>
                          </div>
                          
                          <div className="text-right">
                            <span className="font-mono text-lg font-black">{p.score}</span>
                            <span className="text-[10px] text-slate-400/60 block">คะแนน</span>
                          </div>
                        </div>
                      );
                    })}
                </div>

                {isHost ? (
                  <button 
                    onClick={() => {
                      sounds.play('click');
                      getSocket().emit('reset_game', { roomId });
                    }}
                    className="w-full bg-[#f0c040] hover:bg-[#e0b030] text-[#0f0a00] font-black text-sm py-4 rounded-xl transition shadow-[0_0_25px_rgba(240,192,64,0.3)] mt-2 uppercase tracking-widest"
                  >
                    เล่นแมตช์ใหม่ (Restart Match)
                  </button>
                ) : (
                  <div className="w-full bg-[#0f0a00] border border-[#f0c040]/20 text-[#f0c040]/60 text-center text-xs py-4 rounded-xl mt-2">
                    รอหัวหน้าห้องเริ่มแมตช์ใหม่...
                  </div>
                )}
              </div>
              </div>
            </div>
          )}
        </div>
      )}

      {showGallery && <DalmutiGallery onClose={() => setShowGallery(false)} />}

      {!isConnected && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
          <div className="glass-panel border-[#f0c040]/30 rounded-3xl p-8 max-w-sm flex flex-col items-center gap-4 shadow-2xl relative overflow-hidden bg-slate-900/90 text-slate-200">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#f0c040] to-transparent" />
            <div className="w-16 h-16 rounded-full border border-[#f0c040]/20 bg-[#2a1d00]/25 flex items-center justify-center mb-2 animate-bounce">
              <span className="text-3xl">⚠️</span>
            </div>
            <h3 className="text-lg font-bold text-white">การเชื่อมต่อขาดหาย</h3>
            <p className="text-xs text-slate-400 leading-relaxed max-w-[240px]">
              สัญญาณอินเทอร์เน็ตหลุดชั่วคราว กำลังพยายามเชื่อมต่อห้องเล่นเกมใหม่อีกครั้ง...
            </p>
            <div className="w-8 h-8 rounded-full border-2 border-[#f0c040]/20 border-t-[#f0c040] animate-spin mt-2"></div>
          </div>
        </div>
      )}
    </div>
  );
}
