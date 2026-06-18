import React, { useState } from 'react';
import { EK_CARDS, EKCardInfo } from '../../utils/ekCards';
import EKGalleryCard from './EKGalleryCard';
import { sounds } from '../../utils/sounds';
import { useLanguage } from '../LanguageContext';

interface EKGalleryProps {
  onClose: () => void;
}

export default function EKGallery({ onClose }: EKGalleryProps) {
  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'rules' | 'cards'>('rules');
  const [filterTheme, setFilterTheme] = useState<'all' | 'danger' | 'action' | 'cat'>('all');
  const [selectedCard, setSelectedCard] = useState<EKCardInfo | null>(null);

  const filteredCards = EK_CARDS.filter((c) => filterTheme === 'all' || c.theme === filterTheme);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="w-full max-w-[95vw] lg:max-w-6xl h-[95vh] lg:h-[90vh] bg-slate-900 border border-slate-700/50 rounded-2xl lg:rounded-3xl shadow-[0_0_50px_rgba(244,63,94,0.1)] flex flex-col overflow-hidden relative">
        
        {/* Header */}
        <div className="p-3 lg:p-6 border-b border-slate-800 flex flex-col lg:flex-row justify-between lg:items-center gap-3 lg:gap-4 bg-slate-950/50">
          <div>
            <h2 className="text-lg lg:text-2xl font-black text-amber-400 tracking-wider flex items-center gap-2 lg:gap-3 font-serif">
              🐱 {language === 'la' ? 'ຄູ່ມືແມວລະເບີດ (Exploding Kittens Guide)' : 'คู่มือแมวระเบิด (Exploding Kittens Guide)'}
            </h2>
            <p className="text-[10px] lg:text-xs text-slate-400 mt-0.5 lg:mt-1">
              {language === 'la'
                ? 'ເຮັດຄວາມຮູ້ຈັກກັບກາດແຕ່ລະໃບ ແລະຄວາມສາມາດພິເສດໃນເກມ Exploding Kittens'
                : 'ทำความรู้จักกับการ์ดแต่ละใบ และความสามารถพิเศษต่างๆ ในเกม Exploding Kittens'}
            </p>
          </div>
          
          <div className="flex items-center justify-between lg:justify-end gap-3 lg:gap-4 w-full lg:w-auto">
            {/* Tabs */}
            <div className="bg-slate-950 p-1 rounded-xl lg:p-1.5 lg:rounded-2xl border border-slate-850 flex gap-0.5 lg:gap-1">
              <button
                onClick={() => { sounds.play('click'); setActiveTab('rules'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold transition-all duration-200 ${
                  activeTab === 'rules'
                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                📜 {language === 'la' ? 'ກົດການຫຼິ້ນ (Rules)' : 'วิธีการเล่น (Rules)'}
              </button>
              <button
                onClick={() => { sounds.play('click'); setActiveTab('cards'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold transition-all duration-200 ${
                  activeTab === 'cards'
                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                🃏 {language === 'la' ? 'ລາຍການກາດ (Cards)' : 'รายการการ์ด (Cards)'}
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
                🎯 {language === 'la' ? 'ເປົ້າໝາຍການຫຼິ້ນ (Game Goal)' : 'เป้าหมายการเล่น (Game Goal)'}
              </h3>
              <p className="text-xs lg:text-sm text-slate-300 leading-relaxed bg-slate-900/60 border border-slate-850 rounded-xl lg:rounded-2xl p-3.5 lg:p-5">
                {language === 'la'
                  ? 'ເປົ້າໝາຍດຽວໃນເກມນີ້ຄື "ເອົາຕົວລອດຈາກກາດແມວລະເບີດ" (Exploding Kitten) ໃຫ້ໄດ້! ຜູ້ຫຼິ້ນຈະຕ້ອງໃຊ້ຄວາມສາມາດຂອງກາດຕ່າງໆ ເພື່ອປ້ອງກັນ, ຂ້າມ, ໂຈມຕີ ຫຼື ແກ້ງເພື່ອນຮ່ວມວົງ ຈົນເຫຼືອເຮົາເປັນຜູ້ຫຼິ້ນຄົນສຸດທ້າຍທີ່ຍັງບໍ່ໂດນລະເບີດ ຈຶ່ງຈະເປັນຜູ້ຊະນະ.'
                  : 'เป้าหมายเดียวในเกมนี้คือ "เอาตัวรอดจากตัวแมวระเบิด" (Exploding Kitten) ให้ได้! ผู้เล่นจะต้องใช้ความสามารถของการ์ดต่างๆ เพื่อป้องกัน, ข้ามเทิร์น, โจมตี หรือกลั่นแกล้งเพื่อนร่วมวง จนกระทั่งเหลือเราเป็นผู้เล่นคนสุดท้ายที่ยังไม่ระเบิด จึงจะเป็นผู้ชนะ.'}
              </p>
            </div>

            {/* Game Loops and Combat */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-8">
              {/* Turn Loop */}
              <div className="bg-slate-950/40 border border-white/[0.03] rounded-2xl lg:rounded-3xl p-4 lg:p-6 backdrop-blur-sm">
                <h3 className="text-sm lg:text-lg font-bold text-orange-400 flex items-center gap-2 mb-2 lg:mb-4 font-serif">
                  🔄 {language === 'la' ? 'ລູປການຫຼິ້ນແຕ່ລະເທີນ (Turn Loop)' : 'ลูปการเล่นแต่ละเทิร์น (Turn Loop)'}
                </h3>
                <div className="space-y-2">
                  <p className="text-xs lg:text-sm text-slate-400">
                    {language === 'la'
                      ? 'ໃນແຕ່ລະເທີນຂອງຜູ້ຫຼິ້ນ ຈະຕ້ອງດຳເນີນຕາມຂັ້ນຕອນດັ່ງນີ້:'
                      : 'ในแต่ละเทิร์นของผู้เล่น จะต้องดำเนินตามขั้นตอนดังนี้:'}
                  </p>
                  <ol className="space-y-2 text-xs lg:text-sm text-slate-300 list-decimal list-inside pl-1">
                    <li>
                      <span className="font-bold text-slate-100">{language === 'la' ? 'ຫຼິ້ນກາດຈາກເທິງມື:' : 'เล่นการ์ดจากบนมือ:'}</span>{' '}
                      {language === 'la'
                        ? 'ເລືອກຫຼິ້ນກາດເທິງມືກີ່ໃບກໍໄດ້ ເພື່ອສົ່ງຜົນຄວາມສາມາດ (ເຊັ່ນ ໂຈມຕີ, ຂ້າມ, ເບິ່ງອະນາຄົດ, ຂະໂມຍກາດ) ຫຼື ຈະບໍ່ຫຼິ້ນກາດເລີຍກໍໄດ້.'
                        : 'เลือกเล่นการ์ดบนมือคี่ใบก็ได้ เพื่อส่งผลความสามารถ (เช่น โจมตี, ข้าม, ดูอนาคต, ขโมยการ์ด) หรือจะไม่เล่นการ์ดเลยก็ได้'}
                    </li>
                    <li>
                      <span className="font-bold text-amber-400">{language === 'la' ? 'ຈົ່ວການົດ 1 ໃບ (ສຳຄັນ!):' : 'จั่วการ์ด 1 ใบ (สำคัญ!):'}</span>{' '}
                      {language === 'la'
                        ? 'ເມື່ອເຮັດແອັກຊັນສຳເລັດແລ້ວ ຜູ້ຫຼິ້ນຕ້ອງ "ຈົ່ວການົດ 1 ໃບຈາກກອງຈົ່ວ" ເພື່ອສິ້ນສຸດເທີນ. ຫາກຈົ່ວໄດ້ແມວລະເບີດ ຈະຕ້ອງມີ Defuse ເພື່ອກູ້ລະເບີດ ບໍ່ດັ່ງນັ້ນຈະແພ້ແລະອອກຈາກເກມທັນທີ.'
                        : 'เมื่อทำแอ็กชันเสร็จสิ้นแล้ว ผู้เล่นต้อง "จั่วการ์ด 1 ใบจากกองจั่ว" เพื่อสิ้นสุดเทิร์น หากจั่วได้แมวระเบิด จะต้องมี Defuse เพื่อกู้ระเบิด มิฉะนั้นจะแพ้และออกจากเกมทันที.'}
                    </li>
                  </ol>
                </div>
              </div>

              {/* Nope Combat */}
              <div className="bg-slate-950/40 border border-white/[0.03] rounded-2xl lg:rounded-3xl p-4 lg:p-6 backdrop-blur-sm">
                <h3 className="text-sm lg:text-lg font-bold text-rose-400 flex items-center gap-2 mb-2 lg:mb-4 font-serif">
                  🚫 {language === 'la' ? 'ກົດການໃຊ້ Nope (Nope Rules)' : 'กฎการใช้ Nope (Nope Rules)'}
                </h3>
                <div className="space-y-2">
                  <p className="text-xs lg:text-sm text-slate-300 leading-relaxed">
                    {language === 'la'
                      ? 'ກາດ Nope ສາມາດໃຊ້ແຊກແຊງການກະທຳຂອງຜູ້ຫຼິ້ນຄົນອື່ນໄດ້ທຸກເວລາ (ຍົກເວັ້ນປ້ອງກັນແມວລະເບີດ ຫຼື ກາດ Defuse) ເພື່ອຍົກເລີກຜົນຂອງກາດນັ້ນ.'
                      : 'การ์ด Nope สามารถใช้แทรกแซงการกระทำของผู้เล่นคนอื่นได้ทุกเวลา (ยกเว้นป้องกันแมวระเบิด หรือการ์ด Defuse) เพื่อยกเลิกผลของการ์ดนั้นๆ'}
                  </p>
                  <div className="bg-slate-900/60 border border-slate-850 p-3 lg:p-4 rounded-lg lg:rounded-xl">
                    <h5 className="text-[10px] lg:text-xs font-bold text-rose-400 mb-1">
                      ⛓️ {language === 'la' ? 'ການເຮັດ Nope Chaining (ເຊື່ອມໂຍງ)' : 'การทำ Nope Chaining (ลูกโซ่)'}
                    </h5>
                    <p className="text-[10px] lg:text-xs text-slate-400 leading-relaxed">
                      {language === 'la'
                        ? 'ເຮົາສາມາດໃຊ້ Nope ເພື່ອຍົກເລີກ Nope ຂອງຄົນອື່ນໄດ້ (Nope ຂອງ Nope ກາຍເປັນເຫັນດີ). ລະບົບມີເວລາໃຫ້ຕັດສິນໃຈ 5 ວິນາທີ ຫາກບໍ່ມີໃຜ Nope ກາດຈະສົ່ງຜົນທັນທີ.'
                        : 'เราสามารถใช้ Nope เพื่อยกเลิก Nope ของคนอื่นได้ (Nope ของ Nope กลายเป็นเห็นชอบ) ระบบจะมีเวลานับถอยหลัง 5 วินาที หากไม่มีใคร Nope การ์ดใบแรกสุดจะส่งผลทำงานทันที.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Defusal and Re-insertion */}
            <div className="bg-slate-950/40 border border-white/[0.03] rounded-2xl lg:rounded-3xl p-4 lg:p-6 backdrop-blur-sm">
              <h3 className="text-sm lg:text-lg font-bold text-emerald-400 flex items-center gap-2 mb-2 lg:mb-4 font-serif">
                🛠️ {language === 'la' ? 'ການກູ້ລະເບີດ ແລະ ແອບສອດລະເບີດ (Defusing & Re-inserting)' : 'การกู้ระเบิด และ แอบสอดระเบิด (Defusing & Re-inserting)'}
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-6 text-xs lg:text-sm text-slate-300">
                <div className="space-y-2">
                  <h5 className="font-bold text-slate-105">
                    1. {language === 'la' ? 'ໃຊ້ກາດ Defuse' : 'ใช้การ์ด Defuse'}
                  </h5>
                  <p className="text-slate-400 leading-relaxed text-xs">
                    {language === 'la'
                      ? 'ເມື່ອຈົ່ວໄດ້ແມວລະເບີດ, ລະບົບຈະຖາມຫາ Defuse ຫາກທ່ານມີ ລະບົບຈະກູ້ລະເບີດອັດຕະໂນມັດ ແລະ ໃຫ້ທ່ານເລືອກຕຳແໜ່ງທີ່ຈະເອົາແມວລະເບີດກັບເຂົ້າກອງ.'
                      : 'เมื่อจั่วได้แมวระเบิด ระบบจะถามหา Defuse หากท่านมี ระบบจะทําการใช้กู้ระเบิดโดยอัตโนมัติ และจะนําเข้าสู่ช่วงซ่อนแมวระเบิด.'}
                  </p>
                </div>
                <div className="space-y-2">
                  <h5 className="font-bold text-slate-105">
                    2. {language === 'la' ? 'ເລືອກຕຳແໜ່ງແອບສອດ (Slider)' : 'เลือกตำแหน่งแอบสอด (Slider)'}
                  </h5>
                  <p className="text-slate-400 leading-relaxed text-xs">
                    {language === 'la'
                      ? 'ທ່ານຈະມີເວລາ 15 ວິນາທີໃນການເລືອກວ່າ ຈະເອົາແມวລະເບີດໃສ່ໄວ້ໃສໃນກອງ (ເຊັ່ນ ໃສ່ໄວ້ໃບເທິງສຸດເພື່ອແກ້ງຄົນຖັດໄປ ຫຼື ໃສ່ໄວ້ໃບລຸ່ມສຸດເພື່ອຄວາມປອດໄພ) ໂດຍບໍ່ມີໃຜເຫັນ.'
                      : 'ท่านจะมีเวลา 15 วินาทีในการเลือกตำแหน่งผ่านสไลเดอร์ว่า จะสอดแมวระเบิดกลับเข้าไปตรงส่วนไหนของกองจั่วกลาง (เช่น วางบนสุดเพื่อวางยาคนถัดไป หรือแอบสอดไว้ลึกๆ) โดยไม่มีใครรู้.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Filter Bar */}
            <div className="p-2 lg:p-4 bg-slate-900/80 border-b border-slate-800 flex gap-1.5 lg:gap-2 overflow-x-auto custom-scrollbar">
              <button
                onClick={() => { sounds.play('click'); setFilterTheme('all'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold whitespace-nowrap transition ${
                  filterTheme === 'all' ? 'bg-amber-600 text-white shadow-[0_0_15px_rgba(245,158,11,0.3)]' : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800'
                }`}
              >
                {language === 'la' ? 'ທັງໝົດ (All)' : 'ทั้งหมด (All)'}
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTheme('danger'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold whitespace-nowrap transition ${
                  filterTheme === 'danger' ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/20' : 'bg-rose-950/30 text-rose-400 border border-rose-900/30 hover:bg-rose-900/50'
                }`}
              >
                ⚠️ {language === 'la' ? 'ອັນຕະລາຍ (Danger)' : 'อันตราย (Danger)'}
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTheme('action'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold whitespace-nowrap transition ${
                  filterTheme === 'action' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-blue-950/30 text-blue-400 border border-blue-900/30 hover:bg-blue-900/50'
                }`}
              >
                ⚡ {language === 'la' ? 'ຄວາມສາມາດ (Action)' : 'ความสามารถ (Action)'}
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTheme('cat'); }}
                className={`px-2.5 py-1.5 lg:px-4 lg:py-2 rounded-lg lg:rounded-xl text-[10px] lg:text-xs font-bold whitespace-nowrap transition ${
                  filterTheme === 'cat' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'bg-emerald-950/30 text-emerald-400 border border-emerald-900/30 hover:bg-emerald-900/50'
                }`}
              >
                🐱 {language === 'la' ? 'ແກ໊ງແມວ (Cats)' : 'แก๊งแมว (Cats)'}
              </button>
            </div>

            {/* Grid Area */}
            <div className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-8 place-items-center">
                {filteredCards.map((card) => (
                  <div 
                    key={card.type} 
                    onClick={() => {
                      sounds.play('click');
                      setSelectedCard(card);
                    }}
                    className="flex justify-center animate-in zoom-in-95 duration-500 shrink-0 relative cursor-pointer hover:scale-105 transition-transform w-[130px] h-[195px] sm:w-[180px] sm:h-[270px] lg:w-[240px] lg:h-[360px]"
                  >
                    <EKGalleryCard card={card} />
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
              <EKGalleryCard card={selectedCard} />
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
