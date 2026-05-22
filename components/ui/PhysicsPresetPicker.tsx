'use client';

import { useStore } from '@/lib/store';
import { PHYSICS_PRESETS } from '@/lib/physics-presets';

export default function PhysicsPresetPicker() {
  const activePreset = useStore((s) => s.activePreset);
  const setVectorField = useStore((s) => s.setVectorField);
  const setBounds = useStore((s) => s.setBounds);
  const setZBounds = useStore((s) => s.setZBounds);

  const handleSelect = (presetId: string) => {
    const preset = PHYSICS_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setVectorField(preset.vectorField);
    setBounds(preset.defaultBounds);
    if (preset.defaultZBounds) setZBounds(preset.defaultZBounds);
    // Update store to mark active preset
    useStore.setState({ activePreset: presetId });
  };

  return (
    <div className="space-y-2">
      <label className="text-xs text-purple-300/70 block">物理预设</label>
      <div className="grid grid-cols-2 gap-1.5">
        {PHYSICS_PRESETS.map((preset) => {
          const active = activePreset === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => handleSelect(preset.id)}
              className={`text-left px-2.5 py-2 rounded-lg text-[11px] transition-all border ${
                active
                  ? 'bg-purple-600/30 border-purple-500/50 text-purple-200'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              <div className="font-medium text-xs">{preset.label}</div>
              <div className="text-[10px] mt-0.5 opacity-70 leading-tight">
                {preset.description.length > 30
                  ? preset.description.slice(0, 30) + '...'
                  : preset.description}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
