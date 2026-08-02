'use client';

import { useState, Suspense, useEffect } from 'react';
import dynamic from 'next/dynamic';
import LeftPanel from '@/components/layout/LeftPanel';
import CenterCanvas from '@/components/layout/CenterCanvas';
import RightPanel from '@/components/layout/RightPanel';
import { useStore } from '@/lib/store';
import { ToastProvider } from '@/components/ui/Toast';

const HamburgerMenu = dynamic(() => import('@/components/layout/HamburgerMenu'), { ssr: false });
const MobileDrawer = dynamic(() => import('@/components/layout/MobileDrawer'), { ssr: false });
const BottomSheet = dynamic(() => import('@/components/layout/BottomSheet'), { ssr: false });

type MobilePanel = 'left' | 'right' | null;

export default function Home() {
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const leftOpen = useStore((s) => s.uiState.leftPanelOpen);
  const rightOpen = useStore((s) => s.uiState.rightPanelOpen);
  const colorScheme = useStore((s) => s.colorScheme);

  // Apply color scheme as data-theme on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorScheme);
  }, [colorScheme]);

  const handleToggle = (panel: 'left' | 'right') => {
    setMobilePanel((prev) => (prev === panel ? null : panel));
  };

  const handleClose = () => setMobilePanel(null);

  return (
    <ToastProvider>
      <main className="h-full w-full">
        {/* Desktop layout */}
        <div className="hidden lg:flex h-full w-full">
          {/* Left panel + its toggle */}
          <div className="relative h-full" style={{ flex: leftOpen ? '0 0 280px' : '0 0 0px', transition: 'flex 0.3s' }}>
            <div
              className="h-full overflow-hidden bg-slate-950/60 transition-all duration-300"
              style={{ width: leftOpen ? '280px' : '0px' }}
            >
              <div style={{ width: '280px', height: '100%' }}>
                <LeftPanel />
              </div>
            </div>
            {/* Toggle button - always visible, outside overflow-hidden */}
            <button
              onClick={() => useStore.getState().toggleUI('left')}
              className="absolute top-1/2 -translate-y-1/2 z-30 w-9 h-20 rounded-r-lg
                bg-ink-800/90 backdrop-blur border border-ink-600/60
                text-stone-300 hover:text-brass hover:border-brass/60 hover:bg-ink-700/90
                flex items-center justify-center cursor-pointer
                shadow-lg shadow-black/30 transition-all duration-300"
              style={{ right: '-36px' }}
              title={leftOpen ? '收起左面板' : '展开左面板'}
            >
              <span className="text-sm">{leftOpen ? '◀' : '▶'}</span>
            </button>
          </div>

          {/* Center */}
          <div className="flex-1 h-full min-w-0 relative">
            <CenterCanvas />
          </div>

          {/* Right panel + its toggle */}
          <div className="relative h-full" style={{ flex: rightOpen ? '0 0 320px' : '0 0 0px', transition: 'flex 0.3s' }}>
            {/* Toggle button - always visible, outside overflow-hidden */}
            <button
              onClick={() => useStore.getState().toggleUI('right')}
              className="absolute top-1/2 -translate-y-1/2 z-30 w-9 h-20 rounded-l-lg
                bg-ink-800/90 backdrop-blur border border-ink-600/60
                text-stone-300 hover:text-brass hover:border-brass/60 hover:bg-ink-700/90
                flex items-center justify-center cursor-pointer
                shadow-lg shadow-black/30 transition-all duration-300"
              style={{ left: '-36px' }}
              title={rightOpen ? '收起右面板' : '展开右面板'}
            >
              <span className="text-sm">{rightOpen ? '▶' : '◀'}</span>
            </button>
            <div
              className="h-full overflow-hidden bg-slate-950/60 transition-all duration-300"
              style={{ width: rightOpen ? '320px' : '0px' }}
            >
              <div style={{ width: '320px', height: '100%' }}>
                <RightPanel />
              </div>
            </div>
          </div>
        </div>

        {/* Mobile: single column */}
        <div className="lg:hidden h-full">
          <section className="h-full min-h-0 relative">
            <CenterCanvas />
          </section>
        </div>
      </main>

      {/* Mobile overlays */}
      <Suspense fallback={null}>
        <HamburgerMenu onToggle={handleToggle} />
        <MobileDrawer open={mobilePanel === 'left'} onClose={handleClose} />
        <BottomSheet open={mobilePanel === 'right'} onClose={handleClose} />
      </Suspense>
    </ToastProvider>
  );
}
