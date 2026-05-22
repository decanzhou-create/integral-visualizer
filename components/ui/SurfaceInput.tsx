'use client';

import { useStore } from '@/lib/store';
import { computeSurfaceFlux, computeSurfaceArea } from '@/lib/surface-eval';
import { useMemo } from 'react';

export default function SurfaceInput() {
  const surface = useStore((s) => s.surface);
  const setSurface = useStore((s) => s.setSurface);
  const vectorField = useStore((s) => s.vectorField);
  const fluxField = useStore((s) => s.fluxField);
  const setFluxField = useStore((s) => s.setFluxField);
  const showNormals = useStore((s) => s.showNormals);
  const fluxEnabled = !!fluxField;

  const update = (partial: Partial<typeof surface>) => setSurface(partial);

  const fluxResult = useMemo(() => {
    const field = fluxField || vectorField;
    try {
      return computeSurfaceFlux(field.components, surface);
    } catch {
      return { totalFlux: 0, segments: [] };
    }
  }, [fluxField, vectorField, surface]);

  const area = useMemo(() => {
    try {
      return computeSurfaceArea(surface);
    } catch {
      return 0;
    }
  }, [surface]);

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-purple-300 tracking-wide border-b border-purple-900/30 pb-2">
        曲面积分设置
      </h2>

      {/* Surface parameterization */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">
          参数曲面 r(u, v)
        </label>
        <div className="space-y-2">
          {[
            { key: 'xExpr', label: 'x(u,v)' },
            { key: 'yExpr', label: 'y(u,v)' },
            { key: 'zExpr', label: 'z(u,v)' },
          ].map(({ key, label }) => (
            <div key={key} className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 w-14 font-mono">{label}</span>
              <input
                type="text"
                value={surface[key as keyof typeof surface] as string}
                onChange={(e) => update({ [key]: e.target.value })}
                className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                           focus:outline-none focus:border-purple-500 font-mono"
              />
            </div>
          ))}
        </div>
      </div>

      {/* u range */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">参数 u 范围</label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { key: 'uMin', label: 'u 下界' },
            { key: 'uMax', label: 'u 上界' },
          ].map(({ key, label }) => (
            <div key={key}>
              <span className="text-[10px] text-slate-500">{label}</span>
              <input
                type="number"
                step="0.1"
                value={surface[key as keyof typeof surface] as number}
                onChange={(e) => update({ [key]: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                           focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
              />
            </div>
          ))}
        </div>
      </div>

      {/* v range */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">参数 v 范围</label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { key: 'vMin', label: 'v 下界' },
            { key: 'vMax', label: 'v 上界' },
          ].map(({ key, label }) => (
            <div key={key}>
              <span className="text-[10px] text-slate-500">{label}</span>
              <input
                type="number"
                step="0.1"
                value={surface[key as keyof typeof surface] as number}
                onChange={(e) => update({ [key]: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                           focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Resolution */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">
          分辨率: <span className="text-purple-300 font-mono">{surface.resolution}</span>
        </label>
        <input
          type="range"
          min="10"
          max="80"
          step="2"
          value={surface.resolution}
          onChange={(e) => update({ resolution: parseInt(e.target.value) })}
          className="w-full accent-purple-500 h-1.5"
        />
        <div className="flex justify-between text-[10px] text-slate-600 mt-0.5">
          <span>粗</span>
          <span>细</span>
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5">
        {/* Show normals */}
        <div className="flex items-center justify-between">
          <label className="text-xs text-purple-300/70">法向量</label>
          <button
            onClick={() => useStore.setState({ showNormals: !showNormals })}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              showNormals
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {showNormals ? '显示' : '隐藏'}
          </button>
        </div>

        {/* Flux arrows toggle */}
        <div className="flex items-center justify-between">
          <label className="text-xs text-purple-300/70">通量箭头</label>
          <button
            onClick={() => {
              if (fluxField) {
                setFluxField(null);
              } else {
                setFluxField({ ...vectorField });
              }
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              fluxEnabled
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {fluxEnabled ? '显示' : '隐藏'}
          </button>
        </div>
      </div>

      {/* Flux result */}
      {fluxEnabled && (
        <div className="bg-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">通量计算结果</p>
          <p className="text-lg font-serif text-purple-300">
            ∯<sub className="text-xs text-slate-400">S</sub> F·n dS
            {' '}
            <span className="text-white font-mono">= {fluxResult.totalFlux.toFixed(4)}</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
            向量场: <span className="font-mono text-purple-300">
              [{(fluxField || vectorField).components.join(', ')}]
            </span>
          </p>
        </div>
      )}

      {/* Surface area */}
      <div className="bg-slate-800 rounded-xl p-3">
        <p className="text-xs text-slate-500 mb-1">曲面面积</p>
        <p className="text-sm font-mono text-purple-300">{area.toFixed(4)}</p>
      </div>

      <div className="p-3 bg-slate-800 rounded-xl">
        <p className="text-[10px] text-slate-500 leading-relaxed">
          <span className="text-purple-300 font-medium">曲面积分 ∯S F·n dS</span>：
          计算向量场 F 穿过曲面 S 的通量。在电磁学中：
          <br />· ∯ E·dS = Q/ε₀（高斯定律）
          <br />· ∯ B·dS = 0（磁通量守恒）
        </p>
      </div>
    </div>
  );
}
