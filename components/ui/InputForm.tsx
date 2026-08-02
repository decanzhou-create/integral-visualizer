'use client';

import { useRef, useEffect, useCallback } from 'react';
import { useStore } from '@/lib/store';
import type { CoordinateSystem } from '@/lib/types';
import CoordinatesInput from './CoordinatesInput';
import CylindricalInput from './CylindricalInput';
import SphericalInput from './SphericalInput';
import CartesianTripleInput from './CartesianTripleInput';

const QUICK_BUTTONS = [
  { label: 'sin()', template: 'sin()', cursor: 4 },
  { label: 'cos()', template: 'cos()', cursor: 4 },
  { label: 'tan()', template: 'tan()', cursor: 4 },
  { label: 'asin()', template: 'asin()', cursor: 5 },
  { label: 'acos()', template: 'acos()', cursor: 5 },
  { label: 'atan()', template: 'atan()', cursor: 5 },
  { label: 'ln()', template: 'ln()', cursor: 3 },
  { label: 'log()', template: 'log()', cursor: 4 },
  { label: 'exp()', template: 'exp()', cursor: 4 },
  { label: 'sqrt()', template: 'sqrt()', cursor: 5 },
  { label: 'abs()', template: 'abs()', cursor: 4 },
  { label: 'x²', template: '^2', cursor: 2 },
  { label: 'x³', template: '^3', cursor: 2 },
  { label: '1/x', template: '1/', cursor: 2 },
  { label: '|x|', template: 'abs()', cursor: 4 },
  { label: 'eˣ', template: 'exp()', cursor: 4 },
  { label: 'π', template: 'pi', cursor: 2 },
];

const DOMAIN_PRESETS: { id: string; label: string; constraint: string | undefined; bounds?: Record<string, number> }[] = [
  { id: 'none', label: '无', constraint: undefined },
  { id: 'circle', label: '圆形 r=2', constraint: '4 - x^2 - y^2', bounds: { xMin: -2.5, xMax: 2.5, yMin: -2.5, yMax: 2.5 } },
  { id: 'annulus', label: '环形 R=3 r=1', constraint: '(9 - x^2 - y^2) * (x^2 + y^2 - 1)', bounds: { xMin: -3.5, xMax: 3.5, yMin: -3.5, yMax: 3.5 } },
  { id: 'sector', label: '扇区', constraint: '4 - x^2 - y^2', bounds: { xMin: 0, xMax: 2.5, yMin: 0, yMax: 2.5 } },
  { id: 'ellipse', label: '椭圆 a=3 b=2', constraint: '1 - (x/3)^2 - (y/2)^2', bounds: { xMin: -3.5, xMax: 3.5, yMin: -2.5, yMax: 2.5 } },
];

function DomainConstraintInput() {
  const {
    domainConstraint,
    setDomainConstraint, setBounds,
  } = useStore();

  const inputRef = useRef<HTMLInputElement>(null);

  const applyPreset = (preset: typeof DOMAIN_PRESETS[number]) => {
    setDomainConstraint(preset.constraint);
    if (preset.bounds) {
      setBounds(preset.bounds);
    }
  };

  const isActive = (preset: typeof DOMAIN_PRESETS[number]): boolean => {
    if (preset.id === 'none') return !domainConstraint;
    return domainConstraint === preset.constraint;
  };

  return (
    <div>
      <label className="text-xs text-purple-300/70 mb-1.5 block">
        积分区域 D（约束条件）
      </label>
      <input
        ref={inputRef}
        type="text"
        value={domainConstraint ?? ''}
        onChange={(e) => setDomainConstraint(e.target.value || undefined)}
        placeholder="4 - x^2 - y^2（≥ 0 表示在区域内）"
        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-200
                   focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50
                   font-mono placeholder:text-slate-600"
      />
      <div className="flex flex-wrap gap-1 mt-1.5">
        {DOMAIN_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset)}
            className={`rounded text-[10px] px-1.5 py-0.5 font-mono transition-colors border ${
              isActive(preset)
                ? 'bg-purple-600/30 text-purple-300 border-purple-500/40'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border-slate-700'
            }`}
            title={preset.constraint ?? '无约束'}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <p className="text-[10px] text-slate-500 mt-1">
        约束条件 ≥ 0 表示在区域内，支持 x, y 和 mathjs 运算
      </p>
    </div>
  );
}

