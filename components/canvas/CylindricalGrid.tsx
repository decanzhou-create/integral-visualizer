'use client';

import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { getCylindricalThetaRange } from '@/lib/cylindrical-utils';
import { evaluateBound } from '@/lib/bound-eval';

export default function CylindricalGrid() {
  const cylindricalBounds = useStore((s) => s.cylindricalBounds);
  const coordinateSystem = useStore((s) => s.coordinateSystem);

  const { cylinders, radials, levels } = useMemo(() => {
    if (coordinateSystem !== 'cylindrical') return { cylinders: [], radials: [], levels: [] };

    const rMin = evaluateBound(cylindricalBounds.rMin);
    const rMax = evaluateBound(cylindricalBounds.rMax);
    const zMin = evaluateBound(cylindricalBounds.zMin);
    const zMax = evaluateBound(cylindricalBounds.zMax);
    const [tMin, tMax] = getCylindricalThetaRange(cylindricalBounds);
    const circleSegs = 120;

    // Concentric cylinders (lines at different r, drawn at z-levels)
    const numCyl = 6;
    const stepR = (rMax - rMin) / numCyl;
    const cylinders: { verts: Float32Array }[] = [];

    for (let k = 1; k <= numCyl; k++) {
      const r = rMin + k * stepR;
      for (const z of [zMin, (zMin + zMax) / 2, zMax]) {
        const pts: number[] = [];
        for (let i = 0; i <= circleSegs; i++) {
          const t = tMin + (i / circleSegs) * (tMax - tMin);
          // math(x,y,z) → Three.js(X, z, Y)
          pts.push(r * Math.cos(t), z, r * Math.sin(t));
        }
        cylinders.push({ verts: new Float32Array(pts) });
      }
    }

    // Vertical edges of cylinders
    const numVerts = 16;
    const stepT = (tMax - tMin) / numVerts;
    for (let k = 1; k <= numCyl; k++) {
      const r = rMin + k * stepR;
      for (let j = 0; j <= numVerts; j++) {
        const t = tMin + j * stepT;
        const pts = [
          r * Math.cos(t), zMin, r * Math.sin(t),
          r * Math.cos(t), zMax, r * Math.sin(t),
        ];
        cylinders.push({ verts: new Float32Array(pts) });
      }
    }

    // Radial planes (lines at different theta, from rMin to rMax, at z-levels)
    const numRad = 12;
    const radials: { verts: Float32Array }[] = [];
    for (let j = 0; j <= numRad; j++) {
      const t = tMin + (j / numRad) * (tMax - tMin);
      for (const z of [zMin, (zMin + zMax) / 2, zMax]) {
        const pts = [
          rMin * Math.cos(t), z, rMin * Math.sin(t),
          rMax * Math.cos(t), z, rMax * Math.sin(t),
        ];
        radials.push({ verts: new Float32Array(pts) });
      }
    }

    // Horizontal levels
    const numZ = 4;
    const levels: { verts: Float32Array }[] = [];
    for (let k = 1; k <= numZ; k++) {
      const z = zMin + (k / numZ) * (zMax - zMin);
      const pts: number[] = [];
      for (let i = 0; i <= circleSegs; i++) {
        const t = tMin + (i / circleSegs) * (tMax - tMin);
        pts.push(rMax * Math.cos(t), z, rMax * Math.sin(t));
      }
      levels.push({ verts: new Float32Array(pts) });
    }

    return { cylinders, radials, levels };
  }, [cylindricalBounds, coordinateSystem]);

  if (coordinateSystem !== 'cylindrical') return null;

  return (
    <group>
      {cylinders.map((c, idx) => (
        <line key={`cyl-${idx}`}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[c.verts, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#4a5568" transparent opacity={0.3} />
        </line>
      ))}
      {radials.map((r, idx) => (
        <line key={`rad-${idx}`}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[r.verts, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#4a5568" transparent opacity={0.25} />
        </line>
      ))}
      {levels.map((l, idx) => (
        <line key={`lev-${idx}`}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[l.verts, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#5a6578" transparent opacity={0.35} />
        </line>
      ))}
    </group>
  );
}
