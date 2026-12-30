'use client';

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

const EKGameClient = dynamic(() => import('../../components/ek/EKGameClient'), { ssr: false });
const LandscapeGuard = dynamic(() => import('../../components/LandscapeGuard'), { ssr: false });

function EKGameContent() {
  const searchParams = useSearchParams();
  const roomId = (searchParams.get('room') || '').toUpperCase();

  if (!roomId) {
    return (
      <div className="flex items-center justify-center h-full text-slate-300">
        ไม่พบรหัสห้อง กรุณากลับไปหน้าแรก
      </div>
    );
  }

  return (
    <LandscapeGuard theme="orange">
      <EKGameClient roomId={roomId} />
    </LandscapeGuard>
  );
}

export default function EKGamePage() {
  return (
    <main className="min-h-screen bg-[#2b1010] text-[#fde4cf] overflow-hidden relative">
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#ef4444 2px, transparent 2px)', backgroundSize: '32px 32px' }}></div>
      <div className="relative z-10 h-screen flex flex-col">
        <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-300">กำลังโหลด...</div>}>
          <EKGameContent />
        </Suspense>
      </div>
    </main>
  );
}
