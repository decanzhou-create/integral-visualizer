'use client';

import { useStore } from '@/lib/store';
import VectorFieldArrows from '../VectorFieldArrows';
import Streamlines from '../Streamlines';
import EquipotentialSurfaces from '../EquipotentialSurfaces';
import DivergenceHeatmap from '../DivergenceHeatmap';
import CurlField from '../CurlField';
import FieldParticles from '../FieldParticles';

export default function VectorFieldMode() {
  const showDivergence = useStore((s) => s.showDivergence);
  const showCurl = useStore((s) => s.showCurl);

  return (
    <>
      {showDivergence && <DivergenceHeatmap />}
      {showCurl && <CurlField />}
      <VectorFieldArrows />
      <Streamlines />
      <EquipotentialSurfaces />
      <FieldParticles />
    </>
  );
}
