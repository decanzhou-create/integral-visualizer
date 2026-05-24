'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { divergenceAt } from '@/lib/vector-eval';

export default function DivergenceHeatmap() {
  const vectorField = useStore((s) => s.vectorField);
  const bounds = useStore((s) => s.bounds);
  const show = useStore((s) => s.showDivergence);

  const geo = useMemo(() => {
    if (!show) return null;

    const res = 50;
    const xMin = bounds.xMin, xMax = bounds.xMax;
    const yMin = bounds.yMin, yMax = bounds.yMax;

    const planeGeo = new THREE.PlaneGeometry(xMax - xMin, yMax - yMin, res, res);
    planeGeo.rotateX(-Math.PI / 2); // Place on XZ plane (Three.js horizontal)

    const pos = planeGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    // Sample divergence at each vertex
    let divMin = Infinity, divMax = -Infinity;
    const divs: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      // PlaneGeometry vertices go across rows: (0,0) at top-left in UV
      const mx = pos.getX(i);
      const mz = pos.getZ(i);
      const d = divergenceAt(vectorField.components, mx, mz, 0);
      if (isFinite(d)) {
        divMin = Math.min(divMin, d);
        divMax = Math.max(divMax, d);
      }
      divs.push(d);
    }

    // Clamp range
    const absMax = Math.max(Math.abs(divMin), Math.abs(divMax), 0.001);
    const scale = 1.0 / absMax;

    for (let i = 0; i < pos.count; i++) {
      const d = divs[i];
      const t = Math.max(-1, Math.min(1, d * scale));
      if (!isFinite(d)) {
        colors[i * 3] = 0.1;
        colors[i * 3 + 1] = 0.1;
        colors[i * 3 + 2] = 0.1;
      } else if (t >= 0) {
        // Red (positive divergence = source)
        colors[i * 3] = 0.2 + t * 0.8;
        colors[i * 3 + 1] = 0.05;
        colors[i * 3 + 2] = 0.2 - t * 0.15;
      } else {
        // Blue (negative divergence = sink)
        const s = -t;
        colors[i * 3] = 0.1;
        colors[i * 3 + 1] = 0.05 + s * 0.15;
        colors[i * 3 + 2] = 0.2 + s * 0.8;
      }
    }

    planeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return planeGeo;
  }, [show, vectorField.components.join(','), bounds.xMin, bounds.xMax, bounds.yMin, bounds.yMax]);

  if (!show || !geo) return null;

  return (
    <mesh geometry={geo} position={[0, 0.02, 0]} renderOrder={1}>
      <meshBasicMaterial vertexColors side={THREE.DoubleSide} transparent opacity={0.55} depthWrite={false} />
    </mesh>
  );
}
