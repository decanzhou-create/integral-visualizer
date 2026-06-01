'use client';

import { useStore } from '@/lib/store';
import type { ColorScheme } from '@/lib/types';

const SCHEMES: { key: ColorScheme; label: string; desc: string }[] = [
  { key: 'default', label: '默认', desc: '蓝→红 HSL' },
  { key: 'protanopia', label: 'Protanopia', desc: '蓝→黄' },
  { key: 'deuteranopia', label: 'Deuteranopia', desc: '蓝→橙' },
  { key: 'tritanopia', label: 'Tritanopia', desc: '红→青' },
  { key: 'warm-paper', label: '暖纸', desc: '奶油→棕' },
];

const DEFAULTS = {
  background: '#0f0f24',
  grid: '#d4ccbe',
  axisX: '#c4554d',
  axisY: '#5a9e7e',
  axisZ: '#5b8c9e',
};

const WARM_DEFAULTS = {
  background: '#fef4ee',
  grid: '#a89080',
  axisX: '#e07840',
  axisY: '#6b9e7a',
  axisZ: '#8A7FBB',
};

const COLORS: { key: keyof typeof DEFAULTS; label: string }[] = [
  { key: 'background', label: '背景色' },
  { key: 'grid', label: '网格线' },
  { key: 'axisX', label: 'X 轴' },
  { key: 'axisY', label: 'Y 轴' },
  { key: 'axisZ', label: 'Z 轴' },
];

function getGradientCSS(scheme: ColorScheme): string {
  const stops = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
  const colors = stops.map((t) => {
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
    const hue = (1 - t) * 0.66;
    const h = hue * 360;
    return `hsl(${Math.round(h)}, 85%, 55%)`;
  });
  return `linear-gradient(90deg, ${colors.join(', ')})`;
}

export default function AppearanceSettings() {
  const colorScheme = useStore((s) => s.colorScheme);
  const setColorScheme = useStore((s) => s.setColorScheme);
  const canvasColors = useStore((s) => s.canvasColors);
  const setCanvasColors = useStore((s) => s.setCanvasColors);
  const isWarm = colorScheme === 'warm-paper';

  const handleReset = () => setCanvasColors(isWarm ? WARM_DEFAULTS : DEFAULTS);

  return (
    <div className="space-y-5">
      {/* 配色方案 */}
      <div>
        <h2 className="text-lg font-bold text-brass tracking-wide border-b border-brass/20 pb-2 mb-3">
          配色方案
        </h2>
        <div className="grid grid-cols-1 gap-2">
          {SCHEMES.map(({ key, label, desc }) => (
            <button
              key={key}
              onClick={() => setColorScheme(key)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-left transition-all ${
                colorScheme === key
                  ? 'bg-brass/15 border-2 border-brass/40'
                  : 'border-2 border-transparent hover:bg-ink-700/50'
              }`}
            >
              <div
                className="w-8 h-8 rounded-[4px] shrink-0 border border-ink-700"
                style={{
                  background: `linear-gradient(135deg, ${getGradientCSS(key).split(', ').slice(0, 1)}, ${getGradientCSS(key).split(', ').slice(-1)})`,
                }}
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-stone-200">{label}</div>
                <div className="text-[10px] text-stone-500">{desc}</div>
              </div>
              {colorScheme === key && (
                <span className="ml-auto text-brass text-sm">✓</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 色谱预览 */}
      <div className="p-3 rounded-[4px] border-2 border-ink-700/50">
        <p className="text-[10px] text-stone-500 mb-2 font-semibold tracking-wider">
          色谱预览
        </p>
        <div
          className="h-5 rounded-[4px]"
          style={{ background: getGradientCSS(colorScheme) }}
        />
      </div>

      {/* Canvas 颜色 */}
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-brass tracking-wide border-b border-brass/20 pb-2">
            场景颜色
          </h2>
          <button
            onClick={handleReset}
            className="text-[10px] text-stone-500 hover:text-brass transition-colors min-h-[28px]"
          >
            恢复默认
          </button>
        </div>

        <div className="mt-3 space-y-3">
          {COLORS.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between">
              <span className="text-xs text-stone-400">{label}</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-stone-600 font-mono w-16 text-right">
                  {canvasColors[key]}
                </span>
                <div className="relative">
                  <input
                    type="color"
                    value={canvasColors[key]}
                    onChange={(e) => setCanvasColors({ [key]: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer border border-ink-600
                               bg-transparent appearance-none
                               [&::-webkit-color-swatch-wrapper]:p-0
                               [&::-webkit-color-swatch]:rounded-md
                               [&::-webkit-color-swatch]:border-0"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 3D 曲面颜色（仅暖纸） */}
        {isWarm && (
          <div className="mt-4 pt-4 border-t border-ink-600/50">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-stone-400">3D 曲面颜色</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-stone-600 font-mono w-16 text-right">
                  {canvasColors.surfaceColor || '#8fa87a'}
                </span>
                <div className="relative">
                  <input
                    type="color"
                    value={canvasColors.surfaceColor || '#8fa87a'}
                    onChange={(e) => setCanvasColors({ surfaceColor: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer border border-ink-600
                               bg-transparent appearance-none
                               [&::-webkit-color-swatch-wrapper]:p-0
                               [&::-webkit-color-swatch]:rounded-md
                               [&::-webkit-color-swatch]:border-0"
                  />
                </div>
              </div>
            </div>
            {/* 预选颜色 */}
            <div className="flex flex-wrap gap-2">
              {[
                { color: '#8fa87a', label: '绿豆绿' },
                { color: '#b5c1a7', label: '浅鼠尾草' },
                { color: '#6d8060', label: '深鼠尾草' },
                { color: '#c0a090', label: '暖灰粉' },
                { color: '#a08070', label: '大地棕' },
                { color: '#9a8a9c', label: '丁香紫' },
                { color: '#8a9eb0', label: '雾霾蓝' },
                { color: '#c8b090', label: '奶茶色' },
              ].map(({ color, label }) => (
                <button
                  key={color}
                  onClick={() => setCanvasColors({ surfaceColor: color })}
                  className="flex flex-col items-center gap-1"
                  title={label}
                >
                  <div
                    className="w-7 h-7 rounded-[4px] border-2 transition-all"
                    style={{
                      backgroundColor: color,
                      borderColor: (canvasColors.surfaceColor || '#8fa87a') === color
                        ? 'var(--brass)' : 'var(--ink-600)',
                    }}
                  />
                  <span className="text-[8px] text-stone-500 whitespace-nowrap">{label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
