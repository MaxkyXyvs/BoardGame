'use client';

import React, { useEffect, useRef, useState } from 'react';

type Theme = 'amber' | 'orange' | 'purple' | 'green';

interface LandscapeGuardProps {
  children: React.ReactNode;
  theme?: Theme;
}

const THEMES: Record<Theme, {
  bg: string; border: string; text: string; subtext: string;
  icon: string; glow: string; ring: string;
}> = {
  amber: {
    bg: 'from-[#0f0a00] to-[#1a1000]',
    border: 'border-[#f0c040]/30',
    text: 'text-[#f0c040]',
    subtext: 'text-[#f0c040]/60',
    icon: '👑',
    glow: 'shadow-[0_0_40px_rgba(240,192,64,0.15)]',
    ring: 'ring-[#f0c040]/20',
  },
  orange: {
    bg: 'from-slate-950 to-amber-950',
    border: 'border-amber-600/30',
    text: 'text-amber-500',
    subtext: 'text-amber-500/60',
    icon: '🐱',
    glow: 'shadow-[0_0_40px_rgba(245,158,11,0.15)]',
    ring: 'ring-amber-500/20',
  },
  purple: {
    bg: 'from-slate-950 to-purple-950',
    border: 'border-purple-600/30',
    text: 'text-purple-400',
    subtext: 'text-purple-400/60',
    icon: '🐺',
    glow: 'shadow-[0_0_40px_rgba(147,51,234,0.15)]',
    ring: 'ring-purple-500/20',
  },
  green: {
    bg: 'from-[#051c05] to-[#0a2d0a]',
    border: 'border-[#10b981]/30',
    text: 'text-[#34d399]',
    subtext: 'text-[#34d399]/60',
    icon: '🃏',
    glow: 'shadow-[0_0_40px_rgba(16,185,129,0.15)]',
    ring: 'ring-[#10b981]/20',
  },
};

