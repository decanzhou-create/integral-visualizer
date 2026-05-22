'use client';

import { useStore } from '@/lib/store';
import { getZRange } from '@/lib/evaluate';
import { useMemo } from 'react';
import { evaluate } from 'mathjs';
import { divergenceAt, curlAt } from '@/lib/vector-eval';
import { computeLineIntegral } from '@/lib/path-eval';
import { computeSurfaceFlux, computeSurfaceArea, getSurfaceBounds } from '@/lib/surface-eval';
import { PHYSICS_PRESETS } from '@/lib/physics-presets';
import BookmarkPanel from '@/components/ui/BookmarkPanel';
import HistoryList from '@/components/ui/HistoryList';
import AppearanceSettings from '@/components/ui/AppearanceSettings';
import { useState } from 'react';

function IntegralStats() {
  const { funcExpr, bounds, zBounds, resolution, integralType } = useStore();

  const stats = useMemo(() => {
    const { xMin, xMax, yMin, yMax } = bounds;
    const area = (xMax - xMin) * (yMax - yMin);
    const zRange = getZRange(funcExpr, xMin, xMax, yMin, yMax);

    if (integralType === 'triple') {
      const stepX = (xMax - xMin) / resolution;
      const stepY = (yMax - yMin) / resolution;
      const stepZ = (zBounds.zMax - zBounds.zMin) / Math.max(10, Math.floor(resolution / 3));
      let volume = 0;
      try {
        for (let i = 0; i < resolution; i++) {
          for (let j = 0; j < resolution; j++) {
            for (let k = 0; k < Math.max(10, Math.floor(resolution / 3)); k++) {
              const x = xMin + (i + 0.5) * stepX;
              const y = yMin + (j + 0.5) * stepY;
              const z = zBounds.zMin + (k + 0.5) * stepZ;
              const val = evaluate(funcExpr, { x, y, z, X: x, Y: y, Z: z });
              if (isFinite(val)) volume += val * stepX * stepY * stepZ;
            }
          }
        }
      } catch { /* ignore */ }
      const boxVolume = area * (zBounds.zMax - zBounds.zMin);
      return {
        zMin: zBounds.zMin, zMax: zBounds.zMax,
        area, riemannSum: volume, boxVolume,
      };
    }

    const stepX = (xMax - xMin) / resolution;
    const stepY = (yMax - yMin) / resolution;
    let riemannSum = 0;
    try {
      for (let i = 0; i < resolution; i++) {
        for (let j = 0; j < resolution; j++) {
          const x = xMin + (i + 0.5) * stepX;
          const y = yMin + (j + 0.5) * stepY;
          const val = evaluate(funcExpr, { x, y, X: x, Y: y });
          if (isFinite(val)) riemannSum += val * stepX * stepY;
        }
      }
    } catch { /* ignore */ }

    return {
      zMin: zRange.zMin, zMax: zRange.zMax,
      area, riemannSum, boxVolume: undefined,
    };
  }, [funcExpr, bounds, zBounds, resolution, integralType]);

  if (!stats) return null;

  return (
    <>
      <div className="bg-ink-800 rounded-xl p-4 mb-4 text-center">
        <p className="text-xs text-stone-500 mb-1">当前积分</p>
        <p className="text-lg font-serif text-brass leading-relaxed">
          <span className="text-2xl">{integralType === 'double' ? '∬' : '∭'}</span>
          {integralType === 'double' ? (
            <>
              <sub className="text-xs text-slate-400">D</sub>
              {' '}<span className="text-white">{funcExpr}</span>{' '}
              <span className="text-stone-500 text-sm">dx dy</span>
            </>
          ) : (
            <>
              <sub className="text-xs text-slate-400">Ω</sub>
              {' '}<span className="text-white">{funcExpr}</span>{' '}
              <span className="text-stone-500 text-sm">dx dy dz</span>
            </>
          )}
        </p>
        <p className="text-xs text-stone-500 mt-2">
          {integralType === 'double'
            ? `D: x∈[${bounds.xMin}, ${bounds.xMax}], y∈[${bounds.yMin}, ${bounds.yMax}]`
            : `Ω: x∈[${bounds.xMin},${bounds.xMax}], y∈[${bounds.yMin},${bounds.yMax}], z∈[${zBounds.zMin},${zBounds.zMax}]`
          }
        </p>
      </div>

      <div className="space-y-3">
        <StatRow
          label={integralType === 'double' ? '积分域面积' : '投影域面积'}
          value={stats.area.toFixed(2)}
        />
        {integralType === 'triple' && stats.boxVolume !== undefined && (
          <StatRow label="区域体积" value={stats.boxVolume.toFixed(2)} />
        )}
        <StatRow
          label={integralType === 'double' ? 'Z 值范围' : 'z 范围'}
          value={`[${stats.zMin.toFixed(2)}, ${stats.zMax.toFixed(2)}]`}
        />
        <StatRow
          label={integralType === 'double' ? 'Riemann 近似值' : '体积近似值'}
          value={stats.riemannSum.toFixed(4)}
        />
        <StatRow
          label="采样精度"
          value={integralType === 'double' ? `${resolution}×${resolution}` : `${resolution}×${resolution}×${Math.max(10, Math.floor(resolution / 3))}`}
        />
        <StatRow label="积分类型" value={integralType === 'double' ? '二重积分 ∬' : '三重积分 ∭'} />
      </div>

      <div className="mt-5 p-3 bg-ink-800 rounded-xl">
        <p className="text-xs text-stone-500 mb-2">高度色谱</p>
        <div
          className="h-4 rounded-md"
          style={{
            background: 'linear-gradient(to right, #2563eb, #06b6d4, #10b981, #facc15, #f97316, #ef4444)',
          }}
        />
        <div className="flex justify-between text-[10px] text-stone-500 mt-1">
          <span>{stats.zMin.toFixed(1)}</span>
          <span>{stats.zMax.toFixed(1)}</span>
        </div>
      </div>
    </>
  );
}

