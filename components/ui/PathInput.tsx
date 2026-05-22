'use client';

import { useStore } from '@/lib/store';
import { computeLineIntegral } from '@/lib/path-eval';
import { useMemo } from 'react';

export default function PathInput() {
  const path = useStore((s) => s.path);
  const setPath = useStore((s) => s.setPath);
  const vectorField = useStore((s) => s.vectorField);
  const showPathAnimation = useStore((s) => s.showPathAnimation);
  const setShowPathAnimation = useStore((s) => s.setShowPathAnimation);
  const setAnimPlaying = useStore((s) => s.setAnimPlaying);
  const setAnimStep = useStore((s) => s.setAnimStep);

  const lineIntegral = useMemo(() => {
    try {
      return computeLineIntegral(vectorField.components, path);
    } catch {
      return { value: 0, segments: [] };
    }
  }, [vectorField.components, path]);

  const update = (partial: Partial<typeof path>) => setPath(partial);

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-purple-300 tracking-wide border-b border-purple-900/30 pb-2">
        曲线积分设置
      </h2>

      {/* Path parameterization */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">参数方程 r(t)</label>
        <div className="space-y-2">
          {[
            { key: 'xExpr', label: 'x(t)' },
            { key: 'yExpr', label: 'y(t)' },
            { key: 'zExpr', label: 'z(t)' },
          ].map(({ key, label }) => (
            <div key={key} className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 w-8 font-mono">{label}</span>
              <input
                type="text"
                value={path[key as keyof typeof path] as string}
                onChange={(e) => update({ [key]: e.target.value })}
                className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                           focus:outline-none focus:border-purple-500 font-mono"
              />
            </div>
          ))}
        </div>
      </div>

      {/* t range */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">参数 t 范围</label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { key: 'tMin', label: 't 下界' },
            { key: 'tMax', label: 't 上界' },
          ].map(({ key, label }) => (
            <div key={key}>
              <span className="text-[10px] text-slate-500">{label}</span>
              <input
                type="number"
                step="0.1"
                value={path[key as keyof typeof path] as number}
                onChange={(e) => update({ [key]: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                           focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Samples */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">
          采样点数: <span className="text-purple-300 font-mono">{path.samples}</span>
        </label>
        <input
          type="range"
          min="50"
          max="500"
          step="10"
          value={path.samples}
          onChange={(e) => update({ samples: parseInt(e.target.value) })}
          className="w-full accent-purple-500 h-1.5"
        />
        <div className="flex justify-between text-[10px] text-slate-600 mt-0.5">
          <span>粗</span>
          <span>细</span>
        </div>
      </div>

      {/* Path animation toggle */}
      <div className="flex items-center justify-between">
        <label className="text-xs text-purple-300/70">路径动画</label>
        <button
          onClick={() => {
            const next = !showPathAnimation;
            setShowPathAnimation(next);
            if (!next) {
              setAnimPlaying(false);
              setAnimStep(0);
            }
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            showPathAnimation
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'bg-slate-800 text-slate-400 border border-slate-700'
          }`}
        >
          {showPathAnimation ? '✓ 播放中' : '开始'}
        </button>
      </div>

      {/* Line integral result */}
      <div className="bg-slate-800 rounded-xl p-4">
        <p className="text-xs text-slate-500 mb-1">曲线积分结果</p>
        <p className="text-lg font-serif text-purple-300">
          ∮<sub className="text-xs text-slate-400">C</sub> F·dr
          {' '}
          <span className="text-white font-mono">= {lineIntegral.value.toFixed(4)}</span>
        </p>
        <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
          向量场: <span className="font-mono text-purple-300">
            [{vectorField.components.join(', ')}]
          </span>
        </p>
      </div>

      <div className="p-3 bg-slate-800 rounded-xl">
        <p className="text-[10px] text-slate-500 leading-relaxed">
          <span className="text-purple-300 font-medium">曲线积分 ∮C F·dr</span>：
          计算向量场 F 沿路径 C 的积分。物理上可表示电场做功（W = q∮E·dr）或电动势。
        </p>
      </div>
    </div>
  );
}
