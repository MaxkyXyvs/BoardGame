import React, { useState, useMemo } from 'react';
import { Role } from '../types';
import { ROLES } from '../utils/roles';

interface DeckBuilderProps {
  playerCount: number;
  selectedRoles: Role[];
  onChange: (roles: Role[]) => void;
}

const PRESETS = [
  {
    name: 'มือใหม่ (5-7 คน)',
    roles: ['werewolf', 'seer', 'bodyguard', 'villager', 'villager', 'villager', 'villager']
  },
  {
    name: 'มาตรฐาน (8-12 คน)',
    roles: ['werewolf', 'werewolf', 'alpha_wolf', 'seer', 'bodyguard', 'witch', 'hunter', 'mayor', 'tanner', 'villager', 'villager', 'villager']
  },
  {
    name: 'หมาป่าดุเดือด (10-15 คน)',
    roles: ['werewolf', 'alpha_wolf', 'mystic_wolf', 'wolf_cub', 'seer', 'bodyguard', 'witch', 'hunter', 'spellcaster', 'tough_guy', 'seer_apprentice', 'mason', 'mason', 'tanner', 'serial_killer']
  },
  {
    name: 'อลเวงกลางสัปดาห์ (15+ คน)',
    roles: [
      'werewolf', 'werewolf', 'alpha_wolf', 'sorcerer', 'dire_wolf',
      'seer', 'bodyguard', 'witch', 'hunter', 'cupid', 'mayor', 'gravedigger',
      'tanner', 'serial_killer', 'cult_leader', 'pied_piper', 'zombie', 'wild_child'
    ]
  }
];

