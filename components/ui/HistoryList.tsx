'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import type { VisualizationMode, SerializableState } from '@/lib/types';

const MODE_ICONS: Record<VisualizationMode, string> = {
  'integral': '∫',
  'vector-field': '⇀',
  'line-integral': '∮',
  'surface-integral': '∯',
};

interface DiffEntry {
  key: string;
  from: string;
  to: string;
}

function diffSnapshot(snap: SerializableState): DiffEntry[] {
  const current = useStore.getState();
  const diffs: DiffEntry[] = [];

  if (snap.visualizationMode !== current.visualizationMode) {
    diffs.push({ key: '模式', from: snap.visualizationMode, to: current.visualizationMode });
  }
  if (snap.coordinateSystem !== current.coordinateSystem) {
    diffs.push({ key: '坐标系', from: snap.coordinateSystem, to: current.coordinateSystem });
  }
  if (snap.integralType !== current.integralType) {
    diffs.push({ key: '积分类型', from: snap.integralType, to: current.integralType });
  }
  if (snap.funcExpr !== current.funcExpr) {
    diffs.push({ key: '函数', from: snap.funcExpr, to: current.funcExpr });
  }
  if (snap.domainConstraint !== current.domainConstraint) {
    diffs.push({
      key: '区域约束',
      from: snap.domainConstraint ?? '无',
      to: current.domainConstraint ?? '无',
    });
  }
  const sb = snap.bounds;
  const cb = current.bounds;
  if (sb.xMin !== cb.xMin || sb.xMax !== cb.xMax || sb.yMin !== cb.yMin || sb.yMax !== cb.yMax) {
    diffs.push({
      key: '积分域',
      from: `x∈[${sb.xMin},${sb.xMax}], y∈[${sb.yMin},${sb.yMax}]`,
      to: `x∈[${cb.xMin},${cb.xMax}], y∈[${cb.yMin},${cb.yMax}]`,
    });
  }
  if (snap.animSubdivisions !== current.animSubdivisions) {
    diffs.push({ key: '剖分数', from: String(snap.animSubdivisions), to: String(current.animSubdivisions) });
  }
  if (snap.vectorField && current.vectorField) {
    const sf = snap.vectorField.components.join(', ');
    const cf = current.vectorField.components.join(', ');
    if (sf !== cf) diffs.push({ key: '向量场', from: sf, to: cf });
  }

  return diffs;
}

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
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  const handleRestore = (index: number) => {
    pushHistory();
    restoreHistory(index);
    setExpandedIdx(null);
  };

  // Compute diffs only for expanded item
  const diffs = useMemo(() => {
    if (expandedIdx === null || expandedIdx >= history.length) return null;
    return diffSnapshot(history[expandedIdx]);
  }, [expandedIdx, history]);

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

      <div className="space-y-1 max-h-[360px] overflow-y-auto">
        {history.map((snap, idx) => {
          const isExpanded = expandedIdx === idx;
          return (
            <div key={idx} className="rounded-lg bg-slate-800/60">
              <button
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
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedIdx(isExpanded ? null : idx);
                  }}
                  className="text-[10px] text-slate-600 hover:text-slate-400 min-h-[28px] min-w-[28px]"
                  title="查看差异"
                >
                  {isExpanded ? '▲' : '▼'}
                </button>
                <span className="text-[10px] text-slate-600 shrink-0">
                  {idx === 0 ? '最新' : `#${idx + 1}`}
                </span>
              </button>

              {/* Expandable diff panel */}
              {isExpanded && (
                <div className="px-3 pb-3 pt-1">
                  {diffs && diffs.length > 0 ? (
                    <div className="space-y-1 text-[10px]">
                      {diffs.map((d) => (
                        <div key={d.key} className="flex gap-2 items-start bg-slate-900/60 rounded px-2 py-1.5">
                          <span className="text-purple-400 font-medium shrink-0 w-10">{d.key}</span>
                          <div className="flex-1 min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-red-400 line-through truncate">{d.from}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-emerald-400 truncate">{d.to}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-600 text-center py-1">
                      与当前状态一致，无差异
                    </p>
                  )}
                  <p className="text-[10px] text-slate-600 text-center mt-2">
                    点击上方条目以恢复此历史状态
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
