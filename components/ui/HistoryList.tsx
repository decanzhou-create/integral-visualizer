'use client';

import { useStore } from '@/lib/store';
import type { VisualizationMode, SerializableState } from '@/lib/types';

const MODE_ICONS: Record<VisualizationMode, string> = {
  'integral': '∫',
  'vector-field': '⇀',
  'line-integral': '∮',
  'surface-integral': '∯',
};

function describeSnapshot(s: SerializableState): string {
  const mode = MODE_ICONS[s.visualizationMode] || '?';

  if (s.visualizationMode === 'integral') {
    return `${mode} ${s.integralType === 'double' ? '∬' : '∭'} ${s.funcExpr}`;
  }
  if (s.visualizationMode === 'vector-field') {
    return `${mode} [${s.vectorField?.components.join(', ') || ''}]`;
  }
  if (s.visualizationMode === 'line-integral') {
    return `${mode} r(t)`;
  }
  if (s.visualizationMode === 'surface-integral') {
    return `${mode} r(u,v)`;
  }
  return `${mode}`;
}

export default function HistoryList() {
  const history = useStore((s) => s.history);
  const pushHistory = useStore((s) => s.pushHistory);
  const restoreHistory = useStore((s) => s.restoreHistory);
  const clearHistory = useStore((s) => s.clearHistory);

  const handleRestore = (index: number) => {
    pushHistory(); // re-save current before restoring
    restoreHistory(index);
  };

  if (history.length === 0) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-purple-300 tracking-wide border-b border-purple-900/30 pb-2">
          历史记录
        </h2>
        <p className="text-xs text-slate-600 text-center py-4">
          操作后会在此自动记录，可随时回退
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-purple-300 tracking-wide border-b border-purple-900/30 pb-2">
          历史记录
        </h2>
        <button
          onClick={clearHistory}
          className="text-[10px] text-slate-500 hover:text-red-400 transition-colors min-h-[28px]"
        >
          清空
        </button>
      </div>

      <div className="space-y-1 max-h-[300px] overflow-y-auto">
        {history.map((snap, idx) => (
          <button
            key={idx}
            onClick={() => handleRestore(idx)}
            className="w-full text-left bg-slate-800 hover:bg-slate-700/60 rounded-lg px-3 py-2.5
                       flex items-center gap-3 transition-colors group min-h-[44px]"
          >
            <span className="text-sm shrink-0 w-6 text-center">
              {MODE_ICONS[snap.visualizationMode]}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-300 truncate">
                {describeSnapshot(snap)}
              </p>
            </div>
            <span className="text-[10px] text-slate-600 shrink-0">
              {idx === 0 ? '最新' : `#${idx + 1}`}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
