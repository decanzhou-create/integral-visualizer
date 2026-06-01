'use client';

import { useMemo, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { useStore } from '@/lib/store';
import {
  sampleSphericalVolume, getSphericalRange,
  getSphericalThetaRange, getSphericalPhiRange, sphericalToCartesian,
} from '@/lib/spherical-utils';
import { evaluateBound } from '@/lib/bound-eval';
import { colorForScheme } from '@/lib/colors';

function createSphericalSegment(
  rho1: number, rho2: number,
  t1: number, t2: number,
  p1: number, p2: number,
  segs: number = 4
): THREE.BufferGeometry {
  const verts: number[] = [];
  const indices: number[] = [];
  const n = segs;

  // We build a curved hexahedron by sampling at grid points
  // rho dimension: 2 layers (inner/outer)
  // theta dimension: n+1 steps
  // phi dimension: n+1 steps

  for (let ri = 0; ri <= 1; ri++) {
    const rho = ri === 0 ? rho1 : rho2;
    for (let ti = 0; ti <= n; ti++) {
      const t = t1 + (ti / n) * (t2 - t1);
      for (let pi = 0; pi <= n; pi++) {
        const p = p1 + (pi / n) * (p2 - p1);
        const [x, y, z] = sphericalToCartesian(rho, t, p);
        // Three.js: math(x,y,z) → (X, z_value, Y_domain)
        verts.push(x, z, y);
      }
    }
  }

  const stride = (n + 1) * (n + 1);
  const i0 = 0;
  const i1 = stride;

  for (let ti = 0; ti < n; ti++) {
    for (let pi = 0; pi < n; pi++) {
      const a00 = i0 + ti * (n + 1) + pi;
      const a01 = a00 + 1;
      const a10 = a00 + (n + 1);
      const a11 = a10 + 1;

      const b00 = i1 + ti * (n + 1) + pi;
      const b01 = b00 + 1;
      const b10 = b00 + (n + 1);
      const b11 = b10 + 1;

      // Inner face (rho1)
      indices.push(a00, a01, a10, a01, a11, a10);
      // Outer face (rho2)
      indices.push(b00, b10, b01, b01, b10, b11);
      // Side faces
      if (ti === 0) { indices.push(a00, b00, a01, a01, b00, b01); }
      if (ti === n - 1) { indices.push(a10, a11, b10, a11, b11, b10); }
      if (pi === 0) { indices.push(a00, a10, b00, a10, b10, b00); }
      if (pi === n - 1) { indices.push(a01, b01, a11, a11, b01, b11); }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export default function SphericalRiemannPrisms() {
  const {
    funcExpr, sphericalBounds, animPlaying, animStep, animSubdivisions, animSpeed,
    selectedPrism, colorScheme, colorVersion,
    setAnimStep, setAnimPlaying, setSelectedPrism,
  } = useStore();

  const phaseRef = useRef(0);
  const renderN = Math.min(animSubdivisions, 8);

  const { segments } = useMemo(() => {
    const rhoMin = evaluateBound(sphericalBounds.rhoMin);
    const rhoMax = evaluateBound(sphericalBounds.rhoMax);
    const [tMin, tMax] = getSphericalThetaRange(sphericalBounds);
    const [pMin, pMax] = getSphericalPhiRange(sphericalBounds);
    const nR = renderN;
    const nT = renderN;
    const nP = renderN;

    const { values: vals } = sampleSphericalVolume(funcExpr, sphericalBounds, renderN);
    const zRange = getSphericalRange(funcExpr, sphericalBounds);
    const zRng = zRange.zMax - zRange.zMin || 1;

    const stepR = (rhoMax - rhoMin) / nR;
    const stepT = (tMax - tMin) / nT;
    const stepP = (pMax - pMin) / nP;

    const allSegs: {
      i: number; j: number; k: number;
      cx: number; cz: number; cy: number;
      fVal: number;
      geo: THREE.BufferGeometry;
      color: THREE.Color;
    }[] = [];

    for (let i = 0; i < nR; i++) {
      for (let j = 0; j < nT; j++) {
        for (let kk = 0; kk < nP; kk++) {
          const rho1 = rhoMin + i * stepR;
          const rho2 = rhoMin + (i + 1) * stepR;
          const t1 = tMin + j * stepT;
          const t2 = tMin + (j + 1) * stepT;
          const p1 = pMin + kk * stepP;
          const p2 = pMin + (kk + 1) * stepP;
          const rhoc = (rho1 + rho2) / 2;
          const tc = (t1 + t2) / 2;
          const pc = (p1 + p2) / 2;

          const fVal = vals[i]?.[j]?.[kk] ?? 0;
          if (!isFinite(fVal)) continue;

          const t = (fVal - zRange.zMin) / zRng;
          const [mx, my, mz] = sphericalToCartesian(rhoc, tc, pc);
          const geo = createSphericalSegment(rho1, rho2, t1, t2, p1, p2, 3);
          allSegs.push({
            i, j, k: kk,
            cx: mx, cz: my, cy: mz,
            fVal, geo, color: colorForScheme(colorScheme, t),
          });
        }
      }
    }

    return { segments: allSegs };
  }, [funcExpr, sphericalBounds, renderN, colorScheme, colorVersion]);

  useFrame((_, delta) => {
    if (!animPlaying) return;
    phaseRef.current += delta * animSpeed * 3;
    const total = segments.length;
    const vis = Math.min(Math.floor(phaseRef.current), total);
    if (vis >= total && total > 0) {
      setAnimPlaying(false);
      phaseRef.current = 0;
      setAnimStep(renderN);
    } else {
      setAnimStep(vis);
    }
  });

  const visibleCount = animPlaying ? Math.min(Math.floor(phaseRef.current), segments.length) : (animStep > 0 ? segments.length : 0);
  const visibleSegs = segments.slice(0, visibleCount);

  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    if (animPlaying) return;
    e.stopPropagation();
    const point = e.point;
    let bestDist = Infinity;
    let bestIdx = -1;
    for (let idx = 0; idx < visibleSegs.length; idx++) {
      const s = visibleSegs[idx];
      const dx = point.x - s.cx;
      const dy = point.y - s.cy;
      const dz = point.z - s.cz;
      const dist = dx * dx + dy * dy + dz * dz;
      if (dist < bestDist) { bestDist = dist; bestIdx = idx; }
    }
    if (bestIdx >= 0 && bestDist < 0.8) {
      const s = visibleSegs[bestIdx];
      const key = { i: s.i, j: s.j };
      if (selectedPrism && selectedPrism.i === s.i && selectedPrism.j === s.j) {
        setSelectedPrism(null);
      } else {
        setSelectedPrism(key);
      }
    } else {
      setSelectedPrism(null);
    }
  }, [animPlaying, visibleSegs, selectedPrism, setSelectedPrism]);

  if (segments.length === 0) return null;

  return (
    <group onClick={handleClick}>
      {visibleSegs.map((s) => {
        const isSel = selectedPrism && selectedPrism.i === s.i && selectedPrism.j === s.j;
        return (
          <mesh key={`${s.i}-${s.j}-${s.k}`} geometry={s.geo}>
            <meshPhongMaterial
              color={isSel ? '#ffd700' : s.color}
              emissive={isSel ? '#ffd700' : '#000'}
              emissiveIntensity={isSel ? 0.6 : 0}
              transparent opacity={isSel ? 0.85 : 0.4}
              depthWrite={true}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}
