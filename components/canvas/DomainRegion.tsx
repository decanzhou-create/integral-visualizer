'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { evaluateDomainConstraint, marchingSquaresBoundary } from '@/lib/domain-utils';

export default function DomainRegion() {
  const domainConstraint = useStore((s) => s.domainConstraint);
  const bounds = useStore((s) => s.bounds);
  const integralType = useStore((s) => s.integralType);

  // For polar coordinates, get bounding box from polarBounds via the store
  // We rely on the existing bounds (which get updated by preset buttons) for the grid
  const show = domainConstraint && integralType === 'double';

  const data = useMemo(() => {
    if (!domainConstraint) return null;

    const res = 80;
    const grid = evaluateDomainConstraint(
      domainConstraint,
      bounds.xMin, bounds.xMax,
      bounds.yMin, bounds.yMax,
      res
    );
    return marchingSquaresBoundary(grid.values, grid.xs, grid.ys);
  }, [domainConstraint, bounds.xMin, bounds.xMax, bounds.yMin, bounds.yMax]);

  if (!show || !data) return null;

  const hasBoundary = data.boundaryLines.length > 0;
  const hasFill = data.interiorFill.length > 0;

  return (
    <group>
      {/* Semi-transparent interior fill */}
      {hasFill && (
        <mesh>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[data.interiorFill, 3]}
              itemSize={3}
              count={data.interiorFill.length / 3}
            />
          </bufferGeometry>
          <meshBasicMaterial
            color="#8b5cf6"
            transparent
            opacity={0.15}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Domain boundary line */}
      {hasBoundary && (
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[data.boundaryLines, 3]}
              itemSize={3}
              count={data.boundaryLines.length / 3}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#a78bfa" transparent opacity={0.8} linewidth={1} />
        </lineSegments>
      )}
    </group>
  );
}
