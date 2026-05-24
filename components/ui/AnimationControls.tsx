'use client';

import { useStore } from '@/lib/store';
import { useMemo } from 'react';
import { evaluate } from 'mathjs';

export default function AnimationControls() {
  const {
    funcExpr, bounds, integralType,
    animPlaying, animSubdivisions, animSpeed,
    sweepMode, sweepPosition,
    selectedPrism, showCurveBall,
    setAnimPlaying, setAnimSubdivisions, setAnimSpeed, resetAnimation,
    setSweepMode, setShowCurveBall,
  } = useStore();

  const { riemannSum, trueValue } = useMemo(() => {
    const { xMin, xMax, yMin, yMax } = bounds;
    const n = animSubdivisions;
    const stepX = (xMax - xMin) / n;
    const stepY = (yMax - yMin) / n;

    let sum = 0;
    try {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const x = xMin + (i + 0.5) * stepX;
          const y = yMin + (j + 0.5) * stepY;
          const val = evaluate(funcExpr, { x, y, X: x, Y: y });
          if (isFinite(val)) sum += val * stepX * stepY;
        }
      }
    } catch { /* ignore */ }

    // Fine resolution for "true" value
    const fine = 80;
    const fStepX = (xMax - xMin) / fine;
    const fStepY = (yMax - yMin) / fine;
    let fineSum = 0;
    try {
      for (let i = 0; i < fine; i++) {
        for (let j = 0; j < fine; j++) {
          const x = xMin + (i + 0.5) * fStepX;
          const y = yMin + (j + 0.5) * fStepY;
          const val = evaluate(funcExpr, { x, y, X: x, Y: y });
          if (isFinite(val)) fineSum += val * fStepX * fStepY;
        }
      }
    } catch { /* ignore */ }

    return { riemannSum: sum, trueValue: fineSum };
  }, [funcExpr, bounds, animSubdivisions]);

  const error = trueValue !== 0
    ? Math.abs((riemannSum - trueValue) / trueValue) * 100
    : 0;

  if (integralType !== 'double') return null;

  return (
    <div className="space-y-4 mt-4 pt-4 border-t border-purple-900/30">
      <h3 className="text-sm font-bold text-purple-300 flex items-center gap-2">
        <span>🎬</span> Riemann 动画
      </h3>

      {/* Play/Pause + Reset */}
      <div className="flex gap-2">
        <button
          onClick={() => setAnimPlaying(!animPlaying)}
          className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
            animPlaying
              ? 'bg-amber-600 text-white'
              : 'bg-purple-600 text-white hover:bg-purple-500'
          }`}
        >
          {animPlaying ? '⏸ 暂停' : '▶ 播放'}
        </button>
        <button
          onClick={resetAnimation}
          className="px-3 py-2 bg-slate-700 text-slate-300 rounded-lg text-sm hover:bg-slate-600 transition-all"
        >
          ↺
        </button>
      </div>

      {/* Subdivisions */}
      <div>
        <label className="text-[10px] text-slate-500 mb-0.5 block">
          切分数: <span className="text-purple-300 font-mono">{animSubdivisions}×{animSubdivisions}</span>
        </label>
        <input
          type="range"
          min="2"
          max="500"
          value={animSubdivisions}
          onChange={(e) => {
            resetAnimation();
            setAnimSubdivisions(parseInt(e.target.value));
          }}
          className="w-full accent-purple-500 h-1"
        />
      </div>

      {/* Speed */}
      <div>
        <label className="text-[10px] text-slate-500 mb-0.5 block">
          速度: <span className="text-purple-300 font-mono">{animSpeed}x</span>
        </label>
        <input
          type="range"
          min="1"
          max="10"
          value={animSpeed}
          onChange={(e) => setAnimSpeed(parseInt(e.target.value))}
          className="w-full accent-purple-500 h-1"
        />
      </div>

      {/* Stats */}
      <div className="bg-slate-800 rounded-lg p-3 space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-slate-400">Riemann 和 ({animSubdivisions}×{animSubdivisions})</span>
          <span className="text-purple-300 font-mono">{riemannSum.toFixed(6)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">精确近似 (80×80)</span>
          <span className="text-emerald-400 font-mono">{trueValue.toFixed(6)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">相对误差</span>
          <span className={`font-mono ${error < 1 ? 'text-emerald-400' : error < 10 ? 'text-amber-400' : 'text-red-400'}`}>
            {error.toFixed(3)}%
          </span>
        </div>
      </div>

      {/* Selected prism annotation */}
      {selectedPrism && (() => {
        const { xMin, xMax, yMin, yMax } = bounds;
        const stepX = (xMax - xMin) / animSubdivisions;
        const stepY = (yMax - yMin) / animSubdivisions;
        const cx = xMin + (selectedPrism.i + 0.5) * stepX;
        const cy = yMin + (selectedPrism.j + 0.5) * stepY;
        let fVal = 0;
        try { fVal = evaluate(funcExpr, { x: cx, y: cy, X: cx, Y: cy }); } catch { /* */ }
        const dV = fVal * stepX * stepY;
        return (
          <div className="bg-slate-800 rounded-lg p-3 space-y-2 border border-amber-500/50">
            <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1">
              <span>🔍</span> 选中微分块 [{selectedPrism.i},{selectedPrism.j}]
            </h4>
            <div className="grid grid-cols-2 gap-1 text-[10px]">
              <span className="text-slate-500">中心 x:</span>
              <span className="text-amber-300 font-mono text-right">{cx.toFixed(4)}</span>
              <span className="text-slate-500">中心 y:</span>
              <span className="text-amber-300 font-mono text-right">{cy.toFixed(4)}</span>
              <span className="text-slate-500">f(x,y):</span>
              <span className="text-amber-300 font-mono text-right">{fVal.toFixed(4)}</span>
              <span className="text-slate-500">底面积:</span>
              <span className="text-amber-300 font-mono text-right">{(stepX * stepY).toFixed(4)}</span>
              <span className="text-slate-500">贡献体积:</span>
              <span className="text-amber-300 font-mono text-right">{dV.toFixed(6)}</span>
            </div>
          </div>
        );
      })()}

      {/* Sweep animation */}
      <div className="space-y-3 mt-4 pt-4 border-t border-purple-900/30">
        <h3 className="text-sm font-bold text-purple-300 flex items-center gap-2">
          <span>📐</span> 变量扫描动画
        </h3>

        {/* Sweep mode selector */}
        <div className="flex gap-1 bg-slate-800 rounded-lg p-0.5">
          {(['off', 'x-first', 'y-first'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => {
                setSweepMode(mode);
                if (mode === 'off') setAnimPlaying(false);
              }}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all ${
                sweepMode === mode
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {mode === 'off' ? '关闭' : mode === 'x-first' ? 'X 方向' : 'Y 方向'}
            </button>
          ))}
        </div>

        {sweepMode !== 'off' && (
          <>
            <button
              onClick={() => setAnimPlaying(!animPlaying)}
              className={`w-full py-2 rounded-lg text-sm font-medium transition-all ${
                animPlaying
                  ? 'bg-amber-600 text-white'
                  : 'bg-purple-600 text-white hover:bg-purple-500'
              }`}
            >
              {animPlaying ? '⏸ 暂停扫描' : '▶ 开始扫描'}
            </button>
            <div className="bg-slate-800 rounded-lg p-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">扫描位置</span>
                <span className="text-purple-300 font-mono">{sweepPosition.toFixed(3)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">方向</span>
                <span className="text-purple-300">{sweepMode === 'x-first' ? 'X 轴 →' : 'Y 轴 ↑'}</span>
              </div>
            </div>
          </>
        )}

        <p className="text-[10px] text-slate-600 leading-relaxed">
          {sweepMode === 'x-first'
            ? '平面沿 X 轴从定义域左端扫描到右端，展示截面曲线与区域面积。'
            : sweepMode === 'y-first'
            ? '平面沿 Y 轴从定义域下端扫描到上端，展示截面曲线与区域面积。'
            : '选择扫描方向观察积分变量从定义域最低处上升到最高处的过程。'}
        </p>
      </div>

      {/* Curve ball toggle */}
      <div className="mt-4 pt-4 border-t border-purple-900/30">
        <button
          onClick={() => setShowCurveBall(!showCurveBall)}
          className={`w-full py-2 rounded-lg text-sm font-medium transition-all ${
            showCurveBall
              ? 'bg-pink-600 text-white'
              : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
          }`}
        >
          {showCurveBall ? '🔴 关闭曲线小球' : '⚪ 显示曲线小球'}
        </button>
        <p className="text-[10px] text-slate-600 leading-relaxed mt-1.5">
          粉色发光小球沿函数曲线从积分下限匀速运动到上限，直观展示被积函数的变化趋势。
        </p>
      </div>

      {/* Convergence hint */}
      <p className="text-[10px] text-slate-600 leading-relaxed">
        提高切分数 → Riemann 和逐渐逼近真实积分值。播放动画观察棱柱如何填满曲面下方的体积。
      </p>
    </div>
  );
}
