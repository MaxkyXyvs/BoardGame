import React from 'react';
import dynamic from 'next/dynamic';

const LobbyClient = dynamic(() => import('../../../components/LobbyClient'), { ssr: false });

export default function LobbyPage({ params }: { params: { roomId: string } }) {
  return <LobbyClient roomId={params.roomId} />;
}
