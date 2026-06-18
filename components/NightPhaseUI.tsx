import React, { useState, useEffect } from 'react';
import { Player, NightPhase } from '../types';

interface NightPhaseUIProps {
  currentPhase: NightPhase;
  player: Player;
  livingPlayers: Player[];
  onSubmitAction: (targetId1?: string, targetId2?: string) => void;
  feedback?: string | null;
}

// Custom labels for Target 1 select box based on Role ID
function getTarget1Label(roleId: string): string {
  switch (roleId) {
    case 'werewolf':
      return 'เลือกเหยื่อที่จะร่วมกันโหวตสังหารในคืนนี้ 💀';
    case 'dire_wolf':
      return 'เลือกผู้เล่นที่จะผูกจิตเป็นคู่หูร่วมชะตาชีวิตคนแรก 💘';
    case 'alpha_wolf':
      return 'เลือกเหยื่อเป้าหมายที่จะโหวตกัดสังหารหรือสะกดจิตเปลี่ยนพวก 🐺';
    case 'sorcerer':
      return 'เลือกผู้เล่นที่จะสะกดสแกนหา หมอดู (Seer) หรือพวกพ้องหมาป่า 🔮';
    case 'mystic_wolf':
      return 'เลือกเป้าหมายส่องตรวจระบุบทบาทลับแบบละเอียด 👁️';
    case 'vampire_wolf':
      return 'เลือกเพื่อนหมาป่าที่ต้องดูดกลืนขโมยพลังความสามารถ 🌀';
    case 'chameleon_wolf':
      return 'เลือกการ์ดผู้เล่นที่เสียชีวิตแล้วเพื่อจำลองสวมรอยใช้พลังพิเศษ 🛡️';
    case 'seer':
      return 'เลือกตรวจสอบผู้เล่น 1 คนว่าเป็น ฝ่ายคน หรือ ฝ่ายหมาป่า 🔎';
    case 'bodyguard':
      return 'เลือกเพื่อนผู้บริสุทธิ์ที่คุณต้องการคุ้มครองความปลอดภัย 🛡️';
    case 'witch':
      return 'เลือกผู้เล่นที่จะใช้ยาวิเศษเพื่อช่วยเหลือชุบชีวิตขึ้นมา (ขวดชุบ) 🧪';
    case 'cupid':
      return 'เลือกเชื่อมโยงผู้เล่นคนแรกให้เข้าสู่สายใยคู่รักคู่ชีวิต 💖';
    case 'spellcaster':
      return 'เลือกสาปสะกดผู้เล่นให้งดส่งเสียงพูดคุยในช่วงกลางวันถัดไป 🔇';
    case 'priest':
      return 'เลือกสาดน้ำมนต์ศักดิ์สิทธิ์ใส่ผู้ต้องสงสัย (หากเป็นหมาป่าจะสลายไป) 💧';
    case 'leprechaun':
      return 'เลือกเหยื่อล่อที่จะดึงการโจมตีจากตัวจริงไปใส่คนอื่น 🌀';
    case 'troublemaker':
      return 'เลือกเหยื่อเป้าหมายคนแรกที่จะทำการลอบสลับบทบาทการ์ด 🔄';
    case 'purgator':
      return 'เลือกผู้เล่นที่จะใช้พลังชำระล้างพลังพิเศษทั้งหมดทิ้งไป 🗑️';
    case 'beast_hunter':
      return 'เลือกเพื่อนที่จะวางกับดักอสูรคุ้มภัย (หากโดนหมาป่ากัด หมาป่าจะตายเอง) 🪤';
    case 'body_snatcher':
      return 'เลือกบทบาทศพผู้เล่นที่ตายไปแล้วเพื่อชิงมาเป็นพลังตนเอง 🎭';
    case 'gunsmith':
      return 'เลือกส่งกระสุนเงินให้กับเพื่อนเพื่อนำไปยิงประหารเวลากลางวัน 🔫';
    case 'detective':
      return 'เลือกตรวจสอบผู้ต้องสงสัยคนแรกเพื่อนำไปเปรียบเทียบฝ่าย 🔍';
    case 'mentalist':
      return 'เลือกสะกดจิตผู้เล่นคนแรกในการตรวจสอบจำนวนหมาป่าในกลุ่ม 🧠';
    case 'investigator':
      return 'เลือกตรวจสอบผู้เล่นเพื่อขอรายชื่อ 3 บทบาทต้องสงสัยจริง 📜';
    case 'witch_doctor':
      return 'เลือกวิญญาณผู้เล่นที่ตายแล้วมาปลุกคุยกลางวัน 1 วัน 🧟';
    case 'serial_killer':
      return 'เลือกเหยื่อผู้บริสุทธิ์ที่จะออกล่าฆาตกรรมเหี้ยม 🔪';
    case 'cult_leader':
      return 'เลือกชักนำผู้เล่นเข้าสู่การล้างสมองรวมลัทธิสะกดจิต 🔮';
    case 'zombie':
      return 'เลือกเหยื่อผู้เคราะห์ร้ายเพื่อแพร่เชื้อซอมบี้กัดสมอง 🧟';
    case 'wild_child':
      return 'เลือกผู้ดูแล (Hero) ประจำดวงจิต (หากฮีโร่ตาย คุณจะเป็นหมาป่า) 🛡️';
    case 'doppelganger':
      return 'เลือกเฝ้าสะกดรอยจำแลงเงาผู้เล่น (หากเขาตาย คุณจะสวมบทบาทแทน) 👥';
    case 'hoodlum':
      return 'เลือกเหยื่อพาลคนแรกที่ต้องการมุ่งเป้าหมายคุกคาม 🩸';
    case 'pirate':
      return 'เลือกผู้เล่นที่ต้องการฝากฝังขุมทรัพย์เพื่อสะสมแต้ม 💰';
    case 'vampire':
      return 'เลือกกัดดูดเลือดเหยื่อ (เป้าหมายจะตายช้าลงในคืนถัดไป) 🧛';
    case 'jack_the_ripper':
      return 'เลือกเป้าหมายสุภาพสตรีที่จะเป็นเหยื่อโจมตีคืนนี้ 🩸';
    case 'pied_piper':
      return 'เลือกผู้เล่นเป้าหมายคนแรกที่จะเป่าขลุ่ยสะกดจิตเข้าหา 🎶';
    default:
      return 'เลือกผู้เล่นเป้าหมายที่หนึ่ง 🎯';
  }
}

