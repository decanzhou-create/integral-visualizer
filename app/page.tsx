'use client';

import { useState } from 'react';
import LeftPanel from '@/components/layout/LeftPanel';
import CenterCanvas from '@/components/layout/CenterCanvas';
import RightPanel from '@/components/layout/RightPanel';
import HamburgerMenu from '@/components/layout/HamburgerMenu';
import MobileDrawer from '@/components/layout/MobileDrawer';
import BottomSheet from '@/components/layout/BottomSheet';

type MobilePanel = 'left' | 'right' | null;

export default function Home() {
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);

  const handleToggle = (panel: 'left' | 'right') => {
    setMobilePanel((prev) => (prev === panel ? null : panel));
  };

  const handleClose = () => setMobilePanel(null);

  return (
    <>
      <main className="h-full w-full grid grid-cols-1 lg:grid-cols-[280px_1fr_320px]">
        {/* Left Panel — desktop only */}
        <aside className="hidden lg:block overflow-hidden bg-slate-950/60">
          <LeftPanel />
        </aside>

        {/* Center — 3D Canvas, full width on mobile */}
        <section className="h-full min-h-0">
          <CenterCanvas />
        </section>

        {/* Right Panel — desktop only */}
        <aside className="hidden lg:block overflow-hidden bg-slate-950/60">
          <RightPanel />
        </aside>
      </main>

      {/* Mobile overlays */}
      <HamburgerMenu onToggle={handleToggle} />
      <MobileDrawer open={mobilePanel === 'left'} onClose={handleClose} />
      <BottomSheet open={mobilePanel === 'right'} onClose={handleClose} />
    </>
  );
}
