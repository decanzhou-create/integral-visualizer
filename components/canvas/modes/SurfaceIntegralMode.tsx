'use client';

import { useStore } from '@/lib/store';
import ParametricSurface from '../ParametricSurface';
import SurfaceNormals from '../SurfaceNormals';
import FluxArrows from '../FluxArrows';
import VectorFieldArrows from '../VectorFieldArrows';

export default function SurfaceIntegralMode() {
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
