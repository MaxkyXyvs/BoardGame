'use client';

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

const LobbyClient = dynamic(() => import('../../components/LobbyClient'), { ssr: false });

function LobbyContent() {
  const searchParams = useSearchParams();
  const roomId = (searchParams.get('room') || '').toUpperCase();

  if (!roomId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">
        ไม่พบรหัสห้อง กรุณากลับไปหน้าแรก
      </div>
    );
  }

  return <LobbyClient roomId={roomId} />;
}

export default function LobbyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">กำลังโหลด...</div>}>
      <LobbyContent />
    </Suspense>
  );
}
