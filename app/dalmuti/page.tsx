'use client';

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

const DalmutiGameClient = dynamic(() => import('../../components/dalmuti/DalmutiGameClient'), { ssr: false });
const LandscapeGuard = dynamic(() => import('../../components/LandscapeGuard'), { ssr: false });

function DalmutiGameContent() {
  const searchParams = useSearchParams();
  const roomId = (searchParams.get('room') || '').toUpperCase();

  if (!roomId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">
        ไม่พบรหัสห้อง กรุณากลับไปหน้าแรก
      </div>
    );
  }

  return (
    <LandscapeGuard theme="amber">
      <DalmutiGameClient roomId={roomId} />
    </LandscapeGuard>
  );
}

export default function DalmutiGamePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">กำลังโหลด...</div>}>
      <DalmutiGameContent />
    </Suspense>
  );
}
