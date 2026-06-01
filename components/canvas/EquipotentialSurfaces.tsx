'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { computePotentialGrid } from '@/lib/vector-eval';
import { colorForScheme } from '@/lib/colors';

// Marching squares: find contour lines at a given threshold
function marchingSquares(
  xs: number[], ys: number[], values: number[][],
  threshold: number
): [number, number][][] {
  const contours: [number, number][][] = [];
  const rows = values.length;
  const cols = values[0].length;

  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const v00 = values[i][j] - threshold;
      const v10 = values[i + 1][j] - threshold;
      const v11 = values[i + 1][j + 1] - threshold;
      const v01 = values[i][j + 1] - threshold;

      const caseIdx =
        (v00 >= 0 ? 1 : 0) |
        (v10 >= 0 ? 2 : 0) |
        (v11 >= 0 ? 4 : 0) |
        (v01 >= 0 ? 8 : 0);

      if (caseIdx === 0 || caseIdx === 15) continue; // all below or all above

      const x0 = xs[i];
      const x1 = xs[i + 1];
      const y0 = ys[j];
      const y1 = ys[j + 1];

      // Interpolate crossing points along edges
      const lerpX = (a: number, b: number, va: number, vb: number) =>
        a + (b - a) * Math.abs(va) / (Math.abs(va) + Math.abs(vb));

      const bottom = [lerpX(x0, x1, v00, v10), y0] as [number, number];
      const right = [x1, lerpX(y0, y1, v10, v11)] as [number, number];
      const top = [lerpX(x0, x1, v01, v11), y1] as [number, number];
      const left = [x0, lerpX(y0, y1, v00, v01)] as [number, number];

      // Cases based on which corners are inside
      switch (caseIdx) {
        case 1: case 14: contours.push([bottom, left]); break;
        case 2: case 13: contours.push([right, bottom]); break;
        case 3: case 12: contours.push([right, left]); break;
        case 4: case 11: contours.push([top, right]); break;
        case 5:
          contours.push([bottom, left]);
          contours.push([top, right]);
          break;
        case 6: case 9: contours.push([top, bottom]); break;
        case 7: case 8: contours.push([top, left]); break;
        case 10: contours.push([right, bottom]); contours.push([top, left]); break;
      }
    }
  }

  return contours;
}

export default function EquipotentialSurfaces() {
  const vectorField = useStore((s) => s.vectorField);
  const bounds = useStore((s) => s.bounds);
  const show = useStore((s) => s.showEquipotential);
  const colorScheme = useStore((s) => s.colorScheme);
  const colorVersion = useStore((s) => s.colorVersion);

  const levelLines = useMemo(() => {
    if (!show) return [];

    const res = 60;
    const { xs, ys, values } = computePotentialGrid(
      vectorField.components,
      bounds.xMin, bounds.xMax, bounds.yMin, bounds.yMax,
      res
    );

    // Find potential range
    let vMin = Infinity, vMax = -Infinity;
    for (const row of values) {
      for (const v of row) {
        if (isFinite(v)) {
          vMin = Math.min(vMin, v);
          vMax = Math.max(vMax, v);
        }
      }
    }
    if (!isFinite(vMin)) return [];

    // Generate contour lines at 8 levels
    const numLevels = 8;
    const levels: { threshold: number; color: THREE.Color; segments: [number, number][][] }[] = [];

    for (let k = 1; k <= numLevels; k++) {
      const t = k / (numLevels + 1);
      const threshold = vMin + t * (vMax - vMin);
      const contours = marchingSquares(xs, ys, values, threshold);

      if (contours.length > 0) {
        levels.push({
          threshold,
          color: colorForScheme(colorScheme, t),
          segments: contours,
        });
      }
    }

    return levels;
  }, [show, vectorField, bounds, colorScheme, colorVersion]);

  if (!show || levelLines.length === 0) return null;

  return (
    <group>
      {levelLines.map((level, li) =>
        level.segments.map((seg, si) => {
          // math(x,y) → Three.js(X, 0.03, Y_domain), lifted slightly above ground
          const verts = new Float32Array([
            seg[0][0], 0.03, seg[0][1],
            seg[1][0], 0.03, seg[1][1],
          ]);
          return (
            <line key={`${li}-${si}`}>
              <bufferGeometry>
                <bufferAttribute
                  attach="attributes-position"
                  args={[verts, 3]}
                />
              </bufferGeometry>
              <lineBasicMaterial
                color={level.color}
                transparent
                opacity={0.55}
              />
            </line>
          );
        })
      )}
    </group>
  );
}