function VectorFieldStats() {
  const vectorField = useStore((s) => s.vectorField);
  const bounds = useStore((s) => s.bounds);
  const activePreset = useStore((s) => s.activePreset);

  const preset = activePreset
    ? PHYSICS_PRESETS.find((p) => p.id === activePreset)
    : null;

  const centerX = (bounds.xMin + bounds.xMax) / 2;
  const centerY = (bounds.yMin + bounds.yMax) / 2;
  const div = useMemo(
    () => divergenceAt(vectorField.components, centerX, centerY, 0),
    [vectorField.components, centerX, centerY]
  );
  const curl = useMemo(
    () => curlAt(vectorField.components, centerX, centerY, 0),
    [vectorField.components, centerX, centerY]
  );

  return (
    <>
      <h2 className="text-lg font-bold text-brass tracking-wide border-b border-brass/20 pb-2 mb-4">
        向量场信息
      </h2>

      <div className="space-y-3">
        <StatRow label="场域维度" value={vectorField.domain === '2d' ? '2D 平面' : '3D 空间'} />
        {preset && (
          <div className="bg-ink-800 rounded-lg p-3">
            <p className="text-xs font-medium text-brass mb-1">{preset.label}</p>
            <p className="text-[10px] text-slate-400 leading-relaxed">{preset.description}</p>
          </div>
        )}
        <StatRow
          label="散度 (div F)"
          value={div.toFixed(4)}
        />
        <StatRow
          label="旋度 (curl F)"
          value={`[${curl[0].toFixed(3)}, ${curl[1].toFixed(3)}, ${curl[2].toFixed(3)}]`}
        />

        <div className="mt-3 p-3 bg-ink-800 rounded-xl">
          <p className="text-[10px] text-stone-500 leading-relaxed">
            <span className="text-brass font-medium">散度</span>：衡量场在某点的源或汇强度。正散度=源(如正电荷)，负散度=汇。<br />
            <span className="text-brass font-medium">旋度</span>：衡量场在某点的旋转趋势。静电场旋度为零（保守场）。
          </p>
        </div>
      </div>
    </>
  );
}

function LineIntegralStats() {
  const path = useStore((s) => s.path);
  const vectorField = useStore((s) => s.vectorField);

  const stats = useMemo(() => {
    try {
      const result = computeLineIntegral(vectorField.components, path);
      return { value: result.value, segmentCount: result.segments.length };
    } catch {
      return { value: 0, segmentCount: 0 };
    }
  }, [vectorField.components, path]);

  return (
    <>
      <h2 className="text-lg font-bold text-brass tracking-wide border-b border-brass/20 pb-2 mb-4">
        曲线积分信息
      </h2>

      <div className="bg-ink-800 rounded-xl p-4 mb-4 text-center">
        <p className="text-xs text-stone-500 mb-1">曲线积分</p>
        <p className="text-lg font-serif text-brass leading-relaxed">
          <span className="text-2xl">∮</span>
          <sub className="text-xs text-slate-400">C</sub>
          {' '}<span className="text-white text-sm">F·dr</span>
        </p>
      </div>

      <div className="space-y-3">
        <StatRow label="积分值" value={stats.value.toFixed(4)} />
        <StatRow label="采样段数" value={String(stats.segmentCount)} />
        <StatRow label="路径参数" value={`t∈[${path.tMin}, ${path.tMax}]`} />
        <StatRow label="向量场" value={`[${vectorField.components.join(', ')}]`} />
        <StatRow label="物理意义" value="功 / 电动势" />
      </div>

      <div className="mt-5 p-3 bg-ink-800 rounded-xl">
        <p className="text-[10px] text-stone-500 leading-relaxed">
          <span className="text-brass font-medium">曲线积分 ∮C F·dr</span>：
          计算向量场 F 沿路径 C 的线积分。在电磁学中：
          <br />· 电场 E 的线积分 = 电势差 ΔV
          <br />· 环路积分 ∮E·dr = 电动势
          <br />· 静电场环量为零(保守场)
        </p>
      </div>
    </>
  );
}

