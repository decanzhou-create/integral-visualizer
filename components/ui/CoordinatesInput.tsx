'use client';

import { useStore } from '@/lib/store';

export default function CoordinatesInput() {
  const polarBounds = useStore((s) => s.polarBounds);
  const setPolarBounds = useStore((s) => s.setPolarBounds);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs text-purple-300/70">极坐标域</label>
        <div className="flex gap-1">
          {(['rad', 'deg'] as const).map((unit) => (
            <button
              key={unit}
              onClick={() => setPolarBounds({ thetaUnit: unit })}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${
                polarBounds.thetaUnit === unit
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {unit === 'rad' ? '弧度' : '角度'}
            </button>
          ))}
        </div>
      </div>

      {/* r bounds */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { key: 'rMin', label: 'r 下界' },
          { key: 'rMax', label: 'r 上界' },
        ].map(({ key, label }) => (
          <div key={key}>
            <span className="text-[10px] text-slate-500">{label}</span>
            <input
              type="text"
              inputMode="decimal"
              value={polarBounds[key as keyof typeof polarBounds] as number}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '' || raw === '-') return;
                const n = parseFloat(raw);
                if (!isNaN(n)) setPolarBounds({ [key]: n });
              }}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                         focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
            />
          </div>
        ))}
      </div>

      {/* theta bounds */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { key: 'thetaMin', label: polarBounds.thetaUnit === 'deg' ? 'θ 下界 (°)' : 'θ 下界 (rad)' },
          { key: 'thetaMax', label: polarBounds.thetaUnit === 'deg' ? 'θ 上界 (°)' : 'θ 上界 (rad)' },
        ].map(({ key, label }) => (
          <div key={key}>
            <span className="text-[10px] text-slate-500">{label}</span>
            <input
              type="text"
              inputMode="decimal"
              value={
                key === 'thetaMin'
                  ? polarBounds.thetaMin
                  : polarBounds.thetaMax
              }
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '' || raw === '-') return;
                const n = parseFloat(raw);
                if (!isNaN(n)) setPolarBounds({ [key]: n });
              }}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                         focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
            />
          </div>
        ))}
      </div>

      <p className="text-[10px] text-slate-500 leading-relaxed">
        面积微元: <span className="text-purple-300 font-mono">r dr dθ</span>（含 Jacobian 因子 r）
      </p>
    </div>
  );
}
