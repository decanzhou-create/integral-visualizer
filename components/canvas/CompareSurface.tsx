'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { sampleSurface } from '@/lib/evaluate';

export default function CompareSurface() {
  const compareFuncExpr = useStore((s) => s.compareFuncExpr);
  const bounds = useStore((s) => s.bounds);
  const resolution = useStore((s) => s.resolution);

  const surfaceGeo = useMemo(() => {
    if (!compareFuncExpr) return null;

    const { xMin, xMax, yMin, yMax } = bounds;
    const { xs, ys, zs } = sampleSurface(compareFuncExpr, xMin, xMax, yMin, yMax, resolution);

    // shift up slightly to avoid z-fighting
    const offset = 0.03;
    const verts: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        verts.push(xs[i], zs[i][j] + offset, ys[j]);
      }
    }

    for (let i = 0; i < resolution - 1; i++) {
      for (let j = 0; j < resolution - 1; j++) {
        const a = i * resolution + j;
        const b = a + 1;
        const c = a + resolution;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, [compareFuncExpr, bounds, resolution]);

  if (!surfaceGeo) return null;

  return (
    <mesh geometry={surfaceGeo}>
      <meshPhongMaterial
        color="#f59e0b"
        side={THREE.DoubleSide}
        transparent
        opacity={0.45}
        emissive="#f59e0b"
        emissiveIntensity={0.3}
        depthWrite={false}
      />
    </mesh>
  );
}
