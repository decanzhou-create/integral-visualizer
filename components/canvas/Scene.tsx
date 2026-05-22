'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import IntegralSurface from './IntegralSurface';
import TripleVolume from './TripleVolume';
import RiemannPrisms from './RiemannPrisms';
import PolarRiemannPrisms from './PolarRiemannPrisms';
import SweepPlane from './SweepPlane';
import SpecialPoints from './SpecialPoints';
import CoordinateSystem from './CoordinateSystem';
import GridPlane from './GridPlane';
import PolarGrid from './PolarGrid';
import VectorFieldArrows from './VectorFieldArrows';
import Streamlines from './Streamlines';
import EquipotentialSurfaces from './EquipotentialSurfaces';
import PathCurve from './PathCurve';
import PathParticle from './PathParticle';
import FieldAlongPath from './FieldAlongPath';
import ParametricSurface from './ParametricSurface';
import SurfaceNormals from './SurfaceNormals';
import FluxArrows from './FluxArrows';
import { useStore } from '@/lib/store';
import { useMemo, Suspense } from 'react';
import type { VisualizationMode } from '@/lib/types';

function IntegralMode() {
  const integralType = useStore((s) => s.integralType);
  const coordinateSystem = useStore((s) => s.coordinateSystem);

  if (integralType === 'triple') return <TripleVolume />;

  if (coordinateSystem === 'polar') {
    return (
      <>
        <IntegralSurface />
        <PolarGrid />
        <PolarRiemannPrisms />
        <SweepPlane />
        <SpecialPoints />
      </>
    );
  }

  return (
    <>
      <IntegralSurface />
      <RiemannPrisms />
      <SweepPlane />
      <SpecialPoints />
    </>
  );
}

function VectorFieldMode() {
  return (
    <>
      <VectorFieldArrows />
      <Streamlines />
      <EquipotentialSurfaces />
    </>
  );
}

function LineIntegralMode() {
  return (
    <>
      <VectorFieldArrows />
      <PathCurve />
      <FieldAlongPath />
      <PathParticle />
    </>
  );
}

function SurfaceIntegralMode() {
  const showNormals = useStore((s) => s.showNormals);
  const showFluxArrows = useStore((s) => s.showFluxArrows);

  return (
    <>
      <ParametricSurface />
      {showNormals && <SurfaceNormals />}
      {showFluxArrows && <FluxArrows />}
      <VectorFieldArrows />
    </>
  );
}

const MODE_COMPONENTS: Record<VisualizationMode, React.ComponentType> = {
  'integral': IntegralMode,
  'vector-field': VectorFieldMode,
  'line-integral': LineIntegralMode,
  'surface-integral': SurfaceIntegralMode,
};

function SceneContent() {
  const bounds = useStore((s) => s.bounds);
  const zBounds = useStore((s) => s.zBounds);
  const integralType = useStore((s) => s.integralType);
  const visualizationMode = useStore((s) => s.visualizationMode);
  const bgColor = useStore((s) => s.canvasColors.background);

  const axisSize = useMemo(
    () => {
      const maxDim = Math.max(
        Math.abs(bounds.xMin), Math.abs(bounds.xMax),
        Math.abs(bounds.yMin), Math.abs(bounds.yMax),
        Math.abs(zBounds.zMin), Math.abs(zBounds.zMax),
        2
      );
      return maxDim * 1.5;
    },
    [bounds, zBounds]
  );

  const target = useMemo(() => {
    if (integralType === 'triple') {
      return [
        (bounds.xMin + bounds.xMax) / 2,
        (zBounds.zMin + zBounds.zMax) / 2,
        (bounds.yMin + bounds.yMax) / 2,
      ] as [number, number, number];
    }
    return [
      (bounds.xMin + bounds.xMax) / 2,
      0.5,
      (bounds.yMin + bounds.yMax) / 2,
    ] as [number, number, number];
  }, [bounds, zBounds, integralType]);

  const ModeContent = MODE_COMPONENTS[visualizationMode];

  return (
    <>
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
        maxDistance={15}
        target={target}
      />
    </>
  );
}

export default function Scene() {
  const bgColor = useStore((s) => s.canvasColors.background);

  return (
    <Canvas
      camera={{ position: [3, 3.5, 3], fov: 45 }}
      style={{ background: bgColor }}
      gl={{ antialias: true, alpha: false }}
    >
      <SceneContent />
    </Canvas>
  );
}
