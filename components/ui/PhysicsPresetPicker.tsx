'use client';

import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { PHYSICS_PRESETS } from '@/lib/physics-presets';
import type { PhysicsPreset } from '@/lib/types';

const CATEGORY_LABELS: Record<PhysicsPreset['category'], { label: string; color: string }> = {
  electrostatics: { label: '静电学', color: 'text-yellow-400' },
  magnetostatics: { label: '静磁学', color: 'text-cyan-400' },
  education: { label: '旋度/散度教学', color: 'text-green-400' },
};

export default function PhysicsPresetPicker() {
  const activePreset = useStore((s) => s.activePreset);
  const setVectorField = useStore((s) => s.setVectorField);
  const setBounds = useStore((s) => s.setBounds);
  const setZBounds = useStore((s) => s.setZBounds);
  const setVisualizationMode = useStore((s) => s.setVisualizationMode);

  const grouped = useMemo(() => {
    const groups: Record<string, PhysicsPreset[]> = {};
    for (const p of PHYSICS_PRESETS) {
      if (!groups[p.category]) groups[p.category] = [];
      groups[p.category].push(p);
    }
    return groups;
  }, []);

  const handleSelect = (presetId: string) => {
    const preset = PHYSICS_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setVisualizationMode('vector-field');
    setVectorField(preset.vectorField);
    setBounds(preset.defaultBounds);
    if (preset.defaultZBounds) setZBounds(preset.defaultZBounds);
    useStore.setState({ activePreset: presetId });
  };

  return (
    <div className="space-y-3">
      <label className="text-xs text-purple-300/70 block">物理预设</label>
      {Object.entries(grouped).map(([category, presets]) => {
        const cat = CATEGORY_LABELS[category as PhysicsPreset['category']];
        return (
          <div key={category}>
            <div className={`text-[10px] font-medium mb-1.5 ${cat?.color || 'text-slate-400'}`}>
              {cat?.label || category}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {presets.map((preset) => {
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
      })}
    </div>
  );
}
