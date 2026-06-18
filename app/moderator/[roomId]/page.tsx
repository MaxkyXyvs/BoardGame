import React from 'react';
import dynamic from 'next/dynamic';

const ModeratorClient = dynamic(() => import('../../../components/ModeratorClient'), { ssr: false });

export default function ModeratorPage({ params }: { params: { roomId: string } }) {
  return <ModeratorClient roomId={params.roomId} />;
}
