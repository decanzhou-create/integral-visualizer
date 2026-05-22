'use client';

import { useStore } from '@/lib/store';

const DEFAULTS = {
  background: '#0f0f24',
  grid: '#d4ccbe',
  axisX: '#c4554d',
  axisY: '#5a9e7e',
  axisZ: '#5b8c9e',
};

const COLORS: { key: keyof typeof DEFAULTS; label: string }[] = [
  { key: 'background', label: '背景色' },
  { key: 'grid', label: '网格线' },
  { key: 'axisX', label: 'X 轴' },
  { key: 'axisY', label: 'Y 轴' },
  { key: 'axisZ', label: 'Z 轴' },
];

export default function AppearanceSettings() {
  const canvasColors = useStore((s) => s.canvasColors);
  const setCanvasColors = useStore((s) => s.setCanvasColors);

  const handleReset = () => setCanvasColors(DEFAULTS);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-brass tracking-wide border-b border-brass/20 pb-2">
          外观设置
        </h2>
        <button
          onClick={handleReset}
          className="text-[10px] text-stone-500 hover:text-brass transition-colors min-h-[28px]"
        >
          恢复默认
        </button>
      </div>

      <div className="space-y-3">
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
    </div>
  );
}
