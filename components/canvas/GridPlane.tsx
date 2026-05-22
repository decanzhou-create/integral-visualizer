'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';

interface Props {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  zOffset?: number;
}

export default function GridPlane({ xMin, xMax, yMin, yMax, zOffset = 0 }: Props) {
  const gridColor = useStore((s) => s.canvasColors.grid);

  const gridGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(xMin, yMin);
    shape.lineTo(xMax, yMin);
    shape.lineTo(xMax, yMax);
    shape.lineTo(xMin, yMax);
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape);
    geo.translate(0, 0, zOffset);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [xMin, xMax, yMin, yMax, zOffset]);

  return (
    <mesh geometry={gridGeo} position={[0, zOffset, 0]} receiveShadow>
      <meshBasicMaterial
        color={gridColor}
        side={THREE.DoubleSide}
        transparent
        opacity={0.12}
        depthWrite={false}
      />
    </mesh>
  );
}
