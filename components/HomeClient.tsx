'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { getSocket } from '../utils/socket';
import { sounds } from '../utils/sounds';
import { useLanguage } from './LanguageContext';
import { assetPath } from '../utils/assetPath';

const RoleGallery = dynamic(() => import('./RoleGallery'), { ssr: false });
const DalmutiGallery = dynamic(() => import('./dalmuti/DalmutiGallery'), { ssr: false });
const EKGallery = dynamic(() => import('./ek/EKGallery'), { ssr: false });

const RANDOM_NAMES = [
  'Red', 'Blue', 'Crimson', 'Neon', 'Ghost', 'Shadow', 
  'Silver', 'Gold', 'Ruby', 'Emerald', 'Sapphire', 'Onyx', 
  'Jade', 'Cyan', 'Magenta', 'Violet', 'Amber', 'Coral'
];

export default function HomeClient() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [roomId, setRoomId] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [mode, setMode] = useState<'join' | 'create'>('join');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [showGallery, setShowGallery] = useState(false);
  const [showDalmutiGallery, setShowDalmutiGallery] = useState(false);
  const [showEKGallery, setShowEKGallery] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const { language, setLanguage } = useLanguage();

  useEffect(() => {
    const socket = getSocket();

    socket.on('room_created', (data: any) => {
      setLoading(false);
      const newRoomId = typeof data === 'string' ? data : data.roomId;
      const gameType = typeof data === 'string' ? 'werewolf' : data.gameType;
      
      if (gameType === 'exploding_kittens') {
        localStorage.setItem(`nickname_${newRoomId}`, name);
        router.push(`/ek?room=${encodeURIComponent(newRoomId)}`);
      } else if (gameType === 'dalmuti') {
        localStorage.setItem(`nickname_${newRoomId}`, name);
        router.push(`/dalmuti?room=${encodeURIComponent(newRoomId)}`);
      } else if (gameType === 'tienlen') {
        localStorage.setItem(`nickname_${newRoomId}`, name);
        router.push(`/tienlen?room=${encodeURIComponent(newRoomId)}`);
      } else if (gameType === 'spyfall') {
        localStorage.setItem(`nickname_${newRoomId}`, name);
        router.push(`/spyfall?room=${encodeURIComponent(newRoomId)}`);
      } else if (gameType === 'codenames') {
        localStorage.setItem(`nickname_${newRoomId}`, name);
        router.push(`/codenames?room=${encodeURIComponent(newRoomId)}`);
      } else if (gameType === 'forbidden') {
        localStorage.setItem(`nickname_${newRoomId}`, name);
        router.push(`/forbidden?room=${encodeURIComponent(newRoomId)}`);
      } else {
        router.push(`/moderator?room=${encodeURIComponent(newRoomId)}`);
      }
    });

    socket.on('join_success', (data: any) => {
      setLoading(false);
      const joinedRoomId = typeof data === 'string' ? data : data.roomId;
      const gameType = typeof data === 'string' ? 'werewolf' : data.gameType;
      
      localStorage.setItem(`nickname_${joinedRoomId}`, name);
      
      if (gameType === 'exploding_kittens') {
        router.push(`/ek?room=${encodeURIComponent(joinedRoomId)}`);
      } else if (gameType === 'dalmuti') {
        router.push(`/dalmuti?room=${encodeURIComponent(joinedRoomId)}`);
      } else if (gameType === 'tienlen') {
        router.push(`/tienlen?room=${encodeURIComponent(joinedRoomId)}`);
      } else if (gameType === 'spyfall') {
        router.push(`/spyfall?room=${encodeURIComponent(joinedRoomId)}`);
      } else if (gameType === 'codenames') {
        router.push(`/codenames?room=${encodeURIComponent(joinedRoomId)}`);
      } else if (gameType === 'forbidden') {
        router.push(`/forbidden?room=${encodeURIComponent(joinedRoomId)}`);
      } else {
        router.push(`/lobby?room=${encodeURIComponent(joinedRoomId)}`);
      }
    });

    socket.on('join_error', (msg: string) => {
      setLoading(false);
      setError(msg);
    });

    return () => {
      socket.off('room_created');
      socket.off('join_success');
      socket.off('join_error');
    };
  }, [name, router]);

  useEffect(() => {
    setRoomId(otp.join(''));
  }, [otp]);

  const handleRandomName = () => {
    const randomName = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    setName(randomName);
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      const pasted = value.slice(0, 6).toUpperCase().split('');
      const newOtp = [...otp];
      for (let i = 0; i < pasted.length; i++) {
        if (index + i < 6) newOtp[index + i] = pasted[i];
      }
      setOtp(newOtp);
      const nextEmpty = newOtp.findIndex(x => x === '');
      if (nextEmpty !== -1) {
        inputRefs.current[nextEmpty]?.focus();
      } else {
        inputRefs.current[5]?.focus();
      }
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value.toUpperCase();
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if ((selectedGame === 'exploding_kittens' || selectedGame === 'dalmuti' || selectedGame === 'tienlen' || selectedGame === 'spyfall' || selectedGame === 'codenames' || selectedGame === 'forbidden') && !name.trim()) {
      setError(language === 'la' ? 'ກະລຸນາໃສ່ຊື່ຫຼິ້ນຂອງເຈົ້າເພື່ອສ້າງຫ້ອງ' : 'กรุณากรอกชื่อเล่นของคุณเพื่อตั้งห้อง');
      return;
    }
    setLoading(true);
    setError('');
    const socket = getSocket();
    socket.emit('create_room', { gameType: selectedGame, name: name.trim() });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(language === 'la' ? 'ກະລຸນາໃສ່ຊື່ຫຼິ້ນຂອງເຈົ້າ' : 'กรุณากรอกชื่อเล่นของคุณ');
      return;
    }
    if (!roomId.trim() || roomId.length !== 6) {
      setError(language === 'la' ? 'ກະລຸນາໃສ່ລະຫັດຫ້ອງ 6 ຫຼັກ' : 'กรุณากรอกรหัสห้อง 6 หลัก');
      return;
    }
    setLoading(true);
    setError('');
    const socket = getSocket();
    socket.emit('join_room', { roomId: roomId.trim().toUpperCase(), name: name.trim() });
  };

  return (
    <div className="w-full flex flex-col items-center relative text-slate-200">
      
      {!selectedGame && (
        <>
          {/* Language Switcher Dropdown */}
      <div className="fixed top-4 right-4 z-[100]">
        <button 
          onClick={() => setShowLangMenu(!showLangMenu)}
          className="w-10 h-10 flex items-center justify-center bg-slate-900/80 backdrop-blur-md border border-slate-700 hover:border-slate-500 rounded-full text-slate-300 hover:text-white transition-all shadow-lg"
          title={language === 'la' ? 'ປ່ຽນພາສາ' : 'เปลี่ยนภาษา'}
        >
          <span className="text-xl">🌐</span>
        </button>
        
        {showLangMenu && (
          <div className="absolute top-12 right-0 mt-2 bg-slate-900/95 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] p-2 w-40 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
            <button 
              onClick={() => { setLanguage('th'); setShowLangMenu(false); }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${language === 'th' ? 'bg-blue-600/20 border border-blue-500/30 text-white' : 'border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
            >
              <span className="text-lg">🇹🇭</span>
              ภาษาไทย
            </button>
            <button 
              onClick={() => { setLanguage('la'); setShowLangMenu(false); }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${language === 'la' ? 'bg-blue-600/20 border border-blue-500/30 text-white' : 'border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
            >
              <span className="text-lg">🇱🇦</span>
              ພາສາລາວ
            </button>
          </div>
        )}
      </div>

      {/* HEADER SECTION */}
      <div className="w-full max-w-md text-center flex flex-col items-center gap-4 relative">

        <p className="text-sm font-medium text-slate-400 tracking-wide uppercase mt-1">
          {language === 'la' ? 'ເລືອກບອດເກມ' : 'Select a Board Game'}
        </p>
      </div>

          <div className="w-full mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          <button
            onClick={() => setSelectedGame('werewolf')}
            className="group relative flex flex-col items-center text-left bg-slate-900/60 border border-slate-800 hover:border-rose-500/50 rounded-3xl p-8 transition-all hover:shadow-[0_0_30px_rgba(244,63,94,0.15)] hover:-translate-y-1 overflow-hidden"
          >
            <div className="w-16 h-16 rounded-2xl bg-rose-950/50 border border-rose-500/30 flex items-center justify-center mb-6 shadow-inner overflow-hidden relative">
              <Image src={assetPath('/werewolf-icon.webp')} alt="Ultimate Werewolf" fill sizes="64px" className="object-cover" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2 w-full text-center">Ultimate Werewolf</h2>
            <p className="text-xs text-slate-400 text-center leading-relaxed">
              {language === 'la'
                ? 'ເກມຈັບຜິດລະດັບຕຳນານ ຄົ້ນຫາໝາປ່າທີ່ແຝງຕົວຢູ່ໃນໝູ່ບ້ານຂອງເຈົ້າ'
                : 'เกมบลัฟระดับตำนาน ค้นหาหมาป่าที่แฝงตัวอยู่ในหมู่บ้านของคุณ'}
            </p>
            <div className="mt-6 flex gap-2">
              <div className="px-4 py-1.5 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold tracking-wide">
                {language === 'la' ? 'ພ້ອມຫຼິ້ນ' : 'พร้อมเล่น'}
              </div>
            </div>
          </button>
 
          <button
            onClick={() => setSelectedGame('exploding_kittens')}
            className="group relative flex flex-col items-center text-left bg-slate-900/60 border border-slate-800 hover:border-amber-500/50 rounded-3xl p-8 transition-all hover:shadow-[0_0_30px_rgba(245,158,11,0.15)] hover:-translate-y-1 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none transition-all duration-300 group-hover:opacity-100 opacity-50" style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.15) 0%, rgba(245,158,11,0) 70%)' }}></div>
            <div className="w-16 h-16 rounded-2xl bg-amber-950/50 border border-amber-500/30 flex items-center justify-center mb-6 shadow-inner overflow-hidden relative">
              <Image src={assetPath('/exploding-kittens-icon.webp')} alt="Exploding Kittens" fill sizes="64px" className="object-cover" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2 w-full text-center">Exploding Kittens</h2>
            <p className="text-xs text-slate-400 text-center leading-relaxed">
              {language === 'la'
                ? 'ເກມແມວລະເບີດສຸດປ່ວນ! ຈົ່ວໄພ້ ວາງແຜນ ແລະ ເອົາຕົວລອດເປັນຄົນສຸດທ້າຍ'
                : 'เกมแมวระเบิดสุดป่วน! จับไพ่ วางแผน และพยายามเป็นผู้รอดชีวิตคนสุดท้าย'}
            </p>
            <div className="mt-6 flex gap-2">
              <div className="px-4 py-1.5 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold tracking-wide">
                {language === 'la' ? 'ພ້ອມຫຼິ້ນ' : 'พร้อมเล่น'}
              </div>
            </div>
          </button>
 
          <button
            onClick={() => setSelectedGame('dalmuti')}
            className="group relative flex flex-col items-center text-left bg-slate-900/60 border border-slate-800 hover:border-amber-500/50 rounded-3xl p-8 transition-all hover:shadow-[0_0_30px_rgba(245,158,11,0.15)] hover:-translate-y-1 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none transition-all duration-300 group-hover:opacity-100 opacity-50" style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.15) 0%, rgba(245,158,11,0) 70%)' }}></div>
            <div className="w-16 h-16 rounded-2xl bg-amber-950/50 border border-amber-500/30 flex items-center justify-center mb-6 shadow-inner overflow-hidden relative">
              <Image src={assetPath('/dalmuti-icon.webp')} alt="The Great Dalmuti" fill sizes="64px" className="object-cover" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2 w-full text-center">The Great Dalmuti</h2>
            <p className="text-xs text-slate-400 text-center leading-relaxed">
              {language === 'la'
                ? 'ເກມໄພ້ທາດສຸດຮາ! ຊິງຕຳແໜ່ງລາຊາ ຫຼື ຕ້ອງສົ່ງພາສີໃນຖານະທາດ'
                : 'เกมไพ่ทาสสุดฮา! ชิงตำแหน่งราชา หรือทนรับกรรมในฐานะทาส'}
            </p>
            <div className="mt-6 flex gap-2">
              <div className="px-4 py-1.5 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold tracking-wide">
                {language === 'la' ? 'ພ້ອມຫຼິ້ນ' : 'พร้อมเล่น'}
              </div>
            </div>
          </button>

          <button
            onClick={() => setSelectedGame('tienlen')}
            className="group relative flex flex-col items-center text-left bg-slate-900/60 border border-slate-800 hover:border-emerald-500/50 rounded-3xl p-8 transition-all hover:shadow-[0_0_30px_rgba(16,185,129,0.15)] hover:-translate-y-1 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none transition-all duration-300 group-hover:opacity-100 opacity-50" style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.15) 0%, rgba(16,185,129,0) 70%)' }}></div>
            <div className="w-16 h-16 rounded-2xl bg-emerald-950/50 border border-emerald-500/30 flex items-center justify-center mb-6 shadow-inner text-3xl">
              🃏
            </div>
            <h2 className="text-xl font-bold text-white mb-2 w-full text-center">
              {language === 'la' ? 'Tiến Lên (ໄພ້ສິບສາມ)' : 'Tiến Lên (ไพ่สิบสาม)'}
            </h2>
            <p className="text-xs text-slate-400 text-center leading-relaxed">
              {language === 'la'
                ? 'ເກມໄພ້ສິບສາມສຸດມັນ! ວາງແຜນ ຕັດແຕ້ມ 2 ບອມຄູ່ລຽງ ຊິງຜູ້ຊະນະ!'
                : 'เกมไพ่สิบสามสุดมันส์! วางแผน ตัดแต้ม 2 บอมบ์คู่เรียง ชิงตำแหน่งผู้ชนะ!'}
            </p>
            <div className="mt-6 flex gap-2">
              <div className="px-4 py-1.5 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold tracking-wide">
                {language === 'la' ? 'ພ້ອມຫຼິ້ນ' : 'พร้อมเล่น'}
              </div>
            </div>
          </button>

          <button
            onClick={() => setSelectedGame('spyfall')}
            className="group relative flex flex-col items-center text-left bg-slate-900/60 border border-slate-800 hover:border-cyan-500/50 rounded-3xl p-8 transition-all hover:shadow-[0_0_30px_rgba(6,182,212,0.15)] hover:-translate-y-1 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none transition-all duration-300 group-hover:opacity-100 opacity-50" style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.18) 0%, rgba(6,182,212,0) 70%)' }}></div>
            <div className="w-16 h-16 rounded-2xl bg-cyan-950/50 border border-cyan-500/30 flex items-center justify-center mb-6 shadow-inner text-3xl">
              🕵️
            </div>
            <h2 className="text-xl font-bold text-white mb-2 w-full text-center">
              {language === 'la' ? 'Spyfall (ຈັບສາຍລັບ)' : 'Spyfall (จับสายลับ)'}
            </h2>
            <p className="text-xs text-slate-400 text-center leading-relaxed">
              {language === 'la'
                ? '50 ສະຖານທີ່ 400 ບົດບາດ! ຊັກຖາມຈັບຜິດຫາສາຍລັບໃຫ້ເຈີ ກ່ອນສາຍລັບທາຍຖືກ!'
                : '50 สถานที่ 400 บทบาท! ซักถามจับผิดหาสายลับให้เจอ ก่อนสายลับทายสถานที่ถูก!'}
            </p>
            <div className="mt-6 flex gap-2">
              <div className="px-4 py-1.5 rounded-full bg-cyan-950/50 border border-cyan-500/30 text-cyan-400 text-[10px] font-bold tracking-wide">
                {language === 'la' ? 'ໃໝ່ • 50 ສະຖານທີ່' : 'ใหม่ • 50 สถานที่'}
              </div>
            </div>
          </button>

          <button
            onClick={() => setSelectedGame('codenames')}
            className="group relative flex flex-col items-center text-left bg-slate-900/60 border border-slate-800 hover:border-indigo-500/50 rounded-3xl p-8 transition-all hover:shadow-[0_0_30px_rgba(99,102,241,0.18)] hover:-translate-y-1 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none transition-all duration-300 group-hover:opacity-100 opacity-50" style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, rgba(99,102,241,0) 70%)' }}></div>
            <div className="w-16 h-16 rounded-2xl bg-indigo-950/50 border border-indigo-500/30 flex items-center justify-center mb-6 shadow-inner text-3xl">
              🔐
            </div>
            <h2 className="text-xl font-bold text-white mb-2 w-full text-center">
              {language === 'la' ? 'Codenames (ລະຫັດລັບ)' : 'Codenames (รหัสลับ)'}
            </h2>
            <p className="text-xs text-slate-400 text-center leading-relaxed">
              {language === 'la'
                ? 'ແບ່ງ 2 ທີມແດງ vs ນ້ຳເງິນ! ໃບ້ 1 ຄຳໃຫ້ລູກທີມທາຍ 25 ໃບ ລະວັງຄຳສີດຳ!'
                : 'แบ่ง 2 ทีมแดง vs น้ำเงิน! ใบ้ 1 คำให้ลูกทีมทายคำ 25 ใบ ระวังคำสีดำ!'}
            </p>
            <div className="mt-6 flex gap-2">
              <div className="px-4 py-1.5 rounded-full bg-indigo-950/50 border border-indigo-500/30 text-indigo-300 text-[10px] font-bold tracking-wide">
                {language === 'la' ? 'ໃໝ່ • 250 ຄຳ' : 'ใหม่ • 250 คำไทย'}
              </div>
            </div>
          </button>

          <button
            onClick={() => setSelectedGame('forbidden')}
            className="group relative flex flex-col items-center text-left font-lao bg-slate-900/60 border border-slate-800 hover:border-fuchsia-500/50 rounded-3xl p-8 transition-all hover:shadow-[0_0_30px_rgba(217,70,239,0.18)] hover:-translate-y-1 overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none transition-all duration-300 group-hover:opacity-100 opacity-50" style={{ background: 'radial-gradient(circle, rgba(217,70,239,0.18) 0%, rgba(217,70,239,0) 70%)' }}></div>
            <div className="w-16 h-16 rounded-2xl bg-fuchsia-950/50 border border-fuchsia-500/30 flex items-center justify-center mb-6 shadow-inner text-3xl">
              🙊
            </div>
            <h2 className="text-xl font-bold text-white mb-2 w-full text-center">ຄຳຕ້ອງຫ້າມ (ລາວ)</h2>
            <p className="text-xs text-slate-400 text-center leading-relaxed">
              ເກມຄຳຕ້ອງຫ້າມພາສາລາວ 130 ຄຳ! ເຫັນຄຳຂອງໝູ່ໝົດ ຍົກເວັ້ນຄຳຕົວເອງ!
            </p>
            <div className="mt-6 flex gap-2">
              <div className="px-4 py-1.5 rounded-full bg-fuchsia-950/50 border border-fuchsia-500/30 text-fuchsia-300 text-[10px] font-bold tracking-wide">
                ໃໝ່ • ພາສາລາວ
              </div>
            </div>
          </button>
        </div>
        </>
      )}

      {selectedGame && (selectedGame === 'werewolf' || selectedGame === 'exploding_kittens' || selectedGame === 'dalmuti' || selectedGame === 'tienlen' || selectedGame === 'spyfall' || selectedGame === 'codenames' || selectedGame === 'forbidden') && (
        <div className="w-full max-w-md flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center w-full">
            <button
              onClick={() => {
                setSelectedGame(null);
                setError('');
              }}
              className="text-xs font-bold text-slate-400 hover:text-white transition flex items-center gap-1"
            >
              <span>←</span> {language === 'la' ? 'ກັບໄປໜ້າເລືອກເກມ' : 'กลับไปหน้าเลือกเกม'}
            </button>

            {(selectedGame === 'werewolf' || selectedGame === 'dalmuti' || selectedGame === 'exploding_kittens') && (
              <button
                onClick={() => {
                  if (selectedGame === 'dalmuti') {
                    setShowDalmutiGallery(true);
                  } else if (selectedGame === 'exploding_kittens') {
                    setShowEKGallery(true);
                  } else {
                    setShowGallery(true);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 hover:bg-slate-800 text-slate-300 font-bold text-xs transition-all flex items-center gap-2 shadow-md"
              >
                {selectedGame === 'werewolf'
                  ? (language === 'la' ? 'ຄູ່ມືບົດບາດ (Role Gallery)' : 'คู่มือบทบาท (Role Gallery)')
                  : (language === 'la' ? 'ຄູ່ມືໄພ້ (Card Gallery)' : 'คู่มือไพ่ (Card Gallery)')}
              </button>
            )}
          </div>

          <div className="text-center flex flex-col items-center">
            <div className={`w-12 h-12 rounded-full border flex items-center justify-center mb-2 shadow-lg overflow-hidden relative ${
              selectedGame === 'werewolf' ? 'border-rose-500/30 bg-rose-950/30 shadow-rose-500/30' : 
              selectedGame === 'dalmuti' ? 'border-amber-500/30 bg-amber-950/30 shadow-amber-500/30' : 
              selectedGame === 'tienlen' ? 'border-emerald-500/30 bg-emerald-950/30 shadow-emerald-500/30' :
              selectedGame === 'spyfall' ? 'border-cyan-500/30 bg-cyan-950/30 shadow-cyan-500/30' :
              selectedGame === 'codenames' ? 'border-indigo-500/30 bg-indigo-950/30 shadow-indigo-500/30' :
              selectedGame === 'forbidden' ? 'border-fuchsia-500/30 bg-fuchsia-950/30 shadow-fuchsia-500/30' :
              'border-amber-500/30 bg-amber-950/30 shadow-amber-500/30'
            }`}>
              {selectedGame === 'exploding_kittens' ? (
                <Image src={assetPath('/exploding-kittens-icon.webp')} alt="Exploding Kittens" fill sizes="48px" className="object-cover" />
              ) : selectedGame === 'werewolf' ? (
                <Image src={assetPath('/werewolf-icon.webp')} alt="Ultimate Werewolf" fill sizes="48px" className="object-cover" />
              ) : selectedGame === 'dalmuti' ? (
                <Image src={assetPath('/dalmuti-icon.webp')} alt="The Great Dalmuti" fill sizes="48px" className="object-cover" />
              ) : selectedGame === 'spyfall' ? (
                <span className="text-2xl">🕵️</span>
              ) : selectedGame === 'codenames' ? (
                <span className="text-2xl">🔐</span>
              ) : selectedGame === 'forbidden' ? (
                <span className="text-2xl">🙊</span>
              ) : (
                <span className="text-2xl">🃏</span>
              )}
            </div>
            <h2 className={`text-2xl font-black text-white ${selectedGame === 'forbidden' ? 'font-lao' : ''}`}>
              {selectedGame === 'werewolf' ? 'Ultimate Werewolf' : 
               selectedGame === 'dalmuti' ? 'The Great Dalmuti' : 
               selectedGame === 'tienlen' ? 'เตี๊ยนเลน / Tiến Lên' :
               selectedGame === 'spyfall' ? 'Spyfall (จับสายลับ)' :
               selectedGame === 'codenames' ? 'Codenames (รหัสลับ)' :
               selectedGame === 'forbidden' ? 'ຄຳຕ້ອງຫ້າມ (ພາສາລາວ)' :
               'Exploding Kittens'}
            </h2>
            <span className="text-[10px] mt-2 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
              {language === 'la' ? 'ລະບົບບອດເກມພາສາລາວ • Noto Sans Lao' : 'การ์ดและ UI ภาษาไทย'}
            </span>
          </div>

          <div className="w-full bg-slate-900/60 border border-slate-800 p-1.5 rounded-xl flex gap-1">
            <button
              onClick={() => { setMode('join'); setError(''); }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                mode === 'join'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              📱 {language === 'la' ? 'ເຂົ້າຮ່ວມຫຼິ້ນເກມ' : 'เข้าร่วมเล่นเกม'}
            </button>
            <button
              onClick={() => { setMode('create'); setError(''); }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                mode === 'create'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              🖥️ {language === 'la' ? 'ສ້າງຫ້ອງເກມ (Host)' : 'สร้างห้องเกม (Host)'}
            </button>
          </div>

          <div className="w-full glass-panel rounded-2xl p-6 border border-white/[0.05] shadow-2xl bg-slate-900/80 backdrop-blur-md">
            {mode === 'join' ? (
              <form onSubmit={handleJoinRoom} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs text-slate-400 font-medium">
                      {language === 'la' ? 'ຊື່ຫຼິ້ນຂອງເຈົ້າ' : 'ชื่อเล่นของคุณ'}
                    </label>
                    <button
                      type="button"
                      onClick={handleRandomName}
                      className="text-[10px] text-rose-400 hover:text-rose-300 font-medium px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 transition flex items-center gap-1"
                    >
                      🎲 {language === 'la' ? 'ສຸ່ມຊື່' : 'สุ่มชื่อภาษาอังกฤษ'}
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder={language === 'la' ? 'ໃສ່ຊື່ຫຼິ້ນ (ລາວ/ໄທ/ອັງກິດ)' : 'กรอกชื่อเล่น (ภาษาไทย/อังกฤษ)'}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500/60 rounded-xl px-4 py-3 text-sm text-white focus:outline-none placeholder-slate-600 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-medium">
                    {language === 'la' ? 'ລະຫັດຫ້ອງ (6 ຫຼັກ)' : 'รหัสห้อง (6 หลัก)'}
                  </label>
                  <div className="flex gap-2 justify-between">
                    {otp.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => { inputRefs.current[index] = el; }}
                        type="text"
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        disabled={loading}
                        className="w-full aspect-square bg-slate-950 border border-slate-800 focus:border-rose-500/60 rounded-xl text-xl text-center text-white font-mono uppercase focus:outline-none transition shadow-inner"
                        placeholder="-"
                      />
                    ))}
                  </div>
                </div>

                {error && <p className="text-xs text-rose-400 mt-1 text-center font-medium">⚠️ {error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs py-3.5 px-6 rounded-xl transition flex items-center justify-center gap-2 mt-2 shadow-lg shadow-rose-600/20"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    language === 'la' ? 'ເຂົ້າຮ່ວມຫ້ອງຫຼິ້ນເກມ' : 'เข้าร่วมห้องรับรอง'
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCreateRoom} className="flex flex-col gap-4">
                <div className="text-center py-2">
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {selectedGame === 'werewolf' 
                      ? 'คุณจะได้รับบทเป็นผู้ดำเนินรายการ (Moderator) เพื่อควบคุมคิวคืน/วัน ดูบทบาทของทุกคน และรันความสามารถโดยมี AI ช่วยบรรยายเสียง'
                      : selectedGame === 'dalmuti'
                      ? 'คุณจะสร้างห้องสำหรับเล่นเกม The Great Dalmuti และเข้าร่วมเล่นเป็นคนแรกในฐานะหัวหน้าห้อง'
                      : selectedGame === 'tienlen'
                      ? 'คุณจะสร้างห้องสำหรับเล่นเกมไพ่สิบสาม (เตี๊ยนเลน / Tien Len) และเข้าร่วมเล่นเป็นคนแรกในฐานะหัวหน้าห้อง'
                      : selectedGame === 'spyfall'
                      ? 'คุณจะสร้างห้องสำหรับเล่น Spyfall (จับสายลับ — 50 สถานที่ 400 บทบาท) และร่วมเล่นด้วยได้ทันทีโดยไม่ต้องมีกรรมการ'
                      : selectedGame === 'codenames'
                      ? 'คุณจะสร้างห้องสำหรับเล่น Codenames (รหัสลับ — แบ่งทีมแดง vs น้ำเงิน) และร่วมเล่นด้วยได้ทันทีโดยไม่ต้องมีกรรมการ'
                      : selectedGame === 'forbidden'
                      ? 'ສ້າງຫ້ອງເກມຄຳຕ້ອງຫ້າມພາສາລາວ (Noto Sans Lao) — ທຸກຄົນຈະເຫັນຄຳຂອງໝູ່ໝົດ ຍົກເວັ້ນຄຳຂອງຕົວເອງ!'
                      : 'คุณจะสร้างห้องสำหรับเล่นเกมแมวระเบิด และเข้าร่วมเล่นเป็นคนแรกในฐานะหัวหน้าห้อง'}
                  </p>
                </div>

                {(selectedGame === 'exploding_kittens' || selectedGame === 'dalmuti' || selectedGame === 'tienlen' || selectedGame === 'spyfall' || selectedGame === 'codenames' || selectedGame === 'forbidden') && (
                  <div className="flex flex-col gap-1.5 border-b border-slate-800 pb-4 mb-2">
                    <div className="flex justify-between items-center">
                      <label className="text-xs text-slate-400 font-medium">
                        {language === 'la' ? 'ຊື່ຫຼິ້ນຂອງເຈົ້າ' : 'ชื่อเล่นของคุณ'}
                      </label>
                      <button
                        type="button"
                        onClick={handleRandomName}
                        className="text-[10px] text-amber-400 hover:text-amber-300 font-medium px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 transition flex items-center gap-1"
                      >
                        🎲 {language === 'la' ? 'ສຸ່ມຊື່' : 'สุ่มชื่อภาษาอังกฤษ'}
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={15}
                      placeholder={language === 'la' ? 'ໃສ່ຊື່ຫຼິ້ນ (ລາວ/ໄທ/ອັງກິດ)' : 'กรอกชื่อเล่น (ภาษาไทย/อังกฤษ)'}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={loading}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 rounded-xl px-4 py-3 text-sm text-white focus:outline-none placeholder-slate-600 transition"
                    />
                  </div>
                )}

                {error && <p className="text-xs text-rose-400 text-center font-medium">⚠️ {error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs py-3.5 px-6 rounded-xl transition flex items-center justify-center gap-2 mt-2 shadow-lg shadow-blue-600/20"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    selectedGame === 'werewolf'
                      ? (language === 'la' ? 'ສ້າງຫ້ອງຜູ້ດຳເນີນເກມໃໝ່' : 'สร้างห้องผู้ดำเนินรายการใหม่')
                      : (language === 'la' ? 'ສ້າງຫ້ອງເກມໃໝ່' : 'สร้างห้องเกมใหม่')
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {showGallery && <RoleGallery onClose={() => setShowGallery(false)} />}
      {showDalmutiGallery && <DalmutiGallery onClose={() => setShowDalmutiGallery(false)} />}
      {showEKGallery && <EKGallery onClose={() => setShowEKGallery(false)} />}
    </div>
  );
}
