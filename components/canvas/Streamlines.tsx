'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { colorForScheme } from '@/lib/colors';
import { computeStreamline } from '@/lib/vector-eval';

export default function Streamlines() {
  const vectorField = useStore((s) => s.vectorField);
  const bounds = useStore((s) => s.bounds);
  const zBounds = useStore((s) => s.zBounds);
  const show = useStore((s) => s.showStreamlines);
  const density = useStore((s) => s.streamlineDensity);
  const colorScheme = useStore((s) => s.colorScheme);
  const colorVersion = useStore((s) => s.colorVersion);

  const lines = useMemo(() => {
    if (!show) return [];
    const is2D = vectorField.domain === '2d';
    const stepSize = 0.15;
    const maxSteps = 80;
    const n = Math.max(5, Math.min(density, 20));
    const result: { points: [number, number, number][]; color: THREE.Color }[] = [];

    // Generate seed points in a grid
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const mx = bounds.xMin + (i + 0.5) * (bounds.xMax - bounds.xMin) / n;
        const my = bounds.yMin + (j + 0.5) * (bounds.yMax - bounds.yMin) / n;
        const seed: [number, number, number] = is2D
          ? [mx, my, 0]
          : [mx, my, (zBounds.zMin + zBounds.zMax) / 2];

        const pts = computeStreamline(vectorField.components, seed, stepSize, maxSteps);
        if (pts.length < 2) continue;

        // Also trace backwards
        const ptsBack = computeStreamline(
          vectorField.components,
          seed,
          -stepSize,
          maxSteps
        );
        ptsBack.reverse();
        const allPts = [...ptsBack, ...pts.slice(1)];

        if (allPts.length < 4) continue;

        // Map to Three.js space
        const threePts: [number, number, number][] = allPts.map(([px, py, pz]) => {
          // math(x,y,z) → Three.js(X, z_value, Y_domain)
          return is2D ? [px, 0.02, py] : [px, pz, py];
        });

        const t = j / (n - 1);
        result.push({ points: threePts, color: colorForScheme(colorScheme, t) });
      }
    }

    return result;
  }, [show, vectorField, bounds, zBounds, density, colorScheme, colorVersion]);

  if (!show || lines.length === 0) return null;

  return (
    <group>
      {lines.map((line, idx) => {
        const verts = new Float32Array(line.points.flat());
        return (
          <line key={idx}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[verts, 3]}
              />
            </bufferGeometry>
            <lineBasicMaterial
              color={line.color}
              transparent
              opacity={0.6}
              linewidth={1}
            />
          </line>
        );
      })}
    </group>
  );
}
