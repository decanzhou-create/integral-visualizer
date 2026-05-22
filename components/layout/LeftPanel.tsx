'use client';

import { useStore } from '@/lib/store';
import InputForm from '@/components/ui/InputForm';
import NaturalInput from '@/components/ui/NaturalInput';
import AnimationControls from '@/components/ui/AnimationControls';
import VectorFieldInput from '@/components/ui/VectorFieldInput';
import PathInput from '@/components/ui/PathInput';
import SurfaceInput from '@/components/ui/SurfaceInput';

export default function LeftPanel() {
  const mode = useStore((s) => s.visualizationMode);

  return (
    <div className="h-full overflow-y-auto p-5 bg-ink-900/90 border-r border-ink-700">
      <NaturalInput />

      {mode === 'integral' && (
        <>
          <InputForm />
          <AnimationControls />
        </>
      )}
      {mode === 'vector-field' && <VectorFieldInput />}
      {mode === 'line-integral' && <PathInput />}
      {mode === 'surface-integral' && <SurfaceInput />}
    </div>
  );
}
