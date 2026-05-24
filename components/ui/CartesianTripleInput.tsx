'use client';

import { useStore } from '@/lib/store';

export default function CartesianTripleInput() {
  const bounds = useStore((s) => s.cartesianTripleBounds!);
  const setBounds = useStore((s) => s.setCartesianTripleBounds);

  return (
    <div className="space-y-3">
      <label className="text-xs text-purple-300/70 block">直角坐标积分域</label>

      {/* x bounds - outermost, constants */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { key: 'xMin', label: 'x 下界 (常数)' },
          { key: 'xMax', label: 'x 上界 (常数)' },
        ].map(({ key, label }) => (
          <div key={key}>
            <span className="text-[10px] text-slate-500">{label}</span>
            <input
              type="text"
              value={bounds[key as keyof typeof bounds]}
              onChange={(e) => setBounds({ [key]: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                         focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
            />
          </div>
        ))}
      </div>

      {/* y bounds - may reference x */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { key: 'yMin', label: 'y 下界 (可含 x)' },
          { key: 'yMax', label: 'y 上界 (可含 x)' },
        ].map(({ key, label }) => (
          <div key={key}>
            <span className="text-[10px] text-slate-500">{label}</span>
            <input
              type="text"
              value={bounds[key as keyof typeof bounds]}
              onChange={(e) => setBounds({ [key]: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                         focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
            />
          </div>
        ))}
      </div>

      {/* z bounds - may reference x, y */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { key: 'zMin', label: 'z 下界 (可含 x, y)' },
          { key: 'zMax', label: 'z 上界 (可含 x, y)' },
        ].map(({ key, label }) => (
          <div key={key}>
            <span className="text-[10px] text-slate-500">{label}</span>
            <input
              type="text"
              value={bounds[key as keyof typeof bounds]}
              onChange={(e) => setBounds({ [key]: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                         focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
            />
          </div>
        ))}
      </div>

      <p className="text-[10px] text-slate-500 leading-relaxed">
        积分顺序: ∭ f(x,y,z) dz dy dx<br />
        使用 mathjs 表达式，支持 +, -, *, /, ^, sqrt(), sin(), cos() 等<br />
        例: zMax=<span className="text-purple-300 font-mono">1-x-y</span>, yMax=<span className="text-purple-300 font-mono">1-x</span>
      </p>
    </div>
  );
}
