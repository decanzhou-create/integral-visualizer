'use client';

import { useStore } from '@/lib/store';
import { getZRange } from '@/lib/evaluate';
import { useMemo } from 'react';
import { evaluate } from 'mathjs';
import { divergenceAt, curlAt } from '@/lib/vector-eval';
import { cylindricalRiemannSum } from '@/lib/cylindrical-utils';
import { sphericalRiemannSum } from '@/lib/spherical-utils';
import { cartesianTripleRiemannSum } from '@/lib/cartesian-triple-utils';
import { evaluateBound } from '@/lib/bound-eval';
import { computeLineIntegral } from '@/lib/path-eval';
import { computeSurfaceFlux, computeSurfaceArea, getSurfaceBounds } from '@/lib/surface-eval';
import { PHYSICS_PRESETS } from '@/lib/physics-presets';
import { useState, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { TangentPlaneEquations } from '@/components/canvas/TangentPlane';

const BookmarkPanel = dynamic(() => import('@/components/ui/BookmarkPanel'), { ssr: false });
const HistoryList = dynamic(() => import('@/components/ui/HistoryList'), { ssr: false });
const AppearanceSettings = dynamic(() => import('@/components/ui/AppearanceSettings'), { ssr: false });
const AiChat = dynamic(() => import('@/components/ui/AiChat'), { ssr: false });

function getGradientCSS(scheme: import('@/lib/types').ColorScheme): string {
  // Sample the color scheme at multiple points for a CSS gradient
  const stops = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
  const colors = stops.map((t) => {
    // Inline color logic matching colors.ts SCHEMES
    if (scheme === 'protanopia') {
      const r = Math.round(t * 255);
      const g = Math.round(t * 0.95 * 255);
      const b = Math.round((1 - t) * 255);
      return `rgb(${r},${g},${b})`;
    }
    if (scheme === 'deuteranopia') {
      const r = Math.round(t * 255);
      const g = Math.round(t * 0.55 * 255);
      const b = Math.round((1 - t * 0.7) * 255);
      return `rgb(${r},${g},${b})`;
    }
    if (scheme === 'tritanopia') {
      const r = Math.round((1 - t) * 255);
      const g = Math.round(t * 255);
      const b = Math.round(t * 0.9 * 255);
      return `rgb(${r},${g},${b})`;
    }
    if (scheme === 'warm-paper') {
      return '#8fa87a';
    }
    // default: HSL blue→red
    const hue = (1 - t) * 0.66;
    const sat = 0.85;
    const light = 0.55;
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs((hue * 6) % 2 - 1));
    const m = light - c / 2;
    let [r, g, b] = [0, 0, 0];
    if (hue < 1 / 6) { r = c; g = x; b = 0; }
    else if (hue < 2 / 6) { r = x; g = c; b = 0; }
    else if (hue < 3 / 6) { r = 0; g = c; b = x; }
    else if (hue < 4 / 6) { r = 0; g = x; b = c; }
    else if (hue < 5 / 6) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    return `rgb(${Math.round((r + m) * 255)},${Math.round((g + m) * 255)},${Math.round((b + m) * 255)})`;
  });
  return `linear-gradient(to right, ${colors.join(', ')})`;
}

