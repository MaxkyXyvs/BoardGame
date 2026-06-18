import React from 'react';
import dynamic from 'next/dynamic';

const GameClient = dynamic(() => import('../../../components/GameClient'), { ssr: false });

export default function GamePage({ params }: { params: { roomId: string } }) {
  return <GameClient roomId={params.roomId} />;
}
