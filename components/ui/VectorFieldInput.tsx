'use client';

import { useStore } from '@/lib/store';
import PhysicsPresetPicker from './PhysicsPresetPicker';

export default function VectorFieldInput() {
  const vectorField = useStore((s) => s.vectorField);
  const bounds = useStore((s) => s.bounds);
  const zBounds = useStore((s) => s.zBounds);
  const showStreamlines = useStore((s) => s.showStreamlines);
  const streamlineDensity = useStore((s) => s.streamlineDensity);
  const showEquipotential = useStore((s) => s.showEquipotential);
  const showDivergence = useStore((s) => s.showDivergence);
  const showCurl = useStore((s) => s.showCurl);
  const arrowScale = useStore((s) => s.arrowScale);
  const setVectorField = useStore((s) => s.setVectorField);
  const setBounds = useStore((s) => s.setBounds);
  const setZBounds = useStore((s) => s.setZBounds);

  const updateComponent = (idx: number, value: string) => {
    const comps = [...vectorField.components] as [string, string, string];
    comps[idx] = value;
    setVectorField({ components: comps });
  };

  const labels =
    vectorField.domain === '2d'
      ? ['Fx (x, y)', 'Fy (x, y)', 'Fz (z=0)']
      : ['Fx (x,y,z)', 'Fy (x,y,z)', 'Fz (x,y,z)'];

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-purple-300 tracking-wide border-b border-purple-900/30 pb-2">
        向量场设置
      </h2>

      {/* Physics Presets */}
      <PhysicsPresetPicker />

      {/* Field components */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">
          场分量 (mathjs表达式)
        </label>
        <div className="space-y-1.5">
          {vectorField.components.map((comp, idx) => (
            <div key={idx}>
              <span className="text-[10px] text-slate-500">{labels[idx]}</span>
              <input
                type="text"
                value={comp}
                onChange={(e) => updateComponent(idx, e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200
                           focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50
                           font-mono placeholder:text-slate-600"
              />
            </div>
          ))}
        </div>
        <p className="text-[10px] text-slate-500 mt-1">
          支持 x, y, z, sin(), cos(), sqrt(), abs() 等
        </p>
      </div>

      {/* Domain selector */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">场域维度</label>
        <div className="flex gap-2">
          {(['2d', '3d'] as const).map((d) => (
            <button
              key={d}
              onClick={() => setVectorField({ domain: d })}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                vectorField.domain === d
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {d === '2d' ? '2D 平面场' : '3D 空间场'}
            </button>
          ))}
        </div>
      </div>

      {/* XY Bounds */}
      <div>
        <label className="text-xs text-purple-300/70 mb-1.5 block">显示范围 (XY)</label>
        <div className="grid grid-cols-2 gap-2">
          {['xMin', 'xMax', 'yMin', 'yMax'].map((key) => (
            <div key={key}>
              <span className="text-[10px] text-slate-500">{key}</span>
              <input
                type="number"
                step="10"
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

      {/* Z Bounds (3D only) */}
      {vectorField.domain === '3d' && (
        <div>
          <label className="text-xs text-purple-300/70 mb-1.5 block">Z 范围</label>
          <div className="grid grid-cols-2 gap-2">
            {['zMin', 'zMax'].map((key) => (
              <div key={key}>
                <span className="text-[10px] text-slate-500">{key}</span>
                <input
                  type="number"
                  step="10"
                  value={zBounds[key as 'zMin' | 'zMax']}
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

      {/* Toggles */}
      <div className="space-y-2">
        <label className="text-xs text-purple-300/70 mb-1.5 block">显示选项</label>

        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showStreamlines}
            onChange={(e) =>
              useStore.setState({ showStreamlines: e.target.checked })
            }
            className="accent-purple-500"
          />
          显示流线
        </label>

        {showStreamlines && (
          <div>
            <span className="text-[10px] text-slate-500">流线密度</span>
            <input
              type="range"
              min="3"
              max="20"
              value={streamlineDensity}
              onChange={(e) =>
                useStore.setState({ streamlineDensity: parseInt(e.target.value) })
              }
              className="w-full accent-purple-500 h-1"
            />
          </div>
        )}

        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showEquipotential}
            onChange={(e) =>
              useStore.setState({ showEquipotential: e.target.checked })
            }
            className="accent-purple-500"
          />
          显示等势线
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showDivergence}
            onChange={(e) =>
              useStore.setState({ showDivergence: e.target.checked })
            }
            className="accent-red-500"
          />
          显示散度热力图
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showCurl}
            onChange={(e) =>
              useStore.setState({ showCurl: e.target.checked })
            }
            className="accent-green-500"
          />
          显示旋度场
        </label>
      </div>

      {/* Arrow scale */}
      <div>
        <label className="text-[10px] text-slate-500 mb-0.5 block">
          箭头缩放: <span className="text-purple-300 font-mono">{arrowScale.toFixed(1)}</span>
        </label>
        <input
          type="range"
          min="0.2"
          max="2"
          step="0.1"
          value={arrowScale}
          onChange={(e) =>
            useStore.setState({ arrowScale: parseFloat(e.target.value) })
          }
          className="w-full accent-purple-500 h-1"
        />
      </div>
    </div>
  );
}
