'use client';

import { useStore } from '@/lib/store';

export default function SphericalInput() {
  const sphericalBounds = useStore((s) => s.sphericalBounds);
  const setSphericalBounds = useStore((s) => s.setSphericalBounds);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs text-purple-300/70">球面坐标域</label>
        <span className="text-[9px] text-slate-600">rad/deg</span>
      </div>

      {/* rho bounds */}
      <div className="grid grid-cols-2 gap-2">
        {([
          { key: 'rhoMin', label: 'ρ 下界' },
          { key: 'rhoMax', label: 'ρ 上界' },
        ] as const).map(({ key, label }) => (
          <div key={key}>
            <span className="text-[10px] text-slate-500">{label}</span>
            <input
              type="text"
              value={sphericalBounds[key]}
              onChange={(e) => setSphericalBounds({ [key]: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                         focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
            />
          </div>
        ))}
      </div>

      {/* theta bounds */}
      <div className="grid grid-cols-2 gap-2">
        {([
          { key: 'thetaMin', label: sphericalBounds.thetaUnit === 'deg' ? 'θ 下界 (°)' : 'θ 下界 (rad)' },
          { key: 'thetaMax', label: sphericalBounds.thetaUnit === 'deg' ? 'θ 上界 (°)' : 'θ 上界 (rad)' },
        ] as const).map(({ key, label }) => (
          <div key={key}>
            <span className="text-[10px] text-slate-500">{label}</span>
            <input
              type="text"
              value={sphericalBounds[key]}
              onChange={(e) => setSphericalBounds({ [key]: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                         focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
            />
          </div>
        ))}
      </div>

      {/* phi bounds */}
      <div className="grid grid-cols-2 gap-2">
        {([
          { key: 'phiMin', label: sphericalBounds.phiUnit === 'deg' ? 'φ 下界 (°)' : 'φ 下界 (rad)' },
          { key: 'phiMax', label: sphericalBounds.phiUnit === 'deg' ? 'φ 上界 (°)' : 'φ 上界 (rad)' },
        ] as const).map(({ key, label }) => (
          <div key={key}>
            <span className="text-[10px] text-slate-500">{label}</span>
            <input
              type="text"
              value={sphericalBounds[key]}
              onChange={(e) => setSphericalBounds({ [key]: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                         focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
            />
          </div>
        ))}
      </div>

      <p className="text-[10px] text-slate-500 leading-relaxed">
        坐标变换: <span className="text-purple-300 font-mono">x = ρ·sinφ·cosθ, y = ρ·sinφ·sinθ, z = ρ·cosφ</span><br />
        体积微元: <span className="text-purple-300 font-mono">ρ²·sinφ dρ dθ dφ</span><br />
        支持表达式，例: ρMax=<span className="text-purple-300 font-mono">2*cos(phi)</span>
      </p>
    </div>
  );
}
