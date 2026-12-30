import React from 'react';
import Image from 'next/image';
import HomeClient from '../components/HomeClient';
import { assetPath } from '../utils/assetPath';

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden bg-slate-950">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(240,192,64,0.08) 0%, rgba(240,192,64,0) 70%)' }}></div>
      <div className="absolute bottom-1/4 left-1/4 w-80 h-80 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.07) 0%, rgba(99,102,241,0) 70%)' }}></div>

      <div className="w-full max-w-4xl flex flex-col items-center gap-8 z-10">
        
        {/* Main Hub Header */}
        <div className="text-center flex flex-col items-center gap-3">
          {/* Dalmuti Logo Icon */}
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(240,192,64,0.25)] border border-[#f0c040]/20">
            <Image
              src={assetPath('/dalmuti-icon.webp')}
              alt="BoardGame Logo"
              fill
              className="object-cover"
              priority
              unoptimized
            />
          </div>
          <h1 className="text-5xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-[#f0c040] via-amber-300 to-yellow-500 drop-shadow-lg">
            BOARD GAME
          </h1>
          <p className="text-xs font-mono uppercase tracking-[0.3em] text-slate-400">
            Multiplayer Party Hub
          </p>
        </div>

        {/* Client Interactive Section */}
        <HomeClient />

        {/* Footer info */}
        <p className="text-[10px] text-slate-600 text-center mt-8">
          BoardGame © 2026. Real-time Multiplayer Platform.
        </p>
      </div>
    </main>
  );
}
