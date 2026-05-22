'use client';

import { useStore } from '@/lib/store';
import type { ZBounds } from '@/lib/types';
import CoordinatesInput from './CoordinatesInput';

export default function InputForm() {
  const {
    integralType, funcExpr, bounds, zBounds, resolution,
    coordinateSystem,
    setType, setFuncExpr, setBounds, setZBounds, setResolution,
    setCoordinateSystem,
  } = useStore();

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

      {/* Coordinate system (double integral only) */}
      {integralType === 'double' && (
        <div>
          <label className="text-xs text-purple-300/70 mb-1.5 block">坐标系</label>
          <div className="flex gap-2">
            {(['cartesian', 'polar'] as const).map((sys) => (
              <button
                key={sys}
                onClick={() => setCoordinateSystem(sys)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                  coordinateSystem === sys
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                {sys === 'cartesian' ? '直角坐标' : '极坐标'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Function expression */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">
          {integralType === 'double' ? 'f(x, y)' : 'f(x, y, z)'} 表达式
        </label>
        <input
          type="text"
          value={funcExpr}
          onChange={(e) => setFuncExpr(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-200
                     focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50
                     font-mono placeholder:text-slate-600"
          placeholder={integralType === 'double' ? 'x^2 + y^2' : '1'}
        />
        <p className="text-[10px] text-slate-500 mt-1">
          支持 +, -, *, /, ^, sqrt(), sin(), cos(), abs() 等
        </p>
      </div>

      {/* XY Bounds (cartesian) or Polar Bounds */}
      {coordinateSystem === 'polar' && integralType === 'double' ? (
        <CoordinatesInput />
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
                  type="number"
                  step="0.1"
                  value={bounds[key as keyof typeof bounds]}
                  onChange={(e) =>
                    setBounds({ [key]: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                             focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Z Bounds (only for triple integral) */}
      {integralType === 'triple' && (
        <div>
          <label className="text-xs text-purple-300/70 mb-1.5 block">z 范围</label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: 'zMin', label: 'z 下界' },
              { key: 'zMax', label: 'z 上界' },
            ].map(({ key, label }) => (
              <div key={key}>
                <span className="text-[10px] text-slate-500">{label}</span>
                <input
                  type="number"
                  step="0.1"
                  value={zBounds[key as keyof ZBounds]}
                  onChange={(e) =>
                    setZBounds({ [key]: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-slate-200
                             focus:outline-none focus:border-purple-500 text-center font-mono mt-0.5"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resolution */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">
          采样精度: <span className="text-purple-300 font-mono">{resolution}</span>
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
    </div>
  );
}
