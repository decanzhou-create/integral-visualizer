'use client';

import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { getSphericalThetaRange, getSphericalPhiRange, sphericalToCartesian } from '@/lib/spherical-utils';
import { evaluateBound } from '@/lib/bound-eval';

export default function SphericalGrid() {
  const sphericalBounds = useStore((s) => s.sphericalBounds);
  const coordinateSystem = useStore((s) => s.coordinateSystem);

  const { spheres, meridians, parallels } = useMemo(() => {
    if (coordinateSystem !== 'spherical') return { spheres: [], meridians: [], parallels: [] };

    const rhoMin = evaluateBound(sphericalBounds.rhoMin);
    const rhoMax = evaluateBound(sphericalBounds.rhoMax);
    const [tMin, tMax] = getSphericalThetaRange(sphericalBounds);
    const [pMin, pMax] = getSphericalPhiRange(sphericalBounds);
    const segs = 80;

    // Concentric spheres at different rho
    const numSph = 5;
    const stepRho = (rhoMax - rhoMin) / numSph;
    const spheres: { verts: Float32Array }[] = [];

    for (let k = 1; k <= numSph; k++) {
      const rho = rhoMin + k * stepRho;
      // Draw sphere as phi-circles (parallels) at different phi
      const numPhi = 8;
      for (let pi = 1; pi <= numPhi; pi++) {
        const phi = pMin + (pi / numPhi) * (pMax - pMin);
        const pts: number[] = [];
        for (let i = 0; i <= segs; i++) {
          const t = tMin + (i / segs) * (tMax - tMin);
          // spherical→cartesian→Three.js(X, z_cart, Y_cart)
          const [x, y, z] = sphericalToCartesian(rho, t, phi);
          pts.push(x, z, y);
        }
        spheres.push({ verts: new Float32Array(pts) });
      }
    }

    // Meridian lines (constant theta, varying rho and phi)
    const numMer = 12;
    const numRho = 6;
    const meridians: { verts: Float32Array }[] = [];
    for (let j = 0; j <= numMer; j++) {
      const t = tMin + (j / numMer) * (tMax - tMin);
      // Lines from rhoMin to rhoMax at different phi
      for (let pi = 0; pi <= 10; pi++) {
        const phi = pMin + (pi / 10) * (pMax - pMin);
        const pts: number[] = [];
        for (let ri = 0; ri <= numRho; ri++) {
          const rho = rhoMin + (ri / numRho) * (rhoMax - rhoMin);
          const [x, y, z] = sphericalToCartesian(rho, t, phi);
          pts.push(x, z, y);
        }
        meridians.push({ verts: new Float32Array(pts) });
      }
    }

    // Parallels - actually included in spheres now
    // Additional rho-varying lines at constant phi
    const parallels: { verts: Float32Array }[] = [];

    return { spheres, meridians, parallels };
  }, [sphericalBounds, coordinateSystem]);

  if (coordinateSystem !== 'spherical') return null;

  return (
    <group>
      {spheres.map((s, idx) => (
        <line key={`sph-${idx}`}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[s.verts, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#4a5568" transparent opacity={0.3} />
        </line>
      ))}
      {meridians.map((m, idx) => (
        <line key={`mer-${idx}`}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[m.verts, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#3d5068" transparent opacity={0.25} />
        </line>
      ))}
      {parallels.map((p, idx) => (
        <line key={`par-${idx}`}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[p.verts, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#5a6578" transparent opacity={0.35} />
        </line>
      ))}
    </group>
  );
}
