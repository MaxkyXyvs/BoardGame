import React from 'react';
import dynamic from 'next/dynamic';

const TienLenGameClient = dynamic(() => import('../../../components/tienlen/TienLenGameClient'), { ssr: false });
const LandscapeGuard = dynamic(() => import('../../../components/LandscapeGuard'), { ssr: false });

export default function TienLenGamePage({ params }: { params: { roomId: string } }) {
  return (
    <LandscapeGuard theme="green">
      <TienLenGameClient roomId={params.roomId} />
    </LandscapeGuard>
  );
}