// Custom labels for Target 2 select box based on Role ID
function getTarget2Label(roleId: string): string {
  switch (roleId) {
    case 'witch':
      return 'เลือกเหยื่อที่ต้องการโยนยาพิษปลิดชีพในคืนนี้ (ขวดพิษ) 🧪';
    case 'cupid':
      return 'เลือกผู้เล่นคนที่สองเพื่อผูกสัมพันธ์ความรักให้สมบูรณ์ 💖';
    case 'leprechaun':
      return 'เลือกผู้เล่นเป้าหมายใหม่ที่จะโอนผลการโจมตีไปรับแทน 🎯';
    case 'troublemaker':
      return 'เลือกผู้เล่นคนที่สองที่จะเข้าสลับบทบาทกับการ์ดคนแรก 🔄';
    case 'detective':
      return 'เลือกผู้เล่นคนที่สองเพื่อวิเคราะห์สแกนเปรียบเทียบฝ่าย 🔍';
    case 'mentalist':
      return 'เลือกผู้เล่นคนที่สองร่วมกลุ่มตรวจสอบฝูงหมาป่า 🧠';
    case 'hoodlum':
      return 'เลือกเหยื่อพาลคนที่สองที่จะมุ่งเป้าทำร้ายให้ตาย 🩸';
    case 'pied_piper':
      return 'เลือกผู้เล่นคนที่สองเพื่อเป่าขลุ่ยสะกดจิตเพิ่ม 🎶';
    default:
      return 'เลือกผู้เล่นเป้าหมายที่สอง 🎯';
  }
}

