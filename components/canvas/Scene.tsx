'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import CoordinateSystem from './CoordinateSystem';
import GridPlane from './GridPlane';
import { useStore } from '@/lib/store';
import { useMemo, Suspense, useEffect } from 'react';
import dynamic from 'next/dynamic';
import * as THREE from 'three';
import type { VisualizationMode } from '@/lib/types';

const IntegralMode = dynamic(() => import('./modes/IntegralMode'), { ssr: false });
const VectorFieldMode = dynamic(() => import('./modes/VectorFieldMode'), { ssr: false });
const LineIntegralMode = dynamic(() => import('./modes/LineIntegralMode'), { ssr: false });
const SurfaceIntegralMode = dynamic(() => import('./modes/SurfaceIntegralMode'), { ssr: false });

const MODE_COMPONENTS: Record<VisualizationMode, React.ComponentType> = {
  'integral': IntegralMode,
  'vector-field': VectorFieldMode,
  'line-integral': LineIntegralMode,
  'surface-integral': SurfaceIntegralMode,
};

function SceneBackground() {
  const bgColor = useStore((s) => s.canvasColors.background);
  const { scene } = useThree();

  useEffect(() => {
    scene.background = new THREE.Color(bgColor);
  }, [bgColor, scene]);

  return null;
}

function SceneContent() {
  const bounds = useStore((s) => s.bounds);
  const zBounds = useStore((s) => s.zBounds);
  const integralType = useStore((s) => s.integralType);
  const visualizationMode = useStore((s) => s.visualizationMode);
  const bgColor = useStore((s) => s.canvasColors.background);

  const axisSize = useMemo(
    () => {
      const dims = [
        Math.abs(bounds.xMin), Math.abs(bounds.xMax),
        Math.abs(bounds.yMin), Math.abs(bounds.yMax),
      ];
      if (integralType === 'triple') {
        dims.push(Math.abs(zBounds.zMin), Math.abs(zBounds.zMax));
      }
      const maxDim = Math.max(...dims, 2);
      return maxDim * 1.5;
    },
    [bounds, zBounds, integralType]
  );

  const target = useMemo(() => {
    const cx = (bounds.xMin + bounds.xMax) / 2;
    const cy = (bounds.yMin + bounds.yMax) / 2;
    const cz = (zBounds.zMin + zBounds.zMax) / 2;
    return [cx, cz, cy] as [number, number, number];
  }, [bounds, zBounds]);

  const ModeContent = MODE_COMPONENTS[visualizationMode];

  return (
    <>
      <SceneBackground />
      <fog attach="fog" args={[bgColor, axisSize * 0.8, axisSize * 2.5]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[5, 8, 5]} intensity={1.0} castShadow />
      <directionalLight position={[-3, 2, -3]} intensity={0.3} />
      <CoordinateSystem size={axisSize} />
      <GridPlane
        xMin={-axisSize}
        xMax={axisSize}
        yMin={-axisSize}
        yMax={axisSize}
        zOffset={0}
      />
      <Suspense fallback={null}>
        <ModeContent />
      </Suspense>
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={0.5}
        maxDistance={Math.max(axisSize * 5, 50)}
        target={target}
      />
    </>
  );
}

export default function Scene() {
  const bgColor = useStore((s) => s.canvasColors.background);

  return (
    <Canvas
      camera={{ position: [8, 8, 8], fov: 45 }}
      style={{ background: bgColor }}
      gl={{ antialias: true, alpha: false }}
    >
      <SceneContent />
    </Canvas>
  );
}