export default function InputForm() {
  const {
    integralType, funcExpr, bounds, resolution,
    coordinateSystem, showSpecialPoints, tangentPoint, showTangent,
    showCompare, compareFuncExpr,
    setType, setFuncExpr, setBounds, setResolution,
    setCoordinateSystem, setShowSpecialPoints, setTangentPoint,
    setShowCompare, setCompareFuncExpr,
  } = useStore();

  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCursorRef = useRef<number | null>(null);

  useEffect(() => {
    if (pendingCursorRef.current !== null && inputRef.current) {
      const pos = pendingCursorRef.current;
      inputRef.current.setSelectionRange(pos, pos);
      inputRef.current.focus();
      pendingCursorRef.current = null;
    }
  }, [funcExpr]);

  const insertTemplate = useCallback(
    (template: string, cursorOffset: number) => {
      const input = inputRef.current;
      if (!input) return;
      const start = input.selectionStart ?? funcExpr.length;
      const end = input.selectionEnd ?? funcExpr.length;
      const newValue = funcExpr.slice(0, start) + template + funcExpr.slice(end);
      setFuncExpr(newValue);
      pendingCursorRef.current = start + cursorOffset;
    },
    [funcExpr, setFuncExpr]
  );

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-purple-300 tracking-wide border-b border-purple-900/30 pb-2">
        积分输入
      </h2>

      {/* Integral type */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">积分类型</label>
        <div className="flex gap-2">
          {(['double', 'triple'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                integralType === t
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {t === 'double' ? '∬ 二重积分' : '∭ 三重积分'}
            </button>
          ))}
        </div>
      </div>

      {/* Coordinate system */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">坐标系</label>
        <div className="flex gap-2 flex-wrap">
          {integralType === 'double' ? (
            (['cartesian', 'polar'] as CoordinateSystem[]).map((sys) => (
              <button
                key={sys}
                onClick={() => setCoordinateSystem(sys)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all min-w-[60px] ${
                  coordinateSystem === sys
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                {sys === 'cartesian' ? '直角' : '极坐标'}
              </button>
            ))
          ) : (
            (['cartesian', 'cylindrical', 'spherical'] as CoordinateSystem[]).map((sys) => (
              <button
                key={sys}
                onClick={() => setCoordinateSystem(sys)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all min-w-[60px] ${
                  coordinateSystem === sys
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                {sys === 'cartesian' ? '直角' : sys === 'cylindrical' ? '柱面' : '球面'}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Function expression */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">
          {integralType === 'double'
            ? (coordinateSystem === 'polar' ? 'f(r, θ)' : 'f(x, y)')
            : (coordinateSystem === 'cylindrical' ? 'f(r, θ, z)'
              : coordinateSystem === 'spherical' ? 'f(ρ, θ, φ)'
              : 'f(x, y, z)')
          } 表达式
        </label>
        <input
          ref={inputRef}
          type="text"
          value={funcExpr}
          onChange={(e) => setFuncExpr(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-200
                     focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50
                     font-mono placeholder:text-slate-600"
          placeholder={integralType === 'double' ? 'x^2 + y^2' : '1'}
        />
        <div className="flex flex-wrap gap-1 mt-1.5">
          {QUICK_BUTTONS.map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => insertTemplate(btn.template, btn.cursor)}
              className="bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700
                         rounded text-[10px] px-1.5 py-0.5 font-mono transition-colors
                         hover:text-slate-200 active:bg-slate-600"
              title={btn.label}
            >
              {btn.label}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-slate-500 mt-1">
          支持 +, -, *, /, ^, sin, cos, tan, ln/log, exp, sqrt, abs, pi, e 等
        </p>
      </div>

      {/* Domain Constraint (only for double integrals) */}
      {integralType === 'double' && (
        <DomainConstraintInput />
      )}

      {/* Bounds */}
      {coordinateSystem === 'polar' && integralType === 'double' ? (
        <CoordinatesInput />
      ) : coordinateSystem === 'cylindrical' && integralType === 'triple' ? (
        <CylindricalInput />
      ) : coordinateSystem === 'spherical' && integralType === 'triple' ? (
        <SphericalInput />
      ) : (
        <div>
          <label className="text-xs text-purple-300/70 mb-1.5 block">
            {integralType === 'double' ? '积分域 D' : 'xy 投影域 D'}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: 'xMin', label: 'x 下界' },
              { key: 'xMax', label: 'x 上界' },
              { key: 'yMin', label: 'y 下界' },
              { key: 'yMax', label: 'y 上界' },
            ].map(({ key, label }) => (
              <div key={key}>
                <span className="text-[10px] text-slate-500">{label}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={bounds[key as keyof typeof bounds]}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '' || raw === '-') return;
                    const n = parseFloat(raw);
                    if (!isNaN(n)) setBounds({ [key]: n });
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                             focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Z Bounds (only for triple integral in cartesian) */}
      {integralType === 'triple' && coordinateSystem === 'cartesian' && (
        <CartesianTripleInput />
      )}

      {/* Resolution */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">
          曲线光滑度: <span className="text-purple-300 font-mono">{resolution}</span>
        </label>
        <input
          type="range"
          min="15"
          max="150"
          value={resolution}
          onChange={(e) => setResolution(parseInt(e.target.value))}
          className="w-full accent-purple-500 h-1.5"
        />
        <div className="flex justify-between text-[10px] text-slate-600 mt-0.5">
          <span>低</span>
          <span>高</span>
        </div>
      </div>

      {/* Tangent Point (only for double integral in cartesian) */}
      {integralType === 'double' && coordinateSystem === 'cartesian' && (
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <label className="text-xs text-blue-300/70 block">切平面点 (x₀, y₀)</label>
          <div className="grid grid-cols-2 gap-2">
            {(['x', 'y'] as const).map((axis) => (
              <div key={axis}>
                <span className="text-[10px] text-slate-500">{axis}₀</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={tangentPoint?.[axis] ?? (axis === 'x' ? (bounds.xMin + bounds.xMax) / 2 : (bounds.yMin + bounds.yMax) / 2)}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '' || raw === '-') return;
                    const val = parseFloat(raw);
                    if (isNaN(val)) return;
                    const other = tangentPoint
                      ? (axis === 'x' ? tangentPoint.y : tangentPoint.x)
                      : (axis === 'x' ? (bounds.yMin + bounds.yMax) / 2 : (bounds.xMin + bounds.xMax) / 2);
                    setTangentPoint({
                      x: axis === 'x' ? val : other,
                      y: axis === 'y' ? val : other,
                    });
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                             focus:outline-none focus:border-blue-500 text-center font-mono mt-0.5"
                />
              </div>
            ))}
          </div>
          <button
            onClick={() => {
              if (showTangent) {
                useStore.setState({ showTangent: false });
              } else {
                const pt = tangentPoint ?? {
                  x: (bounds.xMin + bounds.xMax) / 2,
                  y: (bounds.yMin + bounds.yMax) / 2,
                };
                setTangentPoint(pt);
              }
            }}
            className={`w-full py-1.5 rounded-lg text-xs font-medium transition-all ${
              showTangent
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-slate-200'
            }`}
          >
            {showTangent ? '🔵 切平面已显示' : '显示切平面 & 法线'}
          </button>
          <p className="text-[10px] text-slate-600 leading-relaxed">
            在曲面上指定点处显示切平面（蓝色半透明）和法线（橙色），右侧面板显示方程。
          </p>
        </div>
      )}

      {/* Special Points Toggle (only for double integral) */}
      {integralType === 'double' && (
        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          <div>
            <span className="text-xs text-purple-300/70">特殊点标记</span>
            <p className="text-[10px] text-slate-500 mt-0.5">极值、鞍点、间断点</p>
          </div>
          <button
            onClick={() => setShowSpecialPoints(!showSpecialPoints)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              showSpecialPoints
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {showSpecialPoints ? '显示' : '隐藏'}
          </button>
        </div>
      )}

      {/* Function comparison (cartesian double only) */}
      {integralType === 'double' && coordinateSystem === 'cartesian' && (
        <div className="pt-3 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-amber-400/80">函数对比</span>
            <button
              onClick={() => setShowCompare(!showCompare)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                showCompare
                  ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {showCompare ? '开启' : '关闭'}
            </button>
          </div>
          {showCompare && (
            <input
              type="text"
              value={compareFuncExpr}
              onChange={(e) => setCompareFuncExpr(e.target.value)}
              placeholder="对比函数，如 x^2 - y^2"
              className="w-full bg-ink-800 border border-amber-700/40 rounded-lg px-3 py-1.5 text-xs text-amber-200 placeholder:text-stone-600 focus:outline-none focus:border-amber-400/60 transition-colors"
            />
          )}
        </div>
      )}
    </div>
  );
}
