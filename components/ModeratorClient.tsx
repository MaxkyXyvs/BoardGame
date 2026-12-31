'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '../utils/socket';
import { GameRoom, Role, Player } from '../types';
import DeckBuilder from './DeckBuilder';
import PlayerGrid from './PlayerGrid';
import GameLog from './GameLog';
import RoleGallery from './RoleGallery';
import { sounds } from '../utils/sounds';

export default function ModeratorClient({ roomId }: { roomId: string }) {
  const router = useRouter();

  const [room, setRoom] = useState<GameRoom | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Role[]>([]);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const roomRef = useRef<GameRoom | null>(null);
  const [discussionTimer, setDiscussionTimer] = useState<number>(0);
  const autoAdvancedPhaseRef = useRef<string | null>(null);
  const discussionEmittedRef = useRef<number>(0);
  const votingEmittedRef = useRef<number>(0);
  const phaseStartTimeRef = useRef<number>(0);
  const [showGallery, setShowGallery] = useState(false);
  const [blindMode, setBlindMode] = useState(true);
  const [modTarget1, setModTarget1] = useState('');
  const [modTarget2, setModTarget2] = useState('');
  const [modFeedback, setModFeedback] = useState<string | null>(null);

  // Sync ref with room state to keep listeners updated without re-running useEffect
  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  // TTS using Web Speech API (works 100% client-side on GitHub Pages)
  const speakThai = useCallback((text: string) => {
    if (!speechEnabled || typeof window === 'undefined') return;

    if ((window as any)._ttsAudio) {
      (window as any)._ttsAudio.pause();
      (window as any)._ttsAudio.currentTime = 0;
    }

    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'th-TH';
        utterance.rate = 0.95;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn('[TTS] SpeechSynthesis error:', err);
      }
    }
  }, [speechEnabled]);

  useEffect(() => {
    const socket = getSocket();

    // Host establishes room subscription
    socket.emit('join_room', { roomId, name: 'ผู้ดำเนินรายการ' });

    socket.on('room_update', (updatedRoom: GameRoom) => {
      const prevRoom = roomRef.current;
      
      // Reset manual targets & feedback if phase index, night count, or room status changes
      if (prevRoom && (
        prevRoom.phaseIndex !== updatedRoom.phaseIndex || 
        prevRoom.nightCount !== updatedRoom.nightCount || 
        prevRoom.status !== updatedRoom.status
      )) {
        setModTarget1('');
        setModTarget2('');
        setModFeedback(null);
      }

      // Automatic Speech Synthesis based on state transition cues
      if (prevRoom) {
        if (prevRoom.status !== updatedRoom.status) {
          if (updatedRoom.status === 'night') {
            sounds.play('nightWind');
            speakThai(`ค่ำคืนที่ ${updatedRoom.nightCount} ได้เริ่มต้นขึ้นแล้ว... ทุกคนกรุณาหลับตาลงด่วน`);
            
            phaseStartTimeRef.current = Date.now() + 5500;

            // Speak the first night phase after 5.5 seconds (allowing close eyes cue to complete)
            const firstPhase = updatedRoom.nightTimeline[0];
            if (firstPhase) {
              setTimeout(() => {
                speakThai(`${firstPhase.nameTh} ตื่นขึ้นมา... ${firstPhase.descriptionTh}`);
              }, 5500);
            }
          } else if (updatedRoom.status === 'day_discussion') {
            sounds.stop('nightWind');
            sounds.play('morningChime');
            setDiscussionTimer(60); // เริ่มนับเวลา 60 วินาที
            
            // Speak morning status
            const logsText = updatedRoom.logs[updatedRoom.logs.length - 1];
            if (logsText) {
              speakThai(logsText);
            }
          } else if (updatedRoom.status === 'day_voting') {
            speakThai('เปิดช่วงเวลาโหวตแขวนคอผู้ต้องสงสัยเรียบร้อยแล้ว กรุณาส่งคะแนนโหวตของคุณ');
          } else if (updatedRoom.status === 'game_over') {
            sounds.stop('nightWind');
            speakThai(`เกมการแข่งขันสิ้นสุดลงแล้ว! ${updatedRoom.winner?.messageTh}`);
          }
        } else if (updatedRoom.status === 'night' && prevRoom.phaseIndex !== updatedRoom.phaseIndex) {
          // Speak current night phase instructions
          phaseStartTimeRef.current = Date.now();
          const currentPhase = updatedRoom.nightTimeline[updatedRoom.phaseIndex];
          if (currentPhase) {
            speakThai(`${currentPhase.nameTh} ตื่นขึ้นมา... ${currentPhase.descriptionTh}`);
          }
        } else if (updatedRoom.status === 'night' && prevRoom.phaseIndex === updatedRoom.phaseIndex) {
          // Fallback logic in case action is slow
        }
      } else {
        // Initial load speech
        speakThai(`ยินดีต้อนรับสู่ระบบผู้ดำเนินรายการห้อง ${roomId}`);
        
        // If room loads directly in night phase, speak the current phase
        if (updatedRoom.status === 'night') {
          phaseStartTimeRef.current = Date.now();
          const currentPhase = updatedRoom.nightTimeline[updatedRoom.phaseIndex];
          if (currentPhase) {
            speakThai(`${currentPhase.nameTh} ตื่นขึ้นมา... ${currentPhase.descriptionTh}`);
          }
        }
      }

      setRoom(updatedRoom);
      setSelectedRoles(updatedRoom.selectedRoles || []);
    });

    socket.on('game_error', (errorMsg: string) => {
      alert(`⚠️ เกิดข้อผิดพลาด: ${errorMsg}`);
    });

    socket.on('night_action_feedback', (feedback: string) => {
      setModFeedback(feedback);
    });

    return () => {
      socket.off('room_update');
      socket.off('game_error');
      socket.off('night_action_feedback');
    };
  }, [roomId, speakThai]);

  // Auto-advance Night Phases (Robust against instant bot actions and voice overlaps)
  useEffect(() => {
    if (!room || room.status !== 'night') return;
    const currentPhase = room.nightTimeline[room.phaseIndex];
    if (currentPhase) {
      const action = room.nightActions[currentPhase.roleId];
      const phaseKey = `${room.nightCount}-${room.phaseIndex}`;

      if (action && autoAdvancedPhaseRef.current !== phaseKey) {
        autoAdvancedPhaseRef.current = phaseKey;
        
        const now = Date.now();
        const minDuration = 7500; // 7.5 seconds minimum to ensure the wake speech completes
        const elapsed = now - phaseStartTimeRef.current;
        const remainingDelay = Math.max(0, minDuration - elapsed);

        setTimeout(() => {
          speakThai(`${currentPhase.nameTh} หลับตาลงได้...`);
          setTimeout(() => {
            const socket = getSocket();
            socket.emit('next_night_phase', { roomId });
          }, 3500);
        }, remainingDelay);
      }
    }
  }, [room, roomId, speakThai]);

  // Sync and Auto-advance Day Discussion
  useEffect(() => {
    if (room?.status === 'day_discussion' && room.discussionEndsAt) {
      const updateTimer = () => {
        const remaining = Math.max(0, Math.ceil((room.discussionEndsAt! - Date.now()) / 1000));
        setDiscussionTimer(remaining);
      };
      updateTimer();
      const timer = setInterval(updateTimer, 1000);
      return () => clearInterval(timer);
    } else {
      setDiscussionTimer(0);
    }
  }, [room?.status, room?.discussionEndsAt]);

  useEffect(() => {
    if (
      discussionTimer === 0 &&
      room?.status === 'day_discussion' &&
      Boolean(room.discussionEndsAt) &&
      discussionEmittedRef.current !== room.nightCount
    ) {
      const timer = setTimeout(() => {
        if (
          room?.status === 'day_discussion' &&
          Boolean(room.discussionEndsAt) &&
          Date.now() >= room.discussionEndsAt! &&
          discussionEmittedRef.current !== room.nightCount
        ) {
          discussionEmittedRef.current = room.nightCount;
          const socket = getSocket();
          socket.emit('start_voting', { roomId });
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [discussionTimer, room?.status, room?.discussionEndsAt, room?.nightCount, roomId]);

  // Auto-end Day Voting
  useEffect(() => {
    if (room?.status === 'day_voting') {
      const livingPlayersWithVote = Object.values(room.players).filter(p => p.isAlive && p.isReady !== false);
      const submittedVotes = Object.keys(room.votes).length;
      
      if (submittedVotes > 0 && submittedVotes === livingPlayersWithVote.length && votingEmittedRef.current !== room.nightCount) {
        votingEmittedRef.current = room.nightCount;
        
        // Delay ending voting slightly to allow UI to update
        const timer = setTimeout(() => {
          const socket = getSocket();
          socket.emit('end_voting', { roomId });
        }, 2000);
        return () => clearTimeout(timer);
      }
    }
  }, [room?.status, room?.votes, room?.players, room?.nightCount, roomId]);

  if (!room) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950">
        <div className="w-12 h-12 rounded-full border-2 border-slate-800 border-t-blue-600 animate-spin mb-4"></div>
        <p className="text-xs text-slate-500 font-mono uppercase">กำลังเรียกประวัติผู้ดำเนินรายการ...</p>
      </div>
    );
  }

  const handleRolesChange = (newRoles: Role[]) => {
    const socket = getSocket();
    socket.emit('update_roles', { roomId, roles: newRoles });
  };

  const handleStartGame = () => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('start_game', { roomId });
  };

  const handleNextNightPhase = () => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('next_night_phase', { roomId });
  };

  const handleStartDiscussion = () => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('start_discussion', { roomId });
  };

  const handleStartVoting = () => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('start_voting', { roomId });
  };

  const handleEndVoting = () => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('end_voting', { roomId });
  };

  const handleResetGame = () => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('reset_game', { roomId });
  };

  const handleAddBot = () => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('add_bot', { roomId });
  };

  const handleKickPlayer = (playerId: string) => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('kick_player', { roomId, playerId });
  };

  const handleTestVoice = () => {
    sounds.play('click');
    speakThai('สวัสดีครับ ผมคือระบบผู้ดำเนินรายการ');
  };

  // Moderator Action Overrides
  const handleKillPlayer = (playerId: string) => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('mod_kill_player', { roomId, playerId });
  };

  const handleRevivePlayer = (playerId: string) => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('mod_revive_player', { roomId, playerId });
  };

  const handleMutePlayer = (playerId: string) => {
    sounds.play('click');
    const socket = getSocket();
    socket.emit('mod_mute_player', { roomId, playerId });
  };

  const playersList = Object.values(room.players);
  const currentPhase = room.status === 'night' ? room.nightTimeline[room.phaseIndex] : null;
  const shouldHideRoles = blindMode && room.status !== 'game_over';

  return (
    <main className="min-h-screen flex flex-col p-6 max-w-5xl mx-auto gap-6">
      
      {/* Top Banner Dashboard */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/40 border border-slate-800 p-5 rounded-2xl">
        <div>
          <span className="text-[10px] font-mono tracking-widest text-slate-500 uppercase">แดชบอร์ดควบคุมผู้ดำเนินรายการ</span>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            🖥️ Host Dashboard (ห้อง: <span className="font-mono text-blue-400">{roomId}</span>)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-4 md:mt-0">
          {/* Role Gallery Button */}
          <button
            onClick={() => {
              setShowGallery(true);
            }}
            className="px-4 py-2 text-xs font-bold rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 transition shadow-md whitespace-nowrap"
          >
            📖 คู่มือบทบาท
          </button>

          {/* Blind / Privacy Mode Toggle */}
          <button
            onClick={() => setBlindMode(!blindMode)}
            className={`px-4 py-2 text-xs font-bold rounded-lg border transition whitespace-nowrap ${
              blindMode
                ? 'bg-amber-950/40 border-amber-500/50 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {blindMode ? '🙈 ซ่อนบทบาท (เปิดอยู่)' : '👁️ แสดงบทบาท (ปิดการซ่อน)'}
          </button>

          {/* TTS voice bot toggler */}
          <button
            onClick={() => setSpeechEnabled(!speechEnabled)}
            className={`px-4 py-2 text-xs font-bold rounded-lg border transition ${
              speechEnabled
                ? 'bg-blue-950/40 border-blue-500/50 text-blue-400'
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
          >
            🔊 เสียงสปีกเกอร์ AI: {speechEnabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
          </button>

          <button
            onClick={handleTestVoice}
            disabled={!speechEnabled}
            className="px-4 py-2 text-xs font-bold rounded-lg border border-indigo-500/30 bg-indigo-950/20 text-indigo-300 hover:bg-indigo-900/40 disabled:opacity-50 transition"
          >
            💬 ทดสอบเสียง
          </button>

          <button
            onClick={handleResetGame}
            className="px-4 py-2 text-xs font-bold rounded-lg border border-red-500/30 bg-red-950/20 text-red-300 hover:bg-red-900/40 transition"
          >
            รีเซ็ตเกมกลับล็อบบี้
          </button>
        </div>
      </div>

      {/* 1. LOBBY VIEW - DECK BUILDER AND PLAYER COUNT */}
      {room.status === 'lobby' && (
        <div className="flex flex-col gap-6">
          <PlayerGrid
            players={room.players}
            moderatorMode={true}
            onKickPlayer={handleKickPlayer}
          />
          <DeckBuilder
            playerCount={playersList.length}
            selectedRoles={selectedRoles}
            onChange={handleRolesChange}
          />

          <div className="flex justify-end mt-4 gap-3">
            <button
              onClick={handleAddBot}
              className="px-6 py-4 bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm rounded-xl border border-slate-700 transition"
            >
              🤖 เพิ่มบอท (สำหรับทดสอบ)
            </button>

            <button
              onClick={handleStartGame}
              disabled={playersList.length < 5 || selectedRoles.length !== playersList.length}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:hover:bg-blue-600 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-600/20 transition"
            >
              เริ่มแจกบทบาทและเริ่มเกม 🐺
            </button>
          </div>
        </div>
      )}

      {/* 2. ACTIVE GAME CONTROLS */}
      {room.status !== 'lobby' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Phase Control Box */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="glass-panel rounded-2xl p-6 flex flex-col gap-4">
              <div className="border-b border-white/[0.06] pb-4">
                <span className="text-[10px] font-mono tracking-widest text-slate-500 uppercase">ควบคุมสถานะบอร์ดเกม</span>
                <h2 className="text-xl font-bold text-white mt-1">🎮 แผงความคืบหน้าเฟส</h2>
              </div>

              {/* Night phase timelines */}
              {room.status === 'night' && currentPhase && (
                <div className="bg-slate-950/60 rounded-xl p-5 border border-rose-950/30 flex flex-col gap-4">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-mono text-rose-400">คืนที่ {room.nightCount}</span>
                    <span className="font-bold text-rose-500 px-2 py-0.5 rounded bg-rose-950/40 border border-rose-500/20">
                      เฟส: {room.phaseIndex + 1} / {room.nightTimeline.length}
                    </span>
                  </div>

                  <div className="my-2 text-center">
                    <h3 className="text-2xl font-black text-white tracking-wide">{currentPhase.nameTh}</h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed max-w-md mx-auto">
                      คำสั่งปฏิบัติการ: {currentPhase.descriptionTh}
                    </p>
                  </div>

                  {/* Show target submitted selections to moderator */}
                  {room.nightActions[currentPhase.roleId] ? (
                    <div className="flex flex-col gap-2">
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-center text-green-400 font-medium">
                        {shouldHideRoles ? (
                          '🎯 ผู้เล่นดำเนินการแล้ว (ซ่อนเป้าหมายในโหมด Blind)'
                        ) : (
                          <>
                            🎯 ดำเนินการแล้ว: {
                              room.players[room.nightActions[currentPhase.roleId].targetId1 || '']?.name || 'ไม่มีเป้าหมาย'
                            } {
                              room.nightActions[currentPhase.roleId].targetId2
                                ? `, ${room.players[room.nightActions[currentPhase.roleId].targetId2 || '']?.name}`
                                : ''
                            }
                          </>
                        )}
                      </div>
                      {modFeedback && !shouldHideRoles && (
                        <div className="bg-indigo-950/40 border border-indigo-500/20 text-indigo-300 rounded-lg p-3 text-xs text-center font-medium font-mono">
                          ℹ️ ผลลัพธ์จากการตรวจสอบ: {modFeedback}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-center text-amber-400 animate-pulse">
                        ⏳ กำลังรอการตอบสนองความสามารถจากผู้เล่น...
                      </div>

                      {/* Manual Override Form */}
                      <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 flex flex-col gap-3">
                        <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5 border-b border-white/[0.04] pb-2">
                          ⚡ ส่งคำสั่งแมนนวลแทนผู้เล่น (Manual Override)
                        </div>

                        {currentPhase.targetType === 'single' && (
                          <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">เลือกเป้าหมาย</label>
                            <select
                              value={modTarget1}
                              onChange={(e) => setModTarget1(e.target.value)}
                              className="bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-rose-500/50 transition w-full"
                            >
                              <option value="">-- เลือกผู้เล่น --</option>
                              {Object.values(room.players)
                                .filter(p => p.isAlive)
                                .map(p => (
                                  <option key={p.id} value={p.id}>{p.name}</option>
                                ))
                              }
                            </select>
                          </div>
                        )}

                        {currentPhase.targetType === 'double' && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1.5">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">เป้าหมายที่ 1 (ยารักษา / คู่รัก 1)</label>
                              <select
                                value={modTarget1}
                                onChange={(e) => setModTarget1(e.target.value)}
                                className="bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-rose-500/50 transition w-full"
                              >
                                <option value="">-- เลือกผู้เล่น --</option>
                                {Object.values(room.players)
                                  .filter(p => p.isAlive)
                                  .map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                  ))
                                }
                              </select>
                            </div>
                            <div className="flex flex-col gap-1.5">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">เป้าหมายที่ 2 (ยาพิษ / คู่รัก 2)</label>
                              <select
                                value={modTarget2}
                                onChange={(e) => setModTarget2(e.target.value)}
                                className="bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-rose-500/50 transition w-full"
                              >
                                <option value="">-- เลือกผู้เล่น --</option>
                                {Object.values(room.players)
                                  .filter(p => p.isAlive)
                                  .map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                  ))
                                }
                              </select>
                            </div>
                          </div>
                        )}

                        <button
                          onClick={() => {
                            sounds.play('click');
                            const socket = getSocket();
                            socket.emit('submit_night_action', {
                              roomId,
                              roleId: currentPhase.roleId,
                              targetId1: modTarget1 || undefined,
                              targetId2: modTarget2 || undefined
                            });
                          }}
                          className="w-full py-2.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-500/30 font-bold text-xs rounded-lg transition"
                        >
                          ส่งพลังแทน {currentPhase.nameTh} ⚡
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={handleNextNightPhase}
                    className="w-full mt-2 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
                  >
                    {room.phaseIndex === room.nightTimeline.length - 1 ? 'รุ่งเช้า (สิ้นสุดคืนนี้)' : 'ก้าวต่อไป (บทถัดไป) ➔'}
                  </button>
                </div>
              )}

              {/* Role Reveal phase */}
              {room.status === 'role_reveal' && (
                <div className="bg-slate-950/60 rounded-xl p-5 border border-amber-950/30 text-center flex flex-col gap-4">
                  <h3 className="text-xl font-bold text-amber-400">🕵️ ช่วงตรวจสอบบทบาท</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                    ผู้เล่นทุกคนกำลังตรวจสอบบทบาทของตัวเอง เมื่อทุกคนพร้อมแล้ว ให้กดเริ่มคืนแรก
                  </p>
                  <button
                    onClick={() => {
                      sounds.play('click');
                      getSocket().emit('start_first_night', { roomId });
                    }}
                    className="py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-indigo-600/20"
                  >
                    เข้าสู่คืนแรก (หลับตา) ➔
                  </button>
                </div>
              )}

              {/* Day intro phase */}
              {room.status === 'day_intro' && (
                <div className="bg-slate-950/60 rounded-xl p-5 border border-amber-950/30 text-center flex flex-col gap-4">
                  <h3 className="text-xl font-bold text-amber-400">☀️ อรุณสวัสดิ์ยามเช้า</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                    ระบบสรุปยอดคนเสียชีวิตเรียบร้อยแล้ว ดำเนินการกดเริ่มช่วงเสวนากลางวันเพื่อพูดคุยจับตัวหมาป่า
                  </p>
                  <button
                    onClick={handleStartDiscussion}
                    className="py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl transition"
                  >
                    เปิดสภาหารือกลางวัน ➔
                  </button>
                </div>
              )}

              {/* Day discussion phase */}
              {room.status === 'day_discussion' && (
                <div className="bg-slate-950/60 rounded-xl p-5 border border-blue-950/30 text-center flex flex-col gap-4">
                  <h3 className="text-xl font-bold text-blue-400">💬 สมาชิกประชุมหารือกลางวัน</h3>
                  <div className="text-4xl font-mono text-white tracking-widest my-2">
                    {Math.floor(discussionTimer / 60).toString().padStart(2, '0')}:{(discussionTimer % 60).toString().padStart(2, '0')}
                  </div>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                    ระบบเปิดให้สมาชิกปรึกษากัน 60 วินาที เมื่อเวลาหมด ระบบจะเปิดโหวตอัตโนมัติ
                  </p>
                  <button
                    onClick={handleStartVoting}
                    className="py-3 bg-blue-600/30 hover:bg-blue-600 border border-blue-500/30 text-white font-bold text-xs rounded-xl transition"
                  >
                    ข้ามเวลาและเปิดโหวตทันที ➔
                  </button>
                </div>
              )}

              {/* Day voting phase */}
              {room.status === 'day_voting' && (
                <div className="bg-slate-950/60 rounded-xl p-5 border border-indigo-950/30 text-center flex flex-col gap-4">
                  <h3 className="text-xl font-bold text-indigo-400">🗳️ รอสรุปการส่งคะแนนโหวต</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                    ระบบจะทำการรวบรวมยอดและปิดโหวตอัตโนมัติเมื่อผู้เล่นทุกคนที่มีสิทธิ์ส่งผลโหวตครบ
                  </p>
                  <div className="text-sm font-bold text-indigo-300">
                    โหวตแล้ว: {Object.keys(room.votes).length} / {Object.values(room.players).filter(p => p.isAlive && p.isReady !== false).length}
                  </div>
                  <button
                    onClick={handleEndVoting}
                    className="py-3 bg-indigo-600/30 hover:bg-indigo-600 border border-indigo-500/30 text-white font-bold text-xs rounded-xl transition"
                  >
                    บังคับปิดโหวตทันที ➔
                  </button>
                </div>
              )}

              {/* Game Over Phase */}
              {room.status === 'game_over' && (
                <div className="bg-slate-950/60 rounded-xl p-5 border border-green-950/30 text-center flex flex-col gap-4">
                  <h3 className="text-xl font-bold text-green-400">🎉 สิ้นสุดการแข่งขัน</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                    {room.winner?.messageTh || 'เกมจบลงแล้ว!'}
                  </p>
                  <button
                    onClick={handleResetGame}
                    className="py-3 bg-green-600 hover:bg-green-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-green-600/20 transition mt-2"
                  >
                    จบเกมและกลับสู่ล็อบบี้ (ห้องเดิม) ➔
                  </button>
                </div>
              )}
            </div>

            {/* List of Players for the moderator */}
            <PlayerGrid
              players={room.players}
              moderatorMode={true}
              hideRoles={shouldHideRoles}
              onKillPlayer={handleKillPlayer}
              onRevivePlayer={handleRevivePlayer}
              onMutePlayer={handleMutePlayer}
            />
          </div>

          {/* Side Logs Box */}
          <div className="flex flex-col gap-6">
            <GameLog logs={room.logs} />
            
            {/* Secrets inspection for Moderator */}
            <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-300 font-mono tracking-widest uppercase">
                  🔍 ข้อมูลลับผู้ดำเนินรายการ
                </h4>
                <button
                  onClick={() => setBlindMode(!blindMode)}
                  className="text-[10px] px-2 py-1 rounded border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 transition"
                >
                  {shouldHideRoles ? '👁️ แสดง' : '🙈 ซ่อน'}
                </button>
              </div>
              <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
                {playersList.map((p) => (
                  <div key={p.id} className="flex justify-between items-center text-xs p-2 bg-slate-950/50 rounded-lg border border-slate-900">
                    <span className="font-bold text-slate-300">{p.name}</span>
                    {shouldHideRoles ? (
                      <span className="font-mono text-slate-500">🔒 ••••••</span>
                    ) : (
                      <span className={`font-semibold ${
                        p.role?.team === 'werewolf' ? 'text-rose-400' : p.role?.team === 'villager' ? 'text-blue-400' : 'text-amber-400'
                      }`}>
                        {p.role?.nameTh}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Footer info */}
      <div className="text-center text-[10px] text-slate-700 py-4 font-mono">
        ULTIMATE WEREWOLF MODERATOR DASHBOARD • Thai Language 100%
      </div>

      {showGallery && <RoleGallery onClose={() => setShowGallery(false)} />}
    </main>
  );
}
