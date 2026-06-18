'use client';

import React, { useState } from 'react';
import { ROLES } from '../utils/roles';
import RoleCard from './RoleCard';
import { sounds } from '../utils/sounds';
import { Role } from '../types';

interface RoleGalleryProps {
  onClose: () => void;
}

export default function RoleGallery({ onClose }: RoleGalleryProps) {
  const [activeTab, setActiveTab] = useState<'rules' | 'roles'>('rules');
  const [filterTeam, setFilterTeam] = useState<'all' | 'werewolf' | 'villager' | 'neutral'>('all');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  const filteredRoles = ROLES.filter((r) => filterTeam === 'all' || r.team === filterTeam);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="w-full max-w-6xl h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden relative">
        
        {/* Header */}
        <div className="p-6 border-b border-white/[0.05] flex flex-col md:flex-row justify-between md:items-center gap-4 bg-slate-950/50">
          <div>
            <h2 className="text-2xl font-black text-white tracking-wider flex items-center gap-3">
              🐺 คู่มือและบทบาท (Rules & Roles)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              ทำความเข้าใจกติกาการเล่น และบทบาทหน้าที่ของแต่ละตัวละครในเกม Ultimate Werewolf
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Tabs */}
            <div className="bg-slate-950 p-1.5 rounded-2xl border border-slate-850 flex gap-1">
              <button
                onClick={() => { sounds.play('click'); setActiveTab('rules'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
                  activeTab === 'rules'
                    ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                📜 วิธีการเล่น (How to Play)
              </button>
              <button
                onClick={() => { sounds.play('click'); setActiveTab('roles'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
                  activeTab === 'roles'
                    ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                🃏 รายการบทบาท (Roles)
              </button>
            </div>

            <button
              onClick={() => {
                sounds.play('click');
                onClose();
              }}
              className="w-10 h-10 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 flex items-center justify-center transition shrink-0"
            >
              ✕
            </button>
          </div>
        </div>

        {activeTab === 'rules' ? (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 custom-scrollbar">
            {/* Goal Card */}
            <div className="bg-slate-950/40 border border-white/[0.03] rounded-3xl p-6 md:p-8 backdrop-blur-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-rose-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />
              <h3 className="text-xl font-bold text-rose-400 flex items-center gap-2 mb-4 font-serif">
                🎯 เป้าหมายการเล่น (Game Goal)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-5">
                  <h4 className="font-bold text-blue-400 mb-2 flex items-center gap-2">
                    🛡️ ฝ่ายชาวบ้าน (Villagers)
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    เป้าหมายคือสืบหาตัวตนของหมาป่าที่แฝงตัวอยู่ในหมู่บ้าน และทำการโหวตแขวนคอหมาป่าทั้งหมดให้หมดไปจากหมู่บ้านเพื่อชนะเกม
                  </p>
                </div>
                <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-5">
                  <h4 className="font-bold text-rose-400 mb-2 flex items-center gap-2">
                    🐺 ฝ่ายหมาป่า (Werewolves)
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    เป้าหมายคือแฝงตัวเป็นชาวบ้านทั่วไปในเวลากลางวัน และเลือกลอบสังหารชาวบ้านในเวลากลางคืน จนกระทั่งจำนวนหมาป่าเหลือเท่ากับหรือมากกว่าจำนวนชาวบ้านที่รอดชีวิต
                  </p>
                </div>
              </div>
            </div>

            {/* Game Cycles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Night Phase */}
              <div className="bg-slate-950/40 border border-white/[0.03] rounded-3xl p-6 backdrop-blur-sm">
                <h3 className="text-lg font-bold text-indigo-400 flex items-center gap-2 mb-4 font-serif">
                  🌙 เฟสกลางคืน (Night Phase)
                </h3>
                <div className="space-y-4">
                  <p className="text-sm text-slate-400">
                    เป็นเวลาที่ผู้เล่นทุกคนปิดตา (ระบบจะเข้าสู่โหมดหน้าจอสีดำ) และบทบาทที่มีความสามารถจะลืมตาตื่นขึ้นมาทำหน้าที่ของตัวเองตามลำดับ:
                  </p>
                  <ol className="space-y-3 text-sm text-slate-300 list-decimal list-inside pl-1">
                    <li>
                      <span className="font-bold text-slate-100">ผู้ทำนาย (Seer):</span> ตื่นขึ้นมาเลือกตรวจสอบผู้เล่น 1 คนว่าเป็นหมาป่าหรือไม่
                    </li>
                    <li>
                      <span className="font-bold text-slate-100">หมาป่า (Werewolves):</span> ตื่นขึ้นมาร่วมกันโหวตเลือกเหยื่อที่จะสังหาร 1 คน
                    </li>
                    <li>
                      <span className="font-bold text-slate-100">ผู้พิทักษ์ (Bodyguard):</span> ตื่นขึ้นมาเลือกปกป้องผู้เล่น 1 คนจากการโจมตี (ห้ามปกป้องคนเดิมซ้ำสองคืนติดต่อกัน)
                    </li>
                    <li>
                      <span className="font-bold text-slate-100">บทบาทพิเศษอื่นๆ:</span> ทำงานต่อตามการตั้งค่าห้อง
                    </li>
                  </ol>
                </div>
              </div>

              {/* Day Phase */}
              <div className="bg-slate-950/40 border border-white/[0.03] rounded-3xl p-6 backdrop-blur-sm">
                <h3 className="text-lg font-bold text-amber-400 flex items-center gap-2 mb-4 font-serif">
                  ☀️ เฟสกลางวัน (Day Phase)
                </h3>
                <div className="space-y-4">
                  <p className="text-sm text-slate-400">
                    เป็นเวลาที่ทุกคนตื่นขึ้นมารับทราบข่าวคราวและร่วมกันปรึกษาหารือเพื่อหาตัวหมาป่า:
                  </p>
                  <ul className="space-y-3 text-sm text-slate-300 list-disc list-inside pl-1">
                    <li>
                      <span className="font-bold text-slate-100">ประกาศคนตาย:</span> ระบบจะแจ้งให้ทราบว่าผู้เล่นคนใดถูกหมาป่าสังหารเมื่อคืนที่ผ่านมา (ผู้ที่ตายจะไม่มีสิทธิ์พูดหรือโหวตอีกต่อไป)
                    </li>
                    <li>
                      <span className="font-bold text-slate-100">ร่วมสนทนา:</span> ผู้เล่นที่เหลือรอดชีวิตทำการสืบสวน พูดคุย และให้ข้อมูลเพื่อจับพิรุธ
                    </li>
                    <li>
                      <span className="font-bold text-slate-100">การเสนอชื่อและโหวต:</span> ผู้เล่นร่วมโหวตเลือกผู้เล่นต้องสงสัยเพื่อนำไปประหารชีวิต (แขวนคอ) โดยเสียงโหวตเกินครึ่งหนึ่งของจำนวนผู้เล่นที่เหลืออยู่
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Strategic Tips */}
            <div className="bg-slate-950/40 border border-white/[0.03] rounded-3xl p-6 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-emerald-400 flex items-center gap-2 mb-4 font-serif">
                💡 คำแนะนำเพิ่มเติม (Tips & Strategies)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300">
                <div className="space-y-2">
                  <h5 className="font-bold text-slate-100">🗣️ การโกหกและการสังเกต</h5>
                  <p className="text-slate-400 leading-relaxed">
                    หมาป่าจำเป็นต้องแอบอ้างบทบาทของชาวบ้านเพื่อเอาชีวิตรอด ในขณะที่ชาวบ้านต้องคอยจับผิดพิรุธในการพูด น้ำเสียง หรือพฤติกรรมการโหวต
                  </p>
                </div>
                <div className="space-y-2">
                  <h5 className="font-bold text-slate-100">🛡️ การปกป้องข้อมูล</h5>
                  <p className="text-slate-400 leading-relaxed">
                    บทบาทสำคัญอย่าง Seer หรือ Bodyguard ไม่ควรเปิดเผยตัวตนเร็วเกินไป เพราะจะตกเป็นเป้าหมายของหมาป่าทันทีในคืนถัดไป
                  </p>
                </div>
                <div className="space-y-2">
                  <h5 className="font-bold text-slate-100">⚖️ พลังแห่งการโหวต</h5>
                  <p className="text-slate-400 leading-relaxed">
                    อย่างดออกเสียงโดยไม่จำเป็น การโหวตคืออาวุธเดียวของฝ่ายชาวบ้านในการกำจัดหมาป่าในแต่ละวัน
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Filter Bar */}
            <div className="p-4 bg-slate-900/80 border-b border-white/[0.05] flex gap-2 overflow-x-auto">
              <button
                onClick={() => { sounds.play('click'); setFilterTeam('all'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  filterTeam === 'all' ? 'bg-slate-700 text-white' : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800'
                }`}
              >
                ออล (All)
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTeam('werewolf'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  filterTeam === 'werewolf' ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/20' : 'bg-rose-950/30 text-rose-400 border border-rose-900/30 hover:bg-rose-900/50'
                }`}
              >
                🐺 ฝ่ายหมาป่า (Werewolf)
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTeam('villager'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  filterTeam === 'villager' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-blue-950/30 text-blue-400 border border-blue-900/30 hover:bg-blue-900/50'
                }`}
              >
                🛡️ ฝ่ายชาวบ้าน (Villager)
              </button>
              <button
                onClick={() => { sounds.play('click'); setFilterTeam('neutral'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  filterTeam === 'neutral' ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/20' : 'bg-amber-950/30 text-amber-400 border border-amber-900/30 hover:bg-amber-900/50'
                }`}
              >
                🎭 ฝ่ายที่ 3 (Neutral/Solo)
              </button>
            </div>

            {/* Grid Area */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 place-items-center">
                {filteredRoles.map((role) => (
                  <div 
                    key={role.id} 
                    onClick={() => {
                      sounds.play('click');
                      setSelectedRole(role);
                    }}
                    className="flex justify-center animate-in zoom-in-95 duration-500 shrink-0 relative cursor-pointer hover:scale-105 transition-transform"
                    style={{ width: '240px', height: '360px' }}
                  >
                    <RoleCard role={role} revealed={true} />
                  </div>
                ))}
              </div>
              
              {filteredRoles.length === 0 && (
                <div className="text-center text-slate-500 py-20">
                  ไม่มีข้อมูลบทบาทในหมวดหมู่นี้
                </div>
              )}
            </div>
          </>
        )}
        
        {/* Selected Role Modal Overlay */}
        {selectedRole && (
          <div 
            className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200"
            onClick={() => {
              sounds.play('click');
              setSelectedRole(null);
            }}
          >
            <div 
              className="relative"
              style={{ width: '320px', height: '480px' }}
              onClick={(e) => e.stopPropagation()} // prevent closing when clicking the card itself
            >
              <button 
                onClick={() => {
                  sounds.play('click');
                  setSelectedRole(null);
                }}
                className="absolute -top-12 right-0 md:-right-12 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
              >
                ✕
              </button>
              <RoleCard role={selectedRole} revealed={true} />
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
