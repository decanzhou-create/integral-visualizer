'use client';

import { useStore } from '@/lib/store';
import IntegralSurface from '../IntegralSurface';
import TripleVolume from '../TripleVolume';
import RiemannPrisms from '../RiemannPrisms';
import PolarRiemannPrisms from '../PolarRiemannPrisms';
import SweepPlane from '../SweepPlane';
import SpecialPoints from '../SpecialPoints';
import PolarGrid from '../PolarGrid';
import CylindricalGrid from '../CylindricalGrid';
import SphericalGrid from '../SphericalGrid';
import CylindricalRiemannPrisms from '../CylindricalRiemannPrisms';
import SphericalRiemannPrisms from '../SphericalRiemannPrisms';
import CurveBall from '../CurveBall';
import TangentPlane from '../TangentPlane';
import IntegrationRegion from '../IntegrationRegion';
import CompareSurface from '../CompareSurface';
import DomainRegion from '../DomainRegion';

export default function IntegralMode() {
  const integralType = useStore((s) => s.integralType);
  const coordinateSystem = useStore((s) => s.coordinateSystem);
  const showSpecialPoints = useStore((s) => s.showSpecialPoints);
  const showCompare = useStore((s) => s.showCompare);
  const compareFuncExpr = useStore((s) => s.compareFuncExpr);

  if (integralType === 'triple') {
    if (coordinateSystem === 'cylindrical') {
      return (
        <>
          <IntegrationRegion />
          <TripleVolume />
          <CylindricalGrid />
          <CylindricalRiemannPrisms />
        </>
      );
    }
    if (coordinateSystem === 'spherical') {
      return (
        <>
          <IntegrationRegion />
          <TripleVolume />
          <SphericalGrid />
          <SphericalRiemannPrisms />
        </>
      );
    }
    return (
      <>
        <IntegrationRegion />
        <DomainRegion />
        <TripleVolume />
      </>
    );
  }

  if (coordinateSystem === 'polar') {
    return (
      <>
        <IntegralSurface />
        <DomainRegion />
        <PolarGrid />
        <PolarRiemannPrisms />
        <SweepPlane />
        {showSpecialPoints && <SpecialPoints />}
      </>
    );
  }

  return (
    <>
      <IntegralSurface />
      <DomainRegion />
      {showCompare && compareFuncExpr && <CompareSurface />}
      <RiemannPrisms />
      <SweepPlane />
      <CurveBall />
      <TangentPlane />
      {showSpecialPoints && <SpecialPoints />}
    </>
  );
}