function SurfaceIntegralStats() {
  const surface = useStore((s) => s.surface);
  const vectorField = useStore((s) => s.vectorField);
  const fluxField = useStore((s) => s.fluxField);

  const field = fluxField || vectorField;

  const stats = useMemo(() => {
    try {
      const flux = computeSurfaceFlux(field.components, surface);
      const area = computeSurfaceArea(surface);
      const bounds = getSurfaceBounds(surface);
      return { flux: flux.totalFlux, area, segments: flux.segments.length, bounds };
    } catch {
      return { flux: 0, area: 0, segments: 0, bounds: { xMin: -1, xMax: 1, yMin: -1, yMax: 1, zMin: -1, zMax: 1 } };
    }
  }, [field.components, surface]);

  return (
    <>
      <h2 className="text-lg font-bold text-brass tracking-wide border-b border-brass/20 pb-2 mb-4">
        曲面积分信息
      </h2>

      <div className="bg-ink-800 rounded-xl p-4 mb-4 text-center">
        <p className="text-xs text-stone-500 mb-1">曲面积分</p>
        <p className="text-lg font-serif text-brass leading-relaxed">
          <span className="text-2xl">∯</span>
          <sub className="text-xs text-slate-400">S</sub>
          {' '}<span className="text-white text-sm">F·n dS</span>
        </p>
      </div>

      <div className="space-y-3">
        <StatRow label="通量" value={stats.flux.toFixed(4)} />
        <StatRow label="曲面面积" value={stats.area.toFixed(4)} />
        <StatRow label="采样单元" value={String(stats.segments)} />
        <StatRow
          label="参数范围"
          value={`u∈[${surface.uMin},${surface.uMax}], v∈[${surface.vMin},${surface.vMax}]`}
        />
        <StatRow label="向量场" value={`[${field.components.join(', ')}]`} />
        <StatRow label="物理意义" value="电通量 / 磁通量" />
      </div>

      <div className="mt-5 p-3 bg-ink-800 rounded-xl">
        <p className="text-[10px] text-stone-500 leading-relaxed">
          <span className="text-brass font-medium">曲面积分 ∯S F·n dS</span>：
          计算向量场 F 穿过曲面 S 的通量。在电磁学中：
          <br />· 高斯定律：∯ E·dS = Q/ε₀
          <br />· 磁通量：∯ B·dS = 0（无磁单极子）
          <br />· 正通量 = 净流出，负通量 = 净流入
        </p>
      </div>
    </>
  );
}

function BookmarkHistorySection() {
  const [tab, setTab] = useState<'bookmarks' | 'history' | 'appearance'>('bookmarks');

  return (
    <div className="space-y-4 pt-4 mt-4 border-t border-slate-800">
      {/* Tabs */}
      <div className="flex gap-1 bg-ink-800 rounded-lg p-0.5">
        {([
          { key: 'bookmarks', label: '书签' },
          { key: 'history', label: '历史' },
          { key: 'appearance', label: '外观' },
        ] as const).map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 py-2 rounded-md text-xs font-medium transition-all min-h-[36px] ${
              tab === key
                ? 'bg-slate-700 text-brass'
                : 'text-stone-500 hover:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'bookmarks' && <BookmarkPanel />}
      {tab === 'history' && <HistoryList />}
      {tab === 'appearance' && <AppearanceSettings />}
    </div>
  );
}

export default function RightPanel() {
  const mode = useStore((s) => s.visualizationMode);

  return (
    <div className="h-full overflow-y-auto p-5 bg-ink-900/90 border-l border-ink-700">
      {mode === 'integral' && <IntegralStats />}
      {mode === 'vector-field' && <VectorFieldStats />}
      {mode === 'line-integral' && <LineIntegralStats />}
      {mode === 'surface-integral' && <SurfaceIntegralStats />}
      <BookmarkHistorySection />
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-slate-400">{label}</span>
      <span className="text-brass font-mono text-xs">{value}</span>
    </div>
  );
}
