import React from 'react';
import HomeClient from '../components/HomeClient';

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden bg-slate-950">
      {/* Background ambient lighting - High performance radial-gradient instead of heavy filter: blur */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, rgba(99,102,241,0) 70%)' }}></div>
      <div className="absolute bottom-1/4 left-1/4 w-80 h-80 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, rgba(59,130,246,0) 70%)' }}></div>

      <div className="w-full max-w-4xl flex flex-col items-center gap-8 z-10">
        
        {/* Main Hub Header */}
        <div className="text-center flex flex-col items-center">
          <h1 className="text-5xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-500 drop-shadow-lg mb-2">
            BOARDGAME
          </h1>
          <p className="text-xs font-mono uppercase tracking-[0.3em] text-slate-400">
            Multiplayer Party Hub
          </p>
        </div>

        {/* Client Interactive Section */}
        <HomeClient />

        {/* Footer info */}
        <p className="text-[10px] text-slate-600 text-center mt-8">
          Boardgame Hub © 2026. Real-time Multiplayer Platform.
        </p>
      </div>
    </main>
  );
}