export default function NightPhaseUI({
  currentPhase,
  player,
  livingPlayers,
  onSubmitAction,
  feedback
}: NightPhaseUIProps) {
  const [target1, setTarget1] = useState<string>('');
  const [target2, setTarget2] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [lockCountdown, setLockCountdown] = useState<number | null>(null);

  // Check if this phase corresponds to this player's active waking role
  // Note: Werewolves wake together. If player's role is a wolf, they participate in the 'werewolf' phase.
  const isWolf = player.role?.team === 'werewolf' && player.role.id !== 'dream_wolf';
  const isMyTurn =
    (currentPhase.roleId === 'werewolf' && isWolf) ||
    (player.role?.id === currentPhase.roleId);

  useEffect(() => {
    // Reset selection state for new phase
    setTarget1('');
    setTarget2('');
    setSubmitted(false);
    setLockCountdown(null);
  }, [currentPhase]);

  // Handle countdown lock timer after submission
  useEffect(() => {
    if (lockCountdown !== null) {
      if (lockCountdown > 0) {
        const timer = setTimeout(() => setLockCountdown(lockCountdown - 1), 1000);
        return () => clearTimeout(timer);
      } else {
        // Clear countdown
      }
    }
  }, [lockCountdown]);

  const handleConfirm = () => {
    onSubmitAction(target1 || undefined, target2 || undefined);
    setSubmitted(true);
    setLockCountdown(8); // Start 8 seconds countdown to lock (give time to read feedback)
  };

  // If it's not the player's turn to act, or they already completed their countdown lock:
  if (!isMyTurn || lockCountdown === 0) {
    return (
      <div className="fixed inset-0 bg-black z-50 flex flex-col items-center justify-center p-6 text-center select-none cursor-none">
        <div className="w-16 h-16 rounded-full border-2 border-slate-900 border-t-rose-950 animate-spin mb-8"></div>
        <h2 className="text-xl font-bold tracking-widest text-slate-800 uppercase">หลับตาลงทุกคน...</h2>
        <p className="text-xs text-slate-800 max-w-[240px] mt-3 leading-relaxed">
          หากถึงบทบาทของคุณ หน้าจอจะเปิดให้ดำเนินการเลือกเป้าหมายผ่านการแจ้งเตือนโดยอัตโนมัติ
        </p>
      </div>
    );
  }

  // If action is submitted but waiting for lock countdown
  if (submitted && lockCountdown !== null && lockCountdown > 0) {
    return (
      <div className="fixed inset-0 bg-black z-50 flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-2xl font-bold text-slate-400">ส่งคำสั่งสำเร็จ!</h2>
        
        {feedback && (
          <div className="mt-6 mb-4 max-w-sm w-full bg-slate-900 border-2 border-blue-500/50 rounded-2xl p-6 shadow-[0_0_20px_rgba(59,130,246,0.3)] animate-[fadeIn_0.5s_ease-out]">
            <span className="text-xs font-mono text-blue-400 tracking-widest uppercase mb-2 block">ผลลัพธ์จากการตรวจสอบ</span>
            <p className="text-lg font-bold text-white leading-relaxed">{feedback}</p>
          </div>
        )}

        <p className="text-sm text-slate-500 mt-2">กำลังปิดหน้าจอเพื่อป้องกันเพื่อนมองเห็น</p>
        <div className="text-6xl font-black text-rose-600 mt-6 animate-ping">
          {lockCountdown}
        </div>
      </div>
    );
  }

  // Active UI for the player to complete their actions
  return (
    <div className="fixed inset-0 bg-[#000000] z-50 flex flex-col justify-between p-6 overflow-y-auto select-text touch-manipulation">
      {/* Top Banner */}
      <div className="text-center pt-8">
        <div className="inline-block px-3 py-1 bg-rose-950/20 border border-rose-500/30 rounded-full mb-3">
          <span className="text-xs font-bold text-rose-500 tracking-widest uppercase">ถึงตาคุณดำเนินการ</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-wide text-white">
          {currentPhase.nameTh}
        </h1>
        <p className="text-xs text-slate-400 mt-2 max-w-[320px] mx-auto leading-relaxed">
          {currentPhase.descriptionTh}
        </p>
      </div>

      {/* Target Selector */}
      <div className="flex-1 flex flex-col justify-center gap-6 max-w-sm w-full mx-auto my-8">
        {currentPhase.targetType !== 'none' && (
          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-400 font-mono tracking-wider font-semibold">
              {getTarget1Label(currentPhase.roleId)}
            </label>
            <select
              value={target1}
              onChange={(e) => setTarget1(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-sm text-white rounded-xl px-4 py-3 focus:outline-none focus:border-rose-500/50 appearance-none"
              style={{ WebkitAppearance: 'menulist' }}
            >
              <option value="" className="bg-slate-900 text-white">-- เลือกผู้เล่น --</option>
              {livingPlayers
                .filter((p) => p.id !== player.id) // Filter out self usually, depending on rules
                .map((p) => (
                  <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                    {p.name}
                  </option>
                ))}
            </select>
          </div>
        )}

        {currentPhase.targetType === 'double' && (
          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-400 font-mono tracking-wider font-semibold">
              {getTarget2Label(currentPhase.roleId)}
            </label>
            <select
              value={target2}
              onChange={(e) => setTarget2(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-sm text-white rounded-xl px-4 py-3 focus:outline-none focus:border-rose-500/50 appearance-none"
              style={{ WebkitAppearance: 'menulist' }}
            >
              <option value="" className="bg-slate-900 text-white">-- เลือกผู้เล่น --</option>
              {livingPlayers
                .filter((p) => p.id !== player.id && p.id !== target1)
                .map((p) => (
                  <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                    {p.name}
                  </option>
                ))}
            </select>
          </div>
        )}

        {currentPhase.targetType === 'none' && (
          <div className="text-center py-6 border border-dashed border-slate-800 rounded-2xl bg-slate-950/20">
            <p className="text-xs text-slate-400">บทบาทของคุณไม่มีเป้าหมายต้องเลือก ดำเนินการกดก้าวต่อไป</p>
          </div>
        )}
      </div>

      {/* Confirmation Actions */}
      <div className="max-w-sm w-full mx-auto pb-8">
        <button
          onClick={handleConfirm}
          disabled={currentPhase.targetType !== 'none' && !target1}
          className="w-full bg-rose-600 hover:bg-rose-500 border border-rose-500 text-white font-bold py-4 px-6 rounded-xl transition-all shadow-lg shadow-rose-600/20 disabled:opacity-30 disabled:border-slate-800 disabled:bg-slate-950 disabled:shadow-none"
        >
          ยืนยันการเลือกบทบาท (ส่งข้อมูลลับ)
        </button>
      </div>
    </div>
  );
}