function IntegralStats() {
  const { funcExpr, bounds, zBounds, resolution, integralType, coordinateSystem, cylindricalBounds, sphericalBounds, colorScheme } = useStore();

  const stats = useMemo(() => {
    const { xMin, xMax, yMin, yMax } = bounds;
    const area = (xMax - xMin) * (yMax - yMin);

    if (integralType === 'triple') {
      let volume = 0;
      let domainVolume = 0;

      if (coordinateSystem === 'cartesian') {
        const ctBounds = useStore.getState().cartesianTripleBounds;
        if (ctBounds) {
          const cRes = Math.min(resolution, 15);
          volume = cartesianTripleRiemannSum(funcExpr, ctBounds, cRes);
          const cxMin = Number(ctBounds.xMin) || evaluate(ctBounds.xMin, {});
          const cxMax = Number(ctBounds.xMax) || evaluate(ctBounds.xMax, {});
          domainVolume = (cxMax - cxMin) * ((Number(ctBounds.yMax)||0) - (Number(ctBounds.yMin)||0)) * ((Number(ctBounds.zMax)||0) - (Number(ctBounds.zMin)||0));
          return {
            zMin: 0, zMax: 0, area: 0, riemannSum: volume, boxVolume: domainVolume,
            coordLabel: '直角坐标(变限)', jacobian: 'dx dy dz',
          };
        }
      }

      if (coordinateSystem === 'cylindrical') {
        volume = cylindricalRiemannSum(funcExpr, cylindricalBounds, Math.min(resolution, 20));
        const rMin = evaluateBound(cylindricalBounds.rMin);
        const rMax = evaluateBound(cylindricalBounds.rMax);
        const [tMin, tMax] = (() => {
          const u = cylindricalBounds.thetaUnit;
          return [u === 'deg' ? cylindricalBounds.thetaMin * Math.PI / 180 : cylindricalBounds.thetaMin,
                  u === 'deg' ? cylindricalBounds.thetaMax * Math.PI / 180 : cylindricalBounds.thetaMax];
        })();
        const czMin = evaluateBound(cylindricalBounds.zMin);
        const czMax = evaluateBound(cylindricalBounds.zMax);
        domainVolume = ((rMax * rMax - rMin * rMin) / 2) * (tMax - tMin) * (czMax - czMin);
        return {
          zMin: 0, zMax: 0, area: 0, riemannSum: volume, boxVolume: domainVolume,
          coordLabel: '柱面坐标', jacobian: 'r dr dθ dz',
        };
      }

      if (coordinateSystem === 'spherical') {
        volume = sphericalRiemannSum(funcExpr, sphericalBounds, Math.min(resolution, 15));
        const rhoMin = evaluateBound(sphericalBounds.rhoMin);
        const rhoMax = evaluateBound(sphericalBounds.rhoMax);
        const [tMin, tMax] = (() => {
          const u = sphericalBounds.thetaUnit;
          return [u === 'deg' ? evaluateBound(sphericalBounds.thetaMin) * Math.PI / 180 : evaluateBound(sphericalBounds.thetaMin),
                  u === 'deg' ? evaluateBound(sphericalBounds.thetaMax) * Math.PI / 180 : evaluateBound(sphericalBounds.thetaMax)];
        })();
        const [pMin, pMax] = (() => {
          const u = sphericalBounds.phiUnit;
          return [u === 'deg' ? evaluateBound(sphericalBounds.phiMin) * Math.PI / 180 : evaluateBound(sphericalBounds.phiMin),
                  u === 'deg' ? evaluateBound(sphericalBounds.phiMax) * Math.PI / 180 : evaluateBound(sphericalBounds.phiMax)];
        })();
        const cosP1 = Math.cos(pMin), cosP2 = Math.cos(pMax);
        domainVolume = ((rhoMax ** 3 - rhoMin ** 3) / 3) * (tMax - tMin) * (cosP1 - cosP2);
        return {
          zMin: 0, zMax: 0, area: 0, riemannSum: volume, boxVolume: domainVolume,
          coordLabel: '球面坐标', jacobian: 'ρ² sinφ dρ dθ dφ',
        };
      }

      const stepX = (xMax - xMin) / resolution;
      const stepY = (yMax - yMin) / resolution;
      const stepZ = (zBounds.zMax - zBounds.zMin) / Math.max(10, Math.floor(resolution / 3));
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
        area, riemannSum: volume, boxVolume, coordLabel: '直角坐标', jacobian: null,
      };
    }

    const zRange = getZRange(funcExpr, xMin, xMax, yMin, yMax);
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
      area, riemannSum, boxVolume: undefined, coordLabel: null, jacobian: null,
    };
  }, [funcExpr, bounds, zBounds, resolution, integralType, coordinateSystem, cylindricalBounds, sphericalBounds]);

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
          ) : stats.jacobian ? (
            <>
              <sub className="text-xs text-slate-400">Ω</sub>
              {' '}<span className="text-white">{funcExpr}</span>{' '}
              <span className="text-stone-500 text-xs">{stats.jacobian}</span>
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
            : stats.coordLabel === '柱面坐标'
              ? `Ω: r∈[${cylindricalBounds.rMin},${cylindricalBounds.rMax}], θ∈[${cylindricalBounds.thetaMin},${cylindricalBounds.thetaMax}], z∈[${cylindricalBounds.zMin},${cylindricalBounds.zMax}]`
              : stats.coordLabel === '球面坐标'
                ? `Ω: ρ∈[${sphericalBounds.rhoMin},${sphericalBounds.rhoMax}], θ∈[${sphericalBounds.thetaMin},${sphericalBounds.thetaMax}], φ∈[${sphericalBounds.phiMin},${sphericalBounds.phiMax}]`
                : `Ω: x∈[${bounds.xMin},${bounds.xMax}], y∈[${bounds.yMin},${bounds.yMax}], z∈[${zBounds.zMin},${zBounds.zMax}]`
          }
        </p>
      </div>

      <div className="space-y-3">
        {stats.coordLabel && (
          <StatRow label="坐标系" value={stats.coordLabel} />
        )}
        {stats.jacobian && (
          <StatRow label="体积微元" value={stats.jacobian} />
        )}
        <StatRow
          label={integralType === 'double' ? '积分域面积' : (stats.jacobian ? '积分域体积' : '投影域面积')}
          value={stats.boxVolume !== undefined ? stats.boxVolume.toFixed(2) : stats.area.toFixed(2)}
        />
        {integralType === 'triple' && stats.boxVolume !== undefined && !stats.jacobian && (
          <StatRow label="区域体积" value={stats.boxVolume.toFixed(2)} />
        )}
        {!stats.jacobian && (
          <StatRow
            label={integralType === 'double' ? 'Z 值范围' : 'z 范围'}
            value={`[${stats.zMin.toFixed(2)}, ${stats.zMax.toFixed(2)}]`}
          />
        )}
        <StatRow
          label={integralType === 'double' ? 'Riemann 近似值' : '体积近似值'}
          value={stats.riemannSum.toFixed(4)}
        />
        <StatRow
          label="曲线光滑度"
          value={integralType === 'double' ? `${resolution}×${resolution}` : `${resolution}×${resolution}×${Math.max(10, Math.floor(resolution / 3))}`}
        />
        <StatRow label="积分类型" value={integralType === 'double' ? '二重积分 ∬' : '三重积分 ∭'} />
      </div>

      <div className="mt-5 p-3 bg-ink-800 rounded-xl">
        <p className="text-xs text-stone-500 mb-2">高度色谱</p>
        <div
          className="h-4 rounded-md"
          style={{
            background: getGradientCSS(colorScheme),
          }}
        />
        <div className="flex justify-between text-[10px] text-stone-500 mt-1">
          <span>{stats.zMin.toFixed(1)}</span>
          <span>{stats.zMax.toFixed(1)}</span>
        </div>
      </div>

      {/* Tangent plane equations */}
      <div className="mt-4 pt-3 border-t border-slate-700/50">
        <h3 className="text-xs text-blue-300/80 mb-2">切平面与法线</h3>
        <TangentPlaneEquations />
      </div>
    </>
  );
}

