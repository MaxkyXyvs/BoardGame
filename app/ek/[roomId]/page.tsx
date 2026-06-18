import React from 'react';
import dynamic from 'next/dynamic';

const EKGameClient = dynamic(() => import('../../../components/ek/EKGameClient'), { ssr: false });
const LandscapeGuard = dynamic(() => import('../../../components/LandscapeGuard'), { ssr: false });

export default function EKGamePage({ params }: { params: { roomId: string } }) {
  return (
    <main className="min-h-screen bg-[#2b1010] text-[#fde4cf] overflow-hidden relative">
      {/* Board game table texture: subtle dotted pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#ef4444 2px, transparent 2px)', backgroundSize: '32px 32px' }}></div>
      
      {/* Client Component for socket logic and rendering */}
      <div className="relative z-10 h-screen flex flex-col">
        <LandscapeGuard theme="orange">
          <EKGameClient roomId={params.roomId.toUpperCase()} />
        </LandscapeGuard>
      </div>
    </main>
  );
}