export default function DeckBuilder({ playerCount, selectedRoles, onChange }: DeckBuilderProps) {
  const [activeTab, setActiveTab] = useState<'werewolf' | 'villager' | 'neutral'>('werewolf');
  const [searchQuery, setSearchQuery] = useState('');

  // Map selectedRoles to a count table for quick lookups
  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of selectedRoles) {
      counts[r.id] = (counts[r.id] || 0) + 1;
    }
    return counts;
  }, [selectedRoles]);

  // Filter roles based on active tab and search query
  const filteredRoles = useMemo(() => {
    return ROLES.filter(role => {
      const matchesTab = role.team === activeTab;
      const matchesSearch =
        role.nameTh.toLowerCase().includes(searchQuery.toLowerCase()) ||
        role.nameEn.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [activeTab, searchQuery]);

  const addRole = (roleId: string) => {
    const roleObj = ROLES.find(r => r.id === roleId);
    if (roleObj) {
      onChange([...selectedRoles, roleObj]);
    }
  };

  const removeRole = (roleId: string) => {
    const index = selectedRoles.findIndex(r => r.id === roleId);
    if (index !== -1) {
      const newRoles = [...selectedRoles];
      newRoles.splice(index, 1);
      onChange(newRoles);
    }
  };

  const applyPreset = (presetRoleIds: string[]) => {
    const newRoles: Role[] = [];
    presetRoleIds.forEach(id => {
      const r = ROLES.find(item => item.id === id);
      if (r) newRoles.push(r);
    });
    onChange(newRoles);
  };

  const clearDeck = () => {
    onChange([]);
  };

  const applyAutoBalance = () => {
    const count = playerCount;
    if (count < 1) {
      onChange([]);
      return;
    }
    const roleIds: string[] = [];
    const wolfCount = Math.max(1, Math.floor(count / 3));
    
    // Add Wolves
    for (let i = 0; i < wolfCount; i++) {
      if (i === 1 && count >= 10) roleIds.push('alpha_wolf');
      else if (i === 2 && count >= 15) roleIds.push('mystic_wolf');
      else roleIds.push('werewolf');
    }
    
    // Add special village and neutral roles
    let goodAdded = 0;
    const remaining = count - roleIds.length;
    
    if (remaining > goodAdded) { roleIds.push('seer'); goodAdded++; }
    if (count >= 5 && remaining > goodAdded) { roleIds.push('bodyguard'); goodAdded++; }
    if (count >= 7 && remaining > goodAdded) { roleIds.push('witch'); goodAdded++; }
    if (count >= 8 && remaining > goodAdded) { roleIds.push('hunter'); goodAdded++; }
    if (count >= 9 && remaining > goodAdded) { roleIds.push('tanner'); goodAdded++; }
    if (count >= 10 && remaining >= goodAdded + 2) { roleIds.push('mason', 'mason'); goodAdded += 2; }
    if (count >= 12 && remaining > goodAdded) { roleIds.push('mayor'); goodAdded++; }
    
    // Fill the rest with villagers
    while (roleIds.length < count) {
      roleIds.push('villager');
    }
    
    // Shuffle the array nicely before applying (optional, but good for UX)
    for (let i = roleIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [roleIds[i], roleIds[j]] = [roleIds[j], roleIds[i]];
    }
    
    applyPreset(roleIds);
  };

  return (
    <div className="w-full glass-panel rounded-2xl p-6 flex flex-col gap-6">
      {/* Top Header & Preset Templates */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-white/[0.06] pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            🎴 จัดสับสำรับบทบาท (Deck Builder)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            เลือกบทบาทให้ครบเท่ากับจำนวนผู้เล่นที่รอดเพื่อเริ่มสับแจก
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => applyPreset(p.roles)}
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-rose-950/20 hover:border-rose-500/40 text-slate-300 hover:text-white transition"
            >
              {p.name}
            </button>
          ))}
          <button
            onClick={applyAutoBalance}
            className="text-xs px-3 py-1.5 rounded-lg border border-indigo-500/30 bg-indigo-950/20 hover:bg-indigo-500/30 text-indigo-300 hover:text-white transition flex items-center gap-1 shadow-[0_0_10px_rgba(99,102,241,0.2)]"
          >
            <span>⚖️</span> จัดสมดุลอัตโนมัติ ({playerCount} คน)
          </button>
          <button
            onClick={clearDeck}
            className="text-xs px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-950/20 hover:bg-red-500/30 text-red-300 transition"
          >
            ล้างทั้งหมด
          </button>
        </div>
      </div>

      {/* Live Counter Tracker */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 flex justify-between items-center">
          <span className="text-xs text-slate-400 font-medium">ผู้เล่นในห้อง</span>
          <span className="text-lg font-bold text-blue-400">{playerCount} คน</span>
        </div>
        <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 flex justify-between items-center">
          <span className="text-xs text-slate-400 font-medium">การ์ดบทบาทที่เลือก</span>
          <span className={`text-lg font-bold ${selectedRoles.length === playerCount ? 'text-green-400' : 'text-rose-400'}`}>
            {selectedRoles.length} ใบ
          </span>
        </div>
        <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 flex justify-between items-center">
          <span className="text-xs text-slate-400 font-medium">สถานะสัดส่วน</span>
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
            {selectedRoles.length === playerCount ? 'พร้อมเริ่มแล้ว ✓' : `ต้องการเพิ่มอีก ${playerCount - selectedRoles.length} บทบาท`}
          </span>
        </div>
      </div>

      {/* Tab Control & Search */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-950/60 p-2 rounded-xl border border-slate-800">
        <div className="flex w-full sm:w-auto gap-1">
          <button
            onClick={() => setActiveTab('werewolf')}
            className={`flex-1 sm:flex-none text-xs px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'werewolf'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/20'
                : 'text-slate-400 hover:bg-slate-900'
            }`}
          >
            🐺 ทีมหมาป่า ({ROLES.filter(r => r.team === 'werewolf').length})
          </button>
          <button
            onClick={() => setActiveTab('villager')}
            className={`flex-1 sm:flex-none text-xs px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'villager'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                : 'text-slate-400 hover:bg-slate-900'
            }`}
          >
            🏡 ทีมชาวบ้าน ({ROLES.filter(r => r.team === 'villager').length})
          </button>
          <button
            onClick={() => setActiveTab('neutral')}
            className={`flex-1 sm:flex-none text-xs px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'neutral'
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/20'
                : 'text-slate-400 hover:bg-slate-900'
            }`}
          >
            🎭 ทีมที่สาม ({ROLES.filter(r => r.team === 'neutral').length})
          </button>
        </div>

        <input
          type="text"
          placeholder="ค้นหาบทบาทด้วยภาษาไทย/อังกฤษ..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full sm:w-64 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500/70"
        />
      </div>

      {/* Grid of Roles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[360px] overflow-y-auto pr-1">
        {filteredRoles.map(role => {
          const count = roleCounts[role.id] || 0;
          return (
            <div
              key={role.id}
              className={`p-3 rounded-xl border flex flex-col justify-between gap-2 transition ${
                count > 0
                  ? role.team === 'werewolf'
                    ? 'border-rose-500/40 bg-rose-950/10'
                    : role.team === 'villager'
                    ? 'border-blue-500/40 bg-blue-950/10'
                    : 'border-amber-500/40 bg-amber-950/10'
                  : 'border-slate-800 bg-slate-900/40'
              }`}
            >
              <div>
                <div className="flex justify-between items-start gap-1">
                  <h4 className="text-xs font-bold text-white tracking-wide">{role.nameTh}</h4>
                  <span className="text-[9px] font-mono opacity-50 uppercase">{role.nameEn}</span>
                </div>
                <p className="text-[10px] text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                  {role.descriptionTh}
                </p>
              </div>

              <div className="flex justify-between items-center mt-1 pt-2 border-t border-white/[0.04]">
                <span className="text-[9px] text-slate-500 font-mono">
                  Priority: {role.nightPriority === -1 ? 'None' : `#${role.nightPriority}`}
                </span>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => removeRole(role.id)}
                    disabled={count === 0}
                    className="w-6 h-6 rounded bg-slate-800 border border-slate-700 flex items-center justify-center text-xs hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 text-white font-bold"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold text-white min-w-[12px] text-center">{count}</span>
                  <button
                    onClick={() => addRole(role.id)}
                    className="w-6 h-6 rounded bg-slate-850 border border-slate-700 flex items-center justify-center text-xs hover:bg-slate-750 text-white font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredRoles.length === 0 && (
          <div className="col-span-full py-8 text-center text-xs text-slate-500">
            ไม่พบข้อมูลบทบาทลับจากการระบุค้นหา
          </div>
        )}
      </div>
    </div>
  );
}