export default function LandscapeGuard({ children, theme = 'amber' }: LandscapeGuardProps) {
  const [isPortrait, setIsPortrait] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [overlayDismissed, setOverlayDismissed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const colors = THEMES[theme];

  useEffect(() => {
    const check = () => {
      const mobile = Math.min(window.innerWidth, window.innerHeight) < 600;
      const portrait = window.innerHeight > window.innerWidth;
      setIsMobile(mobile);
      setIsPortrait(portrait);
      if (!portrait) setOverlayDismissed(false);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  // ── Touch event translator for CSS-rotated portrait mode ─────────────────────
  // The container is rotated -90° CCW around bottom-left:
  //   physical screen Y axis → element X axis
  //   physical screen X axis → element -Y axis
  //
  // So to scroll content "down" visually (increase element X scroll),
  // the user swipes UP physically (negative physical Y delta).
  // We translate touch Y → scrollLeft to make this natural.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isMobile || !isPortrait) return;

    let startY = 0;
    let startScrollLeft = 0;
    let startScrollTop = 0;

    const onTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
      startScrollLeft = el.scrollLeft;
      startScrollTop = el.scrollTop;
    };

    const onTouchMove = (e: TouchEvent) => {
      const deltaY = e.touches[0].clientY - startY;

      if (Math.abs(deltaY) > 5) {
        // If the content overflows horizontally, use scrollLeft.
        if (el.scrollWidth > el.clientWidth) {
          el.scrollLeft = startScrollLeft - deltaY;
        }
        // If the content overflows vertically, use scrollTop.
        if (el.scrollHeight > el.clientHeight) {
          el.scrollTop = startScrollTop - deltaY;
        }
        e.preventDefault();
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
    };
  }, [isMobile, isPortrait]);

  // ── Desktop / tablet ─────────────────────────────────────────────────────────
  if (!isMobile) return <>{children}</>;

  // ── Mobile Landscape (device actually rotated) ────────────────────────────────
  if (!isPortrait) {
    return (
      <div style={{ position: 'fixed', inset: 0, overflow: 'auto', WebkitOverflowScrolling: 'touch' }}>
        {children}
      </div>
    );
  }

  // ── Mobile Portrait (CSS-rotate the game) ────────────────────────────────────
  //
  // Correct rotation math (verified):
  //   • Position: bottom:0, left:0
  //   • Width = 100svh (screen height → landscape width)
  //   • Height = 100svw (screen width → landscape height)
  //   • transform-origin: bottom left
  //   • rotate(-90deg)
  //
  // This maps corners exactly to fill the screen:
  //   Element BL → screen (0, 0)     Element BR → screen (0, screen_h)
  //   Element TL → screen (w, 0)     Element TR → screen (w, screen_h)
  //
  // For scrolling: overflow-x:auto on the rotated container.
  // Physical Y swipe → translates to scrollLeft via the touch handler above.
  return (
    <>
      {/* ── CSS-rotated game container ── */}
      <div
        ref={containerRef}
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          width: '100svh',
          height: '100svw',
          transformOrigin: 'bottom left',
          transform: 'rotate(-90deg)',
          touchAction: 'none',
          WebkitOverflowScrolling: 'touch',
          overflowX: 'auto',
          overflowY: 'auto',
          zIndex: 0,
        }}
      >
        {/* Inner wrapper: min-width ensures element X can overflow for scrolling */}
        <div
          style={(() => {
            // Default inner styles
            const base: any = { minWidth: '100%', minHeight: '100svw', display: 'flex', flexDirection: 'column' };
            // When rotated for mobile (portrait devices rotated into landscape), shrink card vars
            if (isPortrait && isMobile) {
              return Object.assign(base, {
                ['--card-min']: '40px',
                ['--card-vw']: '8vw',
                ['--card-max']: '64px',
                ['--card-overlap']: '-10px',
                ['--card-lift']: '-10px',
                ['--playcard-min']: '48px',
                ['--playcard-vw']: '10vw',
                ['--playcard-max']: '84px',
                ['--playcard-overlap']: '-12px',
                // Dalmuti sizing overrides
                ['--dalmuti-card-min']: '36px',
                ['--dalmuti-card-vw']: '9vw',
                ['--dalmuti-card-max']: '50px',
                ['--dalmuti-playcard-min']: '40px',
                ['--dalmuti-playcard-vw']: '8vw',
                ['--dalmuti-playcard-max']: '56px',
                ['--dalmuti-hand-height']: '105px',
              });
            }
            return base;
          })()}
        >
          {children}
        </div>
      </div>

      {/* ── Overlay hint ── */}
      {!overlayDismissed && (
        <div
          className={`fixed inset-0 z-50 bg-gradient-to-br ${colors.bg} flex flex-col items-center justify-center gap-5 p-8`}
          style={{ touchAction: 'none' }}
        >
          <div className={`relative flex items-center justify-center w-28 h-28 rounded-3xl border-2 ${colors.border} ${colors.glow} bg-black/30`}>
            <span
              className="text-5xl"
              style={{ display: 'inline-block', animation: 'rotateHint 2.5s ease-in-out infinite' }}
            >
              📱
            </span>
            <span
              className={`absolute text-3xl ${colors.text}`}
              style={{ right: '-24px', top: '50%', animation: 'bounceRight 1.2s ease-in-out infinite' }}
            >
              ↩
            </span>
          </div>

          <div className="text-center">
            <p className={`text-2xl font-black ${colors.text} mb-2`}>หมุนหน้าจอ</p>
            <p className={`text-sm ${colors.subtext} leading-relaxed`}>
              เกมนี้เล่นแนวนอนดีที่สุดครับ<br />
              กรุณาหมุนมือถือ หรือกดปุ่มด้านล่าง
            </p>
          </div>

          <div className="text-4xl animate-pulse">{colors.icon}</div>

          <button
            onClick={() => setOverlayDismissed(true)}
            className={`mt-2 px-6 py-3 rounded-2xl border-2 ${colors.border} ${colors.text} font-bold text-sm bg-black/30 active:scale-95 transition-transform ring-4 ${colors.ring}`}
          >
            เล่นเลย (โหมดแนวนอน) →
          </button>

          <p className={`text-[10px] ${colors.subtext} text-center max-w-xs`}>
            * ถ้าหมุนแล้วจอไม่หมุน ให้ปลดล็อก Rotation บน Control Center ของ iPhone
          </p>
        </div>
      )}
    </>
  );
}
