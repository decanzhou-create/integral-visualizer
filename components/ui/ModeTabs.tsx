'use client';

import { useStore } from '@/lib/store';
import type { VisualizationMode } from '@/lib/types';

const TABS: { mode: VisualizationMode; label: string; icon: string }[] = [
  { mode: 'integral', label: '积分', icon: '∫' },
  { mode: 'vector-field', label: '向量场', icon: '⇀' },
  { mode: 'line-integral', label: '曲线积分', icon: '∮' },
  { mode: 'surface-integral', label: '曲面积分', icon: '∯' },
];

export default function ModeTabs() {
  const mode = useStore((s) => s.visualizationMode);
  const setMode = useStore((s) => s.setVisualizationMode);

  return (
    <div role="tablist" aria-label="可视化模式" className="flex items-center gap-1 bg-ink-800/80 backdrop-blur rounded-xl p-1 border border-ink-600/50">
      {TABS.map((tab) => {
        const active = mode === tab.mode;
        return (
          <button
            key={tab.mode}
            role="tab"
            aria-selected={active}
            aria-label={tab.label}
            onClick={() => setMode(tab.mode)}
            className={`flex items-center gap-1.5 px-3 py-2 min-h-[44px] min-w-[44px] justify-center rounded-lg text-xs font-medium transition-all duration-200 ${
              active
                ? 'bg-brass text-ink-900 shadow-lg shadow-amber-700/20'
                : 'text-stone-500 hover:text-stone-300 hover:bg-ink-700'
            }`}
          >
            <span className="text-sm">{tab.icon}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
