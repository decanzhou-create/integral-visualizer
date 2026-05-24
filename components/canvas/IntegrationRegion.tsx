'use client';

import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { evaluateBound, isExpression } from '@/lib/bound-eval';
import { sphericalToCartesian } from '@/lib/spherical-utils';

function buildGridIndices(rows: number, cols: number): Uint16Array {
  const indices: number[] = [];
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = i * cols + j + 1;
      const d = (i + 1) * cols + j + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  return new Uint16Array(indices);
}

function generateCartesianRegionPoints(
  bounds: { xMin: string; xMax: string; yMin: string; yMax: string; zMin: string; zMax: string },
  res: number
): { volume: Float32Array; topSurface: Float32Array; bottomSurface: Float32Array; gridRows: number; gridCols: number } {
  const xMin = evaluateBound(bounds.xMin);
  const xMax = evaluateBound(bounds.xMax);
  const volRes = Math.min(res, 25);

  const volumePts: number[] = [];
  const topPts: number[] = [];
  const bottomPts: number[] = [];

  // Sample surface at a higher resolution for smooth mesh
  const surfRes = Math.min(res, 40);
  const xStep = (xMax - xMin) / surfRes;

  for (let i = 0; i <= surfRes; i++) {
    const x = xMin + i * xStep;
    const yMin = evaluateBound(bounds.yMin, { x });
    const yMax = evaluateBound(bounds.yMax, { x });
    const yStep = (yMax - yMin) / surfRes;

    for (let j = 0; j <= surfRes; j++) {
      const y = yMin + j * yStep;
      const zMin = evaluateBound(bounds.zMin, { x, y });
      const zMax = evaluateBound(bounds.zMax, { x, y });

      if (!isFinite(zMin) || !isFinite(zMax) || zMax < zMin) {
        topPts.push(x, 0, y);
        bottomPts.push(x, 0, y);
        continue;
      }

      topPts.push(x, zMax, y);
      bottomPts.push(x, zMin, y);
    }
  }

  // Volume samples (sparser)
  const step = (xMax - xMin) / volRes;
  for (let i = 0; i <= volRes; i++) {
    const x = xMin + i * step;
    const yMin = evaluateBound(bounds.yMin, { x });
    const yMax = evaluateBound(bounds.yMax, { x });
    const yStep = (yMax - yMin) / volRes;

    for (let j = 0; j <= volRes; j++) {
      const y = yMin + j * yStep;
      const zMin = evaluateBound(bounds.zMin, { x, y });
      const zMax = evaluateBound(bounds.zMax, { x, y });

      if (!isFinite(zMin) || !isFinite(zMax) || zMax < zMin) continue;

      const zStep = (zMax - zMin) / volRes;
      for (let k = 0; k <= volRes; k++) {
        const z = zMin + k * zStep;
        volumePts.push(x, z, y);
      }
    }
  }

  const gridSize = surfRes + 1;
  return {
    volume: new Float32Array(volumePts),
    topSurface: new Float32Array(topPts),
    bottomSurface: new Float32Array(bottomPts),
    gridRows: gridSize,
    gridCols: gridSize,
  };
}

function generateSphericalRegionPoints(
  bounds: {
    rhoMin: string; rhoMax: string;
    thetaMin: string; thetaMax: string;
    phiMin: string; phiMax: string;
    thetaUnit: 'rad' | 'deg'; phiUnit: 'rad' | 'deg';
  },
  res: number
): { outerSurface: Float32Array; innerSurface: Float32Array; volume: Float32Array; gridRows: number; gridCols: number } {
  const pMin = bounds.phiUnit === 'deg'
    ? (evaluateBound(bounds.phiMin) * Math.PI) / 180
    : evaluateBound(bounds.phiMin);
  const pMax = bounds.phiUnit === 'deg'
    ? (evaluateBound(bounds.phiMax) * Math.PI) / 180
    : evaluateBound(bounds.phiMax);
  const tMin = bounds.thetaUnit === 'deg'
    ? (evaluateBound(bounds.thetaMin) * Math.PI) / 180
    : evaluateBound(bounds.thetaMin);
  const tMax = bounds.thetaUnit === 'deg'
    ? (evaluateBound(bounds.thetaMax) * Math.PI) / 180
    : evaluateBound(bounds.thetaMax);

  const outerPts: number[] = [];
  const innerPts: number[] = [];
  const volumePts: number[] = [];

  const surfRes = res;

  for (let k = 0; k <= surfRes; k++) {
    const phi = pMin + (k / surfRes) * (pMax - pMin);
    for (let j = 0; j <= surfRes; j++) {
      const theta = tMin + (j / surfRes) * (tMax - tMin);

      const rhoOut = evaluateBound(bounds.rhoMax, { theta, phi });
      const rhoIn = evaluateBound(bounds.rhoMin, { theta, phi });

      if (isFinite(rhoOut) && rhoOut > 0) {
        const [x, y, z] = sphericalToCartesian(rhoOut, theta, phi);
        outerPts.push(x, z, y);
      } else {
        outerPts.push(0, 0, 0);
      }
      if (isFinite(rhoIn) && rhoIn > 0.001) {
        const [x, y, z] = sphericalToCartesian(rhoIn, theta, phi);
        innerPts.push(x, z, y);
      } else {
        innerPts.push(0, 0, 0);
      }
    }
  }

  // Volume samples
  const volRes = Math.min(res, 12);
  for (let k = 0; k <= volRes; k++) {
    const phi = pMin + (k / volRes) * (pMax - pMin);
    for (let j = 0; j <= volRes; j++) {
      const theta = tMin + (j / volRes) * (tMax - tMin);
      const rhoOut = evaluateBound(bounds.rhoMax, { theta, phi });
      const rhoIn = evaluateBound(bounds.rhoMin, { theta, phi });
      const rStep = (rhoOut - rhoIn) / volRes;
      for (let i = 0; i <= volRes; i++) {
        const rho = rhoIn + i * rStep;
        if (rho <= 0) continue;
        const [x, y, z] = sphericalToCartesian(rho, theta, phi);
        volumePts.push(x, z, y);
      }
    }
  }

  const gridSize = surfRes + 1;
  return {
    outerSurface: new Float32Array(outerPts),
    innerSurface: new Float32Array(innerPts),
    volume: new Float32Array(volumePts),
    gridRows: gridSize,
    gridCols: gridSize,
  };
}

