import React from 'react';
import dynamic from 'next/dynamic';

const DalmutiGameClient = dynamic(() => import('../../../components/dalmuti/DalmutiGameClient'), { ssr: false });
const LandscapeGuard = dynamic(() => import('../../../components/LandscapeGuard'), { ssr: false });

export default function DalmutiGamePage({ params }: { params: { roomId: string } }) {
  return (
    <LandscapeGuard theme="amber">
      <DalmutiGameClient roomId={params.roomId} />
    </LandscapeGuard>
  );
}
