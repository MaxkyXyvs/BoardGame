import React, { useState } from 'react';
import { DALMUTI_CARDS, DalmutiCardInfo } from '../../utils/dalmutiCards';
import DalmutiGalleryCard from './DalmutiGalleryCard';
import { sounds } from '../../utils/sounds';

interface DalmutiGalleryProps {
  onClose: () => void;
}

export default function DalmutiGallery({ onClose }: DalmutiGalleryProps) {
  const [activeTab, setActiveTab] = useState<'rules' | 'cards'>('rules');
  const [filterTheme, setFilterTheme] = useState<'all' | 'royal' | 'noble' | 'commoner' | 'jester'>('all');
  const [selectedCard, setSelectedCard] = useState<DalmutiCardInfo | null>(null);

  const filteredCards = DALMUTI_CARDS.filter((c) => filterTheme === 'all' || c.theme === filterTheme);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="w-full max-w-[95vw] lg:max-w-6xl h-[95vh] lg:h-[90vh] bg-slate-900 border border-amber-900/50 rounded-2xl lg:rounded-3xl shadow-[0_0_50px_rgba(240,192,64,0.1)] flex flex-col overflow-hidden relative">
        
        {/* Header */}
        <div className="p-3 lg:p-6 border-b border-amber-900/30 flex flex-col lg:flex-row justify-between lg:items-center gap-3 lg:gap-4 bg-slate-950/50">
          <div>
            <h2 className="text-lg lg:text-2xl font-black text-amber-400 tracking-wider flex items-center gap-2 lg:gap-3 font-serif">
              👑 คู่มือและไพ่ดาลมิวติ (Dalmuti Gallery)
            </h2>
            <p className="text-[10px] lg:text-xs text-amber-200/60 mt-0.5 lg:mt-1">
              ทำความรู้จักกับลำดับชั้นของไพ่และกติกาในโลกของ The Great Dalmuti
            </p>
          </div>
          
          <div className="flex items-center justify-between lg:justify-end gap-3 lg:gap-4 w-full lg:w-auto">
            {/* Tabs */}
            <div className="bg-slate-950 p-1 rounded-xl lg:p-1.5 lg:rounded-2xl border border-amber-950/20 flex gap-0.5 lg:gap-1">
              <button
                onClick={() => { sounds.play('click'); setActiveTab('rules'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold transition-all duration-200 ${
                  activeTab === 'rules'
                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                📜 วิธีการเล่น (Rules)
              </button>
              <button
                onClick={() => { sounds.play('click'); setActiveTab('cards'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold transition-all duration-200 ${
                  activeTab === 'cards'
                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                🃏 รายการไพ่ (Cards)
              </button>
            </div>

            <button
              onClick={() => {
                sounds.play('click');
                onClose();
              }}
              className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 flex items-center justify-center transition shrink-0 text-sm lg:text-base"
            >
              ✕
            </button>
          </div>
        </div>

        {activeTab === 'rules' ? (
          <div className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-4 lg:space-y-8 custom-scrollbar">
            {/* Goal Card */}
            <div className="bg-slate-950/40 border border-white/[0.03] rounded-2xl lg:rounded-3xl p-4 lg:p-8 backdrop-blur-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-amber-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />
              <h3 className="text-base lg:text-xl font-bold text-amber-400 flex items-center gap-2 mb-2 lg:mb-4 font-serif">
                🎯 เป้าหมายการเล่น (Game Goal)
              </h3>
              <p className="text-xs lg:text-sm text-slate-300 leading-relaxed bg-slate-900/60 border border-amber-950/10 rounded-xl lg:rounded-2xl p-3.5 lg:p-5">
                เป้าหมายหลักของผู้เล่นคือการทิ้งไพ่ทั้งหมดในมือให้หมดเป็นคนแรกในแต่ละรอบ เพื่อไต่เต้าขยับสถานะและชนชั้นทางสังคมให้สูงที่สุดในรอบถัดไป ซึ่งส่งผลต่อสิทธิพิเศษและการแลกเปลี่ยนไพ่ภาษี (ยิ่งชั้นสูง ยิ่งได้เปรียบมาก)
              </p>
            </div>

            {/* Game Mechanics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-8">
              {/* Trick Rules */}
              <div className="bg-slate-950/40 border border-white/[0.03] rounded-2xl lg:rounded-3xl p-4 lg:p-6 backdrop-blur-sm">
                <h3 className="text-sm lg:text-lg font-bold text-amber-300 flex items-center gap-2 mb-2 lg:mb-4 font-serif">
                  🃏 กฎการลงไพ่และการกินกอง (Trick Playing)
                </h3>
                <div className="space-y-2 text-xs lg:text-sm text-slate-300 leading-relaxed">
                  <p className="text-slate-400">
                    รอบการเล่นจะดำเนินไปตามลำดับขั้นการสู้ไพ่ดังนี้:
                  </p>
                  <ul className="space-y-1.5 list-disc list-inside pl-1 text-slate-300">
                    <li>
                      <span className="font-bold text-slate-150">การตั้งกอง:</span> ผู้เล่นคนแรกลงการ์ดแบบเดียวกันแต้มเดียวกันกี่ใบก็ได้ (เช่น แต้ม 7 จำนวน 3 ใบ)
                    </li>
                    <li>
                      <span className="font-bold text-slate-150">การสู้ไพ่:</span> ต้องลงไพ่ในปริมาณ <span className="text-amber-400 font-bold">จำนวนใบเท่ากัน</span> แต่มี <span className="text-amber-400 font-bold">แต้มที่น้อยกว่า</span> (เช่น ลงแต้ม 6 หรือต่ำกว่า จำนวน 3 ใบ)
                    </li>
                    <li>
                      <span className="font-bold text-slate-150">ผ่าน (Pass):</span> หากไม่สามารถหรือไม่อยากสู้ สามารถกดผ่านได้ (หากทุกคนผ่านหมด รอบจะจบลงและคนลงคนสุดท้ายได้เริ่มรอบใหม่)
                    </li>
                    <li>
                      <span className="font-bold text-indigo-400">ตัวตลก (Jester - แต้ม 13):</span> ใช้เป็น Wild Card จับคู่แทนแต้มอื่น หรือลงเดี่ยวเป็นแต้ม 13
                    </li>
                  </ul>
                </div>
              </div>

              {/* Taxation & Revolution */}
              <div className="bg-slate-950/40 border border-white/[0.03] rounded-2xl lg:rounded-3xl p-4 lg:p-6 backdrop-blur-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-purple-500/5 to-transparent rounded-full blur-2xl pointer-events-none" />
                <h3 className="text-sm lg:text-lg font-bold text-red-400 flex items-center gap-2 mb-2 lg:mb-4 font-serif">
                  💸 การเก็บภาษีและการปฏิวัติ (Tax & Revolution)
                </h3>
                <div className="space-y-4 text-xs lg:text-sm text-slate-300 leading-relaxed">
                  <p className="text-slate-400">
                    ก่อนเริ่มเล่นรอบใหม่ ชนชั้นรับใช้จะต้องจ่ายส่วยไพ่ที่ดีที่สุดให้แก่ชนชั้นปกครอง:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
                    <div className="bg-[#1a1200]/80 border border-amber-500/20 rounded-xl p-3">
                      <span className="font-extrabold text-amber-400 block text-xs lg:text-sm mb-1">🧹 Greater Peon ➔ G.Dalmuti</span>
                      <p className="text-[11px] lg:text-xs text-slate-300">มอบไพ่แรงสุด 2 ใบ แลกกับไพ่ที่กษัตริย์เลือกส่งคืน 2 ใบ</p>
                    </div>
                    <div className="bg-[#1a1200]/80 border border-amber-300/20 rounded-xl p-3">
                      <span className="font-extrabold text-amber-300 block text-xs lg:text-sm mb-1">🧹 Lesser Peon ➔ L.Dalmuti</span>
                      <p className="text-[11px] lg:text-xs text-slate-300">มอบไพ่แรงสุด 1 ใบ แลกกับไพ่ที่ปกครองส่งคืน 1 ใบ</p>
                    </div>
                  </div>

                  <div className="bg-purple-950/20 border border-purple-500/30 rounded-xl p-3.5 mt-3 shadow-inner">
                    <h4 className="font-bold text-purple-400 text-xs lg:text-sm mb-1.5 flex items-center gap-1.5">
                      🃏 กฎการใช้ตัวตลก (Jester - แต้ม 13) และปฏิวัติ (Revolution)
                    </h4>
                    <ul className="space-y-2 text-[11px] lg:text-xs text-slate-300 list-disc list-inside">
                      <li>
                        <span className="font-bold text-white">ไพ่ตัวตลก (Jester) ลงเดี่ยว:</span> มีแต้มสูงสุดคือ <span className="text-purple-400 font-bold">13</span> (อ่อนที่สุดในบอร์ด)
                      </li>
                      <li>
                        <span className="font-bold text-white">ไพ่ตัวตลก (Jester) ลงคู่:</span> สามารถทำหน้าที่เป็น <span className="text-purple-400 font-bold">Wild Card</span> เลียนแบบแต้มการ์ดใดก็ได้ในการลงแบบกลุ่ม
                      </li>
                      <li>
                        <span className="font-bold text-purple-300">การก่อกบฏ / ปฏิวัติ (Revolution):</span> หากมีผู้เล่นครอบครองการ์ด <span className="font-bold text-purple-400">Jester ทั้ง 2 ใบในมือ</span> สามารถประกาศก่อนเสียภาษีเพื่อ <span className="font-bold text-purple-300">ยกเลิกการชำระภาษีทั้งหมดในรอบนั้น</span>
                      </li>
                      <li>
                        <span className="font-bold text-rose-400">การสลับสถานะสูงสุด (Greater Revolution):</span> หากคนประกาศกบฏคือ <span className="font-bold text-rose-500">Greater Peon (ทาสสูงสุด)</span> ชนชั้นในสังคมจะสลับขั้วทันที! (Peons จะสลับโต๊ะไปนั่งเป็น Dalmutis แทน!)
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Social Ranks */}
            <div className="bg-slate-950/40 border border-white/[0.03] rounded-2xl lg:rounded-3xl p-4 lg:p-6 backdrop-blur-sm">
              <h3 className="text-sm lg:text-lg font-bold text-emerald-400 flex items-center gap-2 mb-2 lg:mb-4 font-serif">
                👥 ชนชั้นทางสังคม (Social Classes)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 lg:gap-4 text-center">
                <div className="bg-slate-900/60 border border-amber-900/20 p-2 lg:p-4 rounded-xl">
                  <span className="text-lg lg:text-2xl">👑</span>
                  <h5 className="font-bold text-amber-400 text-[10px] lg:text-xs mt-1 lg:mt-2">Greater Dalmuti</h5>
                  <p className="text-[8px] lg:text-[10px] text-slate-400 mt-0.5 lg:mt-1 leading-tight">ชนชั้นสูงสุด ได้ภาษี 2 ใบ</p>
                </div>
                <div className="bg-slate-900/60 border border-amber-900/20 p-2 lg:p-4 rounded-xl">
                  <span className="text-lg lg:text-2xl">⚜️</span>
                  <h5 className="font-bold text-amber-300 text-[10px] lg:text-xs mt-1 lg:mt-2">Lesser Dalmuti</h5>
                  <p className="text-[8px] lg:text-[10px] text-slate-400 mt-0.5 lg:mt-1 leading-tight">ชนชั้นปกครองรอง ได้ภาษี 1 ใบ</p>
                </div>
                <div className="bg-slate-900/60 border border-slate-800 p-2 lg:p-4 rounded-xl col-span-2 sm:col-span-1">
                  <span className="text-lg lg:text-2xl">🌾</span>
                  <h5 className="font-bold text-slate-300 text-[10px] lg:text-xs mt-1 lg:mt-2">Commoners</h5>
                  <p className="text-[8px] lg:text-[10px] text-slate-400 mt-0.5 lg:mt-1 leading-tight">สามัญชน ไม่มีภาษีเกี่ยวข้อง</p>
                </div>
                <div className="bg-slate-900/60 border border-red-950/30 p-2 lg:p-4 rounded-xl">
                  <span className="text-lg lg:text-2xl">🛠️</span>
                  <h5 className="font-bold text-red-300 text-[10px] lg:text-xs mt-1 lg:mt-2">Lesser Peon</h5>
                  <p className="text-[8px] lg:text-[10px] text-slate-400 mt-0.5 lg:mt-1 leading-tight">คนรับใช้ระดับรอง เสียภาษี 1 ใบ</p>
                </div>
                <div className="bg-slate-900/60 border border-red-950/30 p-2 lg:p-4 rounded-xl">
                  <span className="text-lg lg:text-2xl">💩</span>
                  <h5 className="font-bold text-red-500 text-[10px] lg:text-xs mt-1 lg:mt-2">Greater Peon</h5>
                  <p className="text-[8px] lg:text-[10px] text-slate-400 mt-0.5 lg:mt-1 leading-tight">ทาสระดับต่ำสุด เสียภาษี 2 ใบ</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Filter Bar */}
            <div className="p-2 lg:p-4 bg-slate-900/80 border-b border-amber-900/30 flex gap-1.5 lg:gap-2 overflow-x-auto custom-scrollbar">
              <button
                onClick={() => { sounds.play('click'); setFilterTheme('all'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold whitespace-nowrap transition ${
                  filterTheme === 'all' ? 'bg-amber-700 text-white shadow-[0_0_15px_rgba(245,158,11,0.3)]' : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800'
                }`}
              >
                ทั้งหมด (All)
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTheme('royal'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold whitespace-nowrap transition ${
                  filterTheme === 'royal' ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/20' : 'bg-amber-950/30 text-amber-400 border border-amber-900/30 hover:bg-amber-900/50'
                }`}
              >
                👑 ชนชั้นสูง (Royal)
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTheme('noble'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold whitespace-nowrap transition ${
                  filterTheme === 'noble' ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'bg-red-950/30 text-red-400 border border-red-900/30 hover:bg-red-900/50'
                }`}
              >
                ⚜️ ขุนนาง (Noble)
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTheme('commoner'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold whitespace-nowrap transition ${
                  filterTheme === 'commoner' ? 'bg-slate-600 text-white shadow-lg shadow-slate-600/20' : 'bg-slate-800/50 text-slate-400 border border-slate-700/50 hover:bg-slate-800'
                }`}
              >
                🌾 สามัญชน (Commoner)
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTheme('jester'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold whitespace-nowrap transition ${
                  filterTheme === 'jester' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/20' : 'bg-purple-950/30 text-purple-400 border border-purple-900/30 hover:bg-purple-900/50'
                }`}
              >
                🃏 ตัวตลก (Jester)
              </button>
            </div>

            {/* Grid Area */}
            <div className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-8 place-items-center">
                {filteredCards.map((card) => (
                  <div 
                    key={card.rank} 
                    onClick={() => {
                      sounds.play('click');
                      setSelectedCard(card);
                    }}
                    className="flex justify-center animate-in zoom-in-95 duration-500 shrink-0 relative cursor-pointer hover:scale-105 transition-transform w-[130px] h-[195px] sm:w-[180px] sm:h-[270px] lg:w-[240px] lg:h-[360px]"
                  >
                    <DalmutiGalleryCard card={card} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        
        {/* Selected Card Modal Overlay */}
        {selectedCard && (
          <div 
            className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200"
            onClick={() => {
              sounds.play('click');
              setSelectedCard(null);
            }}
          >
            <div 
              className="relative w-[220px] h-[330px] sm:w-[280px] sm:h-[420px] lg:w-[320px] lg:h-[480px]"
              onClick={(e) => e.stopPropagation()}
            >
              <button 
                onClick={() => {
                  sounds.play('click');
                  setSelectedCard(null);
                }}
                className="absolute -top-10 right-0 sm:-right-12 w-8 h-8 sm:w-10 sm:h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
              >
                ✕
              </button>
              <DalmutiGalleryCard card={selectedCard} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
