import React, { useState } from 'react';
import { Player } from '../types';

interface VotePanelProps {
  players: Record<string, Player>;
  myId: string;
  votes: Record<string, string>;
  onSubmitVote: (targetId: string) => void;
}

export default function VotePanel({ players, myId, votes, onSubmitVote }: VotePanelProps) {
  const [selectedTarget, setSelectedTarget] = useState<string>('');
  const me = players[myId];

  const livingPlayers = Object.values(players).filter(p => p.isAlive);
  const myVote = votes[myId];

  const handleVoteSubmit = () => {
    if (selectedTarget) {
      onSubmitVote(selectedTarget);
    }
  };

  // Check if player is dead or has no voting rights (e.g. Idiot hung)
  const canVote = me?.isAlive && me?.isReady !== false; // we used isReady flag as placeholder in server for idiot losing vote

  // Count how many votes each player received
  const voteTallies = React.useMemo(() => {
    const tallies: Record<string, number> = {};
    for (const targetId of Object.values(votes)) {
      tallies[targetId] = (tallies[targetId] || 0) + 1;
    }
    return tallies;
  }, [votes]);

  return (
    <div className="w-full glass-panel rounded-2xl p-6 flex flex-col gap-6">
      <div className="border-b border-white/[0.06] pb-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          🗳️ โหวตแขวนคอกลางวัน (Day Voting)
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          {canVote ? 'ร่วมแสดงจุดยืนโหวตแขวนคอคนที่คุณคิดว่าเป็นฝั่งหมาป่า' : 'คุณไม่มีสิทธิ์ลงคะแนนเสียงในรอบนี้ (ตายแล้ว หรือถูกริบพลัง)'}
        </p>
      </div>

      {/* Grid of Players to Vote For */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {livingPlayers.map((player) => {
          const isSelected = selectedTarget === player.id;
          const isVotedByMe = myVote === player.id;
          const totalVotes = voteTallies[player.id] || 0;
          const isSelf = player.id === myId;

          return (
            <button
              key={player.id}
              onClick={() => canVote && !isVotedByMe && setSelectedTarget(player.id)}
              disabled={!canVote || isVotedByMe}
              className={`p-4 rounded-xl border-2 flex items-center justify-between transition-all ${
                isVotedByMe
                  ? 'border-green-500 bg-green-950/10'
                  : isSelected
                  ? 'border-rose-500 bg-rose-950/10 shadow-[0_0_10px_rgba(244,63,94,0.15)]'
                  : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'
              }`}
            >
              <div className="text-left">
                <p className="text-sm font-bold text-white flex items-center gap-1">
                  {player.name}
                  {isSelf && <span className="text-[10px] text-blue-400 font-normal">(คุณ)</span>}
                </p>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                  โหวตแล้วโดย: {Object.entries(votes).filter(([_, target]) => target === player.id).length} คน
                </p>
              </div>

              {totalVotes > 0 && (
                <div className="w-6 h-6 rounded-full bg-rose-600/20 border border-rose-500/50 flex items-center justify-center">
                  <span className="text-xs font-bold text-rose-400">{totalVotes}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Action Footer */}
      {canVote && (
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between border-t border-white/[0.06] pt-4 mt-2">
          <div className="text-xs text-slate-400">
            {myVote ? (
              <span>คุณโหวตเลือก: <strong className="text-white">{players[myVote]?.name}</strong> แล้ว</span>
            ) : selectedTarget ? (
              <span>กำลังเลือกโหวต: <strong className="text-rose-400">{players[selectedTarget]?.name}</strong></span>
            ) : (
              <span>กรุณาคลิกเลือกผู้เล่นเพื่อลงคะแนนโหวต</span>
            )}
          </div>

          {!myVote && (
            <button
              onClick={handleVoteSubmit}
              disabled={!selectedTarget}
              className="w-full sm:w-auto px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs rounded-lg transition disabled:opacity-40 disabled:hover:bg-rose-600"
            >
              ส่งคะแนนเสียงโหวต
            </button>
          )}
        </div>
      )}
    </div>
  );
}
