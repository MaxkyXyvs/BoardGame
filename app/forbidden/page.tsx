'use client';

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

const ForbiddenGameClient = dynamic(() => import('../../components/forbidden/ForbiddenGameClient'), { ssr: false });

function ForbiddenGameContent() {
  const searchParams = useSearchParams();
  const roomId = (searchParams.get('room') || '').toUpperCase();

  if (!roomId) {
    return (
      <div className="min-h-screen font-lao flex items-center justify-center bg-slate-950 text-slate-300">
        ບໍ່ພົບລະຫັດຫ້ອງ ກະລຸນາກັບໄປໜ້າຫຼັກ
      </div>
    );
  }

  return <ForbiddenGameClient roomId={roomId} />;
}

export default function ForbiddenGamePage() {
  return (
    <Suspense fallback={<div className="min-h-screen font-lao flex items-center justify-center bg-slate-950 text-slate-300">ກຳລັງໂຫຼດ...</div>}>
      <ForbiddenGameContent />
    </Suspense>
  );
}
