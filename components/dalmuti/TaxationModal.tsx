import React, { useState, useRef } from 'react';
import { DalmutiGameState } from './types';
import { getSocket } from '../../utils/socket';

export default function TaxationModal({ gameState, playerId }: { gameState: DalmutiGameState, playerId: string }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // useRef for instant synchronous lock — prevents React's async setState race condition
  const submittedRef = useRef(false);
  const me = gameState.players[playerId];

  if (!me) return null;

  const isGreaterPeon = me.position === 'GREATER_PEON';
  const isLesserPeon = me.position === 'LESSER_PEON';
  const isGreaterDalmuti = me.position === 'GREATER_DALMUTI';
  const isLesserDalmuti = me.position === 'LESSER_DALMUTI';

  const jesterCount = me.hand.filter(c => c.rank === 13).length;

  // Instant lock: check ref first (synchronous), then set state for visual update
  const tryLock = (): boolean => {
    if (submittedRef.current) return false;
    submittedRef.current = true;
    setIsSubmitting(true);
    return true;
  };

  const handleRevolution = (useTwo: boolean) => {
    if (!tryLock()) return;
    getSocket().emit('dalmuti_revolution', { roomId: gameState.id, useJesters: useTwo ? ['j1', 'j2'] : ['j1'] });
  };

  const handleReturnTaxes = () => {
    const required = isGreaterDalmuti ? 2 : isLesserDalmuti ? 1 : 0;
    if (selectedIds.length !== required) return;
    if (!tryLock()) return;
    getSocket().emit('dalmuti_return_taxes', { roomId: gameState.id, cardIds: selectedIds });
  };

  const toggleSelect = (id: string) => {
    if (submittedRef.current) return;
    const required = isGreaterDalmuti ? 2 : isLesserDalmuti ? 1 : 0;
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(x => x !== id));
    } else {
      if (selectedIds.length < required) {
        setSelectedIds([...selectedIds, id]);
      } else {
        setSelectedIds([...selectedIds.slice(1), id]);
      }
    }
  };

  const submitTaxes = () => {
    if (!tryLock()) return;
    getSocket().emit('dalmuti_submit_taxes', { roomId: gameState.id });
  };

  const peonsPaid = gameState.taxation.greaterPeonToDalmuti.length > 0;

  const btnBase = { touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' } as React.CSSProperties;

  return (
    <div className="absolute inset-0 z-50 bg-[#0f0a00]/90 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="bg-[#1a1200] border border-[#f0c040]/30 p-5 rounded-2xl max-w-md w-full shadow-[0_0_50px_-10px_rgba(240,192,64,0.3)] overflow-y-auto max-h-[90vh]">

        <h2 className="text-2xl font-black text-[#f0c040] mb-3 text-center">ช่วงชำระภาษี (Taxation)</h2>

        {/* Social Rules */}
        <div className="mb-4 bg-[#2a1d00] border border-amber-600/30 rounded-xl p-3.5 text-xs text-amber-200/90 shadow-inner">
          <h3 className="font-extrabold text-sm text-[#f0c040] mb-1.5 flex items-center gap-1.5 justify-center border-b border-amber-600/20 pb-1">
            📜 กฎข้อบังคับทางสังคม (Social Rules)
          </h3>
          <ul className="space-y-1.5 list-disc list-inside text-left">
            <li>
              <span className="font-bold text-white">🪑 ย้ายเก้าอี้ทันที!</span> ทุกคนต้องลุกย้ายไปนั่งเรียงลำดับใหม่ในชีวิตจริง (กษัตริย์ได้ที่นั่งดีที่สุด, ทาส Peons นั่งเก้าอี้แย่สุดหรือพื้น)
            </li>
            <li>
              <span className="font-bold text-white">👑 สิทธิ์ของกษัตริย์:</span> Greater Dalmuti สามารถสั่งให้ Peons ทำอะไรสนุกๆ ได้ (เช่น รินน้ำหยิบเครื่องดื่ม เสิร์ฟขนม หรือช่วยนวดไหล่ถวาย!)
            </li>
          </ul>
        </div>

        {!peonsPaid ? (
          <div className="flex flex-col gap-4 items-center text-center">
            <p className="text-sm text-slate-300">
              {isGreaterPeon
                ? 'คุณคือ Greater Peon ระบบจะดึงไพ่ที่แรงที่สุด 2 ใบของคุณส่งให้ Greater Dalmuti โดยอัตโนมัติ'
                : isLesserPeon
                ? 'คุณคือ Lesser Peon ระบบจะดึงไพ่ที่แรงที่สุด 1 ใบของคุณส่งให้ Lesser Dalmuti โดยอัตโนมัติ'
                : 'รอ Peon ส่งบรรณาการไพ่...'}
            </p>

            {jesterCount >= 2 && (
              <div className="mt-4 p-4 border border-rose-500/30 bg-rose-950/30 rounded-xl w-full">
                <h3 className="text-rose-400 font-bold mb-2">🔥 คุณมีไพ่ตัวตลก (Jester) 2 ใบ!</h3>
                <p className="text-xs text-rose-300 mb-4">
                  {isGreaterPeon
                    ? 'คุณสามารถเลือกประกาศปฏิวัติใหญ่เพื่อสลับชนชั้นนั่งเก้าอี้กษัตริย์ได้ทันที!'
                    : 'คุณสามารถประกาศปฏิวัติเพื่อยกเลิกการเสียภาษีทั้งหมดในรอบนี้ได้'}
                </p>
                <div className="flex flex-col gap-2">
                  {isGreaterPeon ? (
                    <button
                      onClick={() => handleRevolution(true)}
                      disabled={isSubmitting}
                      style={btnBase}
                      className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:pointer-events-none text-white font-bold py-2 rounded-lg text-sm w-full transition-[transform,opacity] duration-75 active:scale-95"
                    >
                      {isSubmitting ? '⏳ กำลังส่ง...' : 'ประกาศ GREATER REVOLUTION! (สลับชนชั้น)'}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleRevolution(false)}
                      disabled={isSubmitting}
                      style={btnBase}
                      className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:pointer-events-none text-white font-bold py-2 rounded-lg text-sm w-full transition-[transform,opacity] duration-75 active:scale-95"
                    >
                      {isSubmitting ? '⏳ กำลังส่ง...' : 'ประกาศ Revolution (ยกเลิกภาษี)'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {isGreaterPeon && (
              <button
                onClick={submitTaxes}
                disabled={isSubmitting}
                style={btnBase}
                className="mt-4 bg-[#f0c040] hover:bg-[#e0b030] disabled:opacity-50 disabled:pointer-events-none text-[#0f0a00] font-bold py-3 px-6 rounded-xl w-full transition-[transform,opacity] duration-75 active:scale-95"
              >
                {isSubmitting ? '⏳ กำลังส่ง...' : 'ยอมจ่ายภาษี (ไม่ก่อกบฏ)'}
              </button>
            )}

            {gameState.hostId === playerId && !isGreaterPeon && (
              <button
                onClick={submitTaxes}
                disabled={isSubmitting}
                style={btnBase}
                className="mt-4 bg-[#f0c040]/10 border border-[#f0c040]/20 disabled:opacity-50 disabled:pointer-events-none text-[#f0c040] text-xs py-2 px-4 rounded-xl transition-[transform,opacity] duration-75 active:scale-95"
              >
                {isSubmitting ? '⏳...' : '[Host] บังคับจ่ายภาษี (ข้ามกบฏ)'}
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-center text-slate-300 mb-2">
              {isGreaterDalmuti
                ? 'คุณได้รับไพ่บรรณาการ 2 ใบแล้ว กรุณาเลือกไพ่ที่คุณไม่ต้องการ 2 ใบเพื่อส่งกลับคืนให้ Greater Peon'
                : isLesserDalmuti
                ? 'คุณได้รับไพ่บรรณาการ 1 ใบแล้ว กรุณาเลือกไพ่ที่คุณไม่ต้องการ 1 ใบเพื่อส่งกลับคืนให้ Lesser Peon'
                : 'Dalmuti กำลังเลือกไพ่ส่งคืน...'}
            </p>

            {isSubmitting ? (
              /* After submit — show sent confirmation, no more card grid */
              <div className="flex flex-col items-center gap-3 py-4">
                <span className="text-3xl">✅</span>
                <p className="text-[#f0c040] font-bold text-sm">ส่งไพ่เรียบร้อยแล้ว!</p>
                <p className="text-slate-400 text-xs">รอผู้เล่นอีกท่านส่งคืน...</p>
              </div>
            ) : (isGreaterDalmuti || isLesserDalmuti) && (
              <>
                <div className="flex flex-wrap justify-center gap-2 mb-4">
                  {me.hand.map(card => (
                    <div
                      key={card.id}
                      onClick={() => toggleSelect(card.id)}
                      style={btnBase}
                      className={`
                        w-12 aspect-[2/3] rounded border flex items-center justify-center cursor-pointer
                        transition-[transform,border-color,background-color] duration-75 active:scale-95
                        ${selectedIds.includes(card.id)
                          ? 'bg-rose-900/50 border-rose-500 scale-105'
                          : 'bg-[#2a1d00] border-[#f0c040]/30 hover:border-[#f0c040]'}
                      `}
                    >
                      <span className={`font-bold ${card.rank === 13 ? 'text-purple-400' : 'text-[#f0c040]'}`}>
                        {card.rank === 13 ? 'J' : card.rank}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleReturnTaxes}
                  disabled={selectedIds.length !== (isGreaterDalmuti ? 2 : 1)}
                  style={btnBase}
                  className="bg-[#f0c040] disabled:bg-[#f0c040]/20 text-[#0f0a00] disabled:text-[#f0c040]/40 font-bold py-3 rounded-xl w-full transition-[transform,opacity] duration-75 active:scale-95"
                >
                  ส่งไพ่คืน ({selectedIds.length} / {isGreaterDalmuti ? 2 : 1})
                </button>
              </>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
