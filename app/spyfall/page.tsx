'use client';

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

const SpyfallGameClient = dynamic(() => import('../../components/spyfall/SpyfallGameClient'), { ssr: false });

function SpyfallGameContent() {
  const searchParams = useSearchParams();
  const roomId = (searchParams.get('room') || '').toUpperCase();

  if (!roomId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">
        ไม่พบรหัสห้อง กรุณากลับไปหน้าแรก
      </div>
    );
  }

  return <SpyfallGameClient roomId={roomId} />;
}

export default function SpyfallGamePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">กำลังโหลด...</div>}>
      <SpyfallGameContent />
    </Suspense>
  );
}