function VectorFieldStats() {
  const vectorField = useStore((s) => s.vectorField);
  const bounds = useStore((s) => s.bounds);
  const activePreset = useStore((s) => s.activePreset);
  const showDivergence = useStore((s) => s.showDivergence);
  const showCurl = useStore((s) => s.showCurl);

  const preset = activePreset
    ? PHYSICS_PRESETS.find((p) => p.id === activePreset)
    : null;

  const centerX = (bounds.xMin + bounds.xMax) / 2;
  const centerY = (bounds.yMin + bounds.yMax) / 2;

  // Domain-wide divergence stats
  const divStats = useMemo(() => {
    let min = Infinity, max = -Infinity;
    const samples = 20;
    const stepX = (bounds.xMax - bounds.xMin) / samples;
    const stepY = (bounds.yMax - bounds.yMin) / samples;
    for (let i = 0; i <= samples; i++) {
      for (let j = 0; j <= samples; j++) {
        const x = bounds.xMin + i * stepX;
        const y = bounds.yMin + j * stepY;
        const d = divergenceAt(vectorField.components, x, y, 0);
        if (isFinite(d)) {
          min = Math.min(min, d);
          max = Math.max(max, d);
        }
      }
    }
    return { min: isFinite(min) ? min : 0, max: isFinite(max) ? max : 0 };
  }, [vectorField.components, bounds]);

  const div = useMemo(
    () => divergenceAt(vectorField.components, centerX, centerY, 0),
    [vectorField.components, centerX, centerY]
  );
  const curl = useMemo(
    () => curlAt(vectorField.components, centerX, centerY, 0),
    [vectorField.components, centerX, centerY]
  );

  // Determine field type based on div and curl
  const curlMag = Math.sqrt(curl[0] * curl[0] + curl[1] * curl[1] + curl[2] * curl[2]);
  const fieldType =
    Math.abs(div) < 0.01 && curlMag > 0.01 ? '纯旋转场 (无散)' :
    Math.abs(div) > 0.01 && curlMag < 0.01 ? '纯散度场 (无旋)' :
    Math.abs(div) < 0.01 && curlMag < 0.01 ? '无散无旋场' :
    '混合场 (有散有旋)';

  return (
    <>
      <h2 className="text-lg font-bold text-brass tracking-wide border-b border-brass/20 pb-2 mb-4">
        向量场信息
      </h2>

      <div className="space-y-3">
        <StatRow label="场域维度" value={vectorField.domain === '2d' ? '2D 平面' : '3D 空间'} />
        <StatRow label="场类型" value={fieldType} />

        {preset && (
          <div className="bg-ink-800 rounded-lg p-3">
            <p className="text-xs font-medium text-brass mb-1">{preset.label}</p>
            <p className="text-[10px] text-slate-400 leading-relaxed">{preset.description}</p>
          </div>
        )}

        {/* Divergence section */}
        <div className="bg-ink-800 rounded-lg p-3 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium text-red-300">散度 ∇·F</span>
            <span className="text-xs font-mono text-red-200">{div.toFixed(4)}</span>
          </div>
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>域最小值: {divStats.min.toFixed(3)}</span>
            <span>域最大值: {divStats.max.toFixed(3)}</span>
          </div>
          {/* Divergence color bar */}
          <div className="flex gap-0.5 items-center">
            <span className="text-[9px] text-blue-400 w-5">汇</span>
            <div className="flex-1 h-2 rounded-sm" style={{
              background: 'linear-gradient(to right, #2563eb, #6b7280, #ef4444)',
            }} />
            <span className="text-[9px] text-red-400 w-5">源</span>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            正散度 = 场向外发散（源），负散度 = 场向内汇聚（汇）。{'\n'}
            打开&ldquo;散度热力图&rdquo;可直观看到全场分布。
          </p>
        </div>

        {/* Curl section */}
        <div className="bg-ink-800 rounded-lg p-3 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium text-green-300">旋度 ∇×F</span>
            <span className="text-xs font-mono text-green-200">
              [{curl[0].toFixed(3)}, {curl[1].toFixed(3)}, {curl[2].toFixed(3)}]
            </span>
          </div>
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>大小: {curlMag.toFixed(4)}</span>
            <span>{curlMag > 0.01 ? (curl[2] > 0 ? '逆时针 ↺' : '顺时针 ↻') : '无旋转'}</span>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            旋度衡量场在某点的旋转趋势。想象放个小风车：{'\n'}
            旋度≠0 → 风车会转动。旋度=0 → 风车不转（保守场）。
          </p>
        </div>

        {/* Visual hint */}
        {(!showDivergence || !showCurl) && (
          <div className="mt-3 p-3 bg-ink-800 rounded-xl border border-brass/10">
            <p className="text-[10px] text-stone-500 leading-relaxed">
              提示：在左侧面板勾选
              {!showDivergence && <span className="text-red-300">&ldquo;散度热力图&rdquo;</span>}
              {!showDivergence && !showCurl && ' 和 '}
              {!showCurl && <span className="text-green-300">&ldquo;旋度场&rdquo;</span>}
              ，可直观看到散度和旋度的空间分布，帮助理解这两个概念。
            </p>
          </div>
        )}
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
  const [tab, setTab] = useState<'bookmarks' | 'history' | 'appearance' | 'ai'>('bookmarks');

  return (
    <div className="space-y-4 pt-4 mt-4 border-t border-slate-800">
      {/* Tabs */}
      <div className="flex gap-1 bg-ink-800 rounded-lg p-0.5">
        {([
          { key: 'bookmarks', label: '书签' },
          { key: 'history', label: '历史' },
          { key: 'appearance', label: '外观' },
          { key: 'ai', label: 'AI助手' },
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

      <Suspense fallback={<div className="text-xs text-slate-500 text-center py-4">加载中...</div>}>
        {tab === 'bookmarks' && <BookmarkPanel />}
        {tab === 'history' && <HistoryList />}
        {tab === 'appearance' && <AppearanceSettings />}
        {tab === 'ai' && <AiChat />}
      </Suspense>
    </div>
  );
}

function AxisLegend() {
  const colors = useStore((s) => s.canvasColors);
  return (
    <div className="flex items-center gap-4 mb-4 pb-3 border-b border-slate-700/50">
      <span className="text-[10px] text-slate-500">坐标轴</span>
      {(['X', 'Y', 'Z'] as const).map((axis) => (
        <div key={axis} className="flex items-center gap-1.5">
          <span
            className="inline-block w-3 h-3 rounded-full"
            style={{ backgroundColor: colors[`axis${axis}` as keyof typeof colors] }}
          />
          <span className="text-[11px] text-slate-400 font-mono">{axis}轴</span>
        </div>
      ))}
    </div>
  );
}

export default function RightPanel() {
  const mode = useStore((s) => s.visualizationMode);

  return (
    <div className="h-full overflow-y-auto p-5 bg-ink-900/90 border-l border-ink-700">
      <AxisLegend />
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