interface SurfaceMeshProps {
  points: Float32Array;
  gridRows: number;
  gridCols: number;
  color: string;
  opacity: number;
  side: 'front' | 'back' | 'double';
}

function SurfaceMesh({ points, gridRows, gridCols, color, opacity, side }: SurfaceMeshProps) {
  const geoRef = useRef<THREE.BufferGeometry>(null);
  const indices = useMemo(() => buildGridIndices(gridRows, gridCols), [gridRows, gridCols]);

  useEffect(() => {
    if (geoRef.current) {
      geoRef.current.setIndex(new THREE.BufferAttribute(indices, 1));
      geoRef.current.computeVertexNormals();
    }
  }, [indices]);

  const threeSide = side === 'double' ? THREE.DoubleSide : side === 'back' ? THREE.BackSide : THREE.FrontSide;

  return (
    <mesh>
      <bufferGeometry ref={geoRef}>
        <bufferAttribute
          attach="attributes-position"
          args={[points, 3]}
          itemSize={3}
          count={points.length / 3}
        />
      </bufferGeometry>
      <meshPhysicalMaterial
        color={color}
        transparent
        opacity={opacity}
        side={threeSide}
        roughness={0.35}
        metalness={0.05}
        depthWrite={false}
        clearcoat={0.1}
      />
    </mesh>
  );
}

export default function IntegrationRegion() {
  const integralType = useStore((s) => s.integralType);
  const coordinateSystem = useStore((s) => s.coordinateSystem);
  const cartesianTripleBounds = useStore((s) => s.cartesianTripleBounds);
  const sphericalBounds = useStore((s) => s.sphericalBounds);

  const showRegion = integralType === 'triple';

  const data = useMemo(() => {
    if (!showRegion) return null;

    const res = 30;

    if (coordinateSystem === 'cartesian' && cartesianTripleBounds) {
      const hasVar = isExpression(cartesianTripleBounds.yMin)
        || isExpression(cartesianTripleBounds.yMax)
        || isExpression(cartesianTripleBounds.zMin)
        || isExpression(cartesianTripleBounds.zMax);
      if (!hasVar) return null;

      return {
        type: 'cartesian' as const,
        ...generateCartesianRegionPoints(cartesianTripleBounds, res),
      };
    }

    if (coordinateSystem === 'spherical') {
      const hasVar = isExpression(sphericalBounds.rhoMin)
        || isExpression(sphericalBounds.rhoMax)
        || isExpression(sphericalBounds.thetaMin)
        || isExpression(sphericalBounds.thetaMax)
        || isExpression(sphericalBounds.phiMin)
        || isExpression(sphericalBounds.phiMax);
      if (!hasVar) return null;

      return {
        type: 'spherical' as const,
        ...generateSphericalRegionPoints(sphericalBounds, res),
      };
    }

    return null;
  }, [showRegion, coordinateSystem, cartesianTripleBounds, sphericalBounds]);

  if (!data) return null;

  return (
    <group>
      {/* Outer / top surface */}
      {'outerSurface' in data && data.outerSurface.length > 0 && (
        <SurfaceMesh
          points={data.outerSurface}
          gridRows={data.gridRows}
          gridCols={data.gridCols}
          color="#60a5fa"
          opacity={0.35}
          side="double"
        />
      )}

      {'topSurface' in data && data.topSurface.length > 0 && (
        <SurfaceMesh
          points={data.topSurface}
          gridRows={data.gridRows}
          gridCols={data.gridCols}
          color="#60a5fa"
          opacity={0.4}
          side="double"
        />
      )}

      {/* Inner / bottom surface */}
      {'innerSurface' in data && data.innerSurface.length > 0 && (
        <SurfaceMesh
          points={data.innerSurface}
          gridRows={data.gridRows}
          gridCols={data.gridCols}
          color="#f59e0b"
          opacity={0.3}
          side="double"
        />
      )}

      {'bottomSurface' in data && data.bottomSurface.length > 0 && (
        <SurfaceMesh
          points={data.bottomSurface}
          gridRows={data.gridRows}
          gridCols={data.gridCols}
          color="#f59e0b"
          opacity={0.45}
          side="double"
        />
      )}

      {/* Volume point cloud for interior */}
      {data.volume.length > 0 && (
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[data.volume, 3]}
              itemSize={3}
              count={data.volume.length / 3}
            />
          </bufferGeometry>
          <pointsMaterial
            color="#7c3aed"
            size={0.1}
            transparent
            opacity={0.15}
            depthWrite={false}
            sizeAttenuation
          />
        </points>
      )}
    </group>
  );
}
