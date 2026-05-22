'use client';

import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { getThetaRange } from '@/lib/polar-utils';

export default function PolarGrid() {
  const polarBounds = useStore((s) => s.polarBounds);
  const coordinateSystem = useStore((s) => s.coordinateSystem);

  const { circles, radials } = useMemo(() => {
    if (coordinateSystem !== 'polar') return { circles: [], radials: [] };

    const { rMin, rMax, thetaUnit } = polarBounds;
    const [tMin, tMax] = getThetaRange(polarBounds);

    // Concentric circles
    const numCircles = 8;
    const stepR = (rMax - rMin) / numCircles;
    const circles: { r: number; verts: Float32Array }[] = [];

    for (let k = 1; k <= numCircles; k++) {
      const r = rMin + k * stepR;
      const pts: number[] = [];
      const segments = 120;
      for (let i = 0; i <= segments; i++) {
        const theta = tMin + (i / segments) * (tMax - tMin);
        // math(x,y) → Three.js(X, 0.01, Y)
        pts.push(r * Math.cos(theta), 0.01, r * Math.sin(theta));
      }
      circles.push({ r, verts: new Float32Array(pts) });
    }

    // Radial lines
    const numRadials = 16;
    const stepT = (tMax - tMin) / numRadials;
    const radials: { theta: number; verts: Float32Array }[] = [];

    // Label theta in requested unit
    const toDisplay = (rad: number) =>
      thetaUnit === 'deg' ? (rad * 180) / Math.PI : rad;

    for (let k = 0; k <= numRadials; k++) {
      const theta = tMin + k * stepT;
      const pts = [
        rMin * Math.cos(theta), 0.01, rMin * Math.sin(theta),
        rMax * Math.cos(theta), 0.01, rMax * Math.sin(theta),
      ];
      radials.push({ theta: toDisplay(theta), verts: new Float32Array(pts) });
    }

    return { circles, radials };
  }, [polarBounds, coordinateSystem]);

  if (coordinateSystem !== 'polar') return null;

  return (
    <group>
      {circles.map((c, idx) => (
        <line key={`circle-${idx}`}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[c.verts, 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial
            color="#4a5568"
            transparent
            opacity={0.4}
          />
        </line>
      ))}
      {radials.map((r, idx) => (
        <line key={`radial-${idx}`}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[r.verts, 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial
            color="#4a5568"
            transparent
            opacity={0.3}
          />
        </line>
      ))}
    </group>
  );
}
