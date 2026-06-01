'use client';

import dynamic from 'next/dynamic';
import ModeTabs from '@/components/ui/ModeTabs';

const Scene = dynamic(() => import('@/components/canvas/Scene'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center" style={{ background: 'var(--ink-deep)' }}>
      <div className="text-brass/40 animate-pulse text-sm">
        ⏳ 加载 3D 引擎...
      </div>
    </div>
  ),
});

export default function CenterCanvas() {
  return (
    <div className="h-full w-full relative">
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10">
        <ModeTabs />
      </div>
      <Scene />
    </div>
  );
}
