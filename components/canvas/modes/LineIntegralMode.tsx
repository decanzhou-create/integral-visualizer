'use client';

import VectorFieldArrows from '../VectorFieldArrows';
import PathCurve from '../PathCurve';
import FieldAlongPath from '../FieldAlongPath';
import PathParticle from '../PathParticle';

export default function LineIntegralMode() {
  return (
    <>
      <VectorFieldArrows />
      <PathCurve />
      <FieldAlongPath />
      <PathParticle />
    </>
  );
}
