'use client';

import { useMemo, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { useStore } from '@/lib/store';
import { sampleCylindricalVolume, getCylindricalRange, getCylindricalThetaRange } from '@/lib/cylindrical-utils';
import { colorForScheme } from '@/lib/colors';
import { evaluateBound } from '@/lib/bound-eval';

function createCylindricalWedge(
  r1: number, r2: number,
  t1: number, t2: number,
  z1: number, z2: number,
  arcSegs: number = 4
): THREE.BufferGeometry {
  const verts: number[] = [];
  const indices: number[] = [];
  const n = arcSegs;

  // Bottom face (z1)
  for (let i = 0; i <= n; i++) {
    const t = t1 + (i / n) * (t2 - t1);
    verts.push(r1 * Math.cos(t), z1, r1 * Math.sin(t)); // inner
  }
  for (let i = 0; i <= n; i++) {
    const t = t1 + (i / n) * (t2 - t1);
    verts.push(r2 * Math.cos(t), z1, r2 * Math.sin(t)); // outer
  }

  // Top face (z2)
  for (let i = 0; i <= n; i++) {
    const t = t1 + (i / n) * (t2 - t1);
    verts.push(r1 * Math.cos(t), z2, r1 * Math.sin(t)); // inner
  }
  for (let i = 0; i <= n; i++) {
    const t = t1 + (i / n) * (t2 - t1);
    verts.push(r2 * Math.cos(t), z2, r2 * Math.sin(t)); // outer
  }

  const IB = 0;
  const OB = n + 1;
  const IT = 2 * (n + 1);
  const OT = 3 * (n + 1);

  for (let i = 0; i < n; i++) {
    const ib0 = IB + i, ib1 = IB + i + 1;
    const ob0 = OB + i, ob1 = OB + i + 1;
    const it0 = IT + i, it1 = IT + i + 1;
    const ot0 = OT + i, ot1 = OT + i + 1;

    // Bottom
    indices.push(ib0, ob0, ib1, ob0, ob1, ib1);
    // Top
    indices.push(it0, it1, ot0, ot0, it1, ot1);
    // Outer wall
    indices.push(ob0, ot0, ob1, ot0, ot1, ob1);
    // Inner wall
    indices.push(ib0, ib1, it0, it0, ib1, it1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export default function CylindricalRiemannPrisms() {
  const {
    funcExpr, cylindricalBounds, animPlaying, animStep, animSubdivisions, animSpeed,
    selectedPrism, colorScheme, colorVersion,
    setAnimStep, setAnimPlaying, setSelectedPrism,
  } = useStore();

  const phaseRef = useRef(0);
  const renderN = Math.min(animSubdivisions, 12);

  const { wedges } = useMemo(() => {
    const rMin = evaluateBound(cylindricalBounds.rMin);
    const rMax = evaluateBound(cylindricalBounds.rMax);
    const zMin = evaluateBound(cylindricalBounds.zMin);
    const zMax = evaluateBound(cylindricalBounds.zMax);
    const [tMin, tMax] = getCylindricalThetaRange(cylindricalBounds);
    const nR = renderN;
    const nT = renderN;
    const nZ = Math.max(2, Math.floor(renderN / 3));

    const { values: vals } = sampleCylindricalVolume(funcExpr, cylindricalBounds, renderN);
    const zRange = getCylindricalRange(funcExpr, cylindricalBounds);
    const zRng = zRange.zMax - zRange.zMin || 1;

    const stepR = (rMax - rMin) / nR;
    const stepT = (tMax - tMin) / nT;
    const stepZ = (zMax - zMin) / nZ;

    const allWedges: {
      i: number; j: number; k: number;
      cx: number; cz: number; cy: number;
      fVal: number;
      geo: THREE.BufferGeometry;
      color: THREE.Color;
    }[] = [];

    for (let i = 0; i < nR; i++) {
      for (let j = 0; j < nT; j++) {
        for (let kk = 0; kk < nZ; kk++) {
          const r1 = rMin + i * stepR;
          const r2 = rMin + (i + 1) * stepR;
          const t1 = tMin + j * stepT;
          const t2 = tMin + (j + 1) * stepT;
          const z1 = zMin + kk * stepZ;
          const z2 = zMin + (kk + 1) * stepZ;
          const rc = (r1 + r2) / 2;
          const tc = (t1 + t2) / 2;
          const zc = (z1 + z2) / 2;

          const fVal = vals[i]?.[j]?.[kk] ?? 0;
          if (!isFinite(fVal)) continue;

          const t = (fVal - zRange.zMin) / zRng;
          const geo = createCylindricalWedge(r1, r2, t1, t2, z1, z2);
          allWedges.push({
            i, j, k: kk,
            cx: rc * Math.cos(tc), cz: rc * Math.sin(tc), cy: zc,
            fVal, geo, color: colorForScheme(colorScheme, t),
          });
        }
      }
    }

    return { wedges: allWedges };
  }, [funcExpr, cylindricalBounds, renderN, colorScheme, colorVersion]);

  useFrame((_, delta) => {
    if (!animPlaying) return;
    phaseRef.current += delta * animSpeed * 3;
    const total = wedges.length;
    const vis = Math.min(Math.floor(phaseRef.current), total);
    if (vis >= total && total > 0) {
      setAnimPlaying(false);
      phaseRef.current = 0;
      setAnimStep(renderN);
    } else {
      setAnimStep(vis);
    }
  });

  const visibleCount = animPlaying ? Math.min(Math.floor(phaseRef.current), wedges.length) : (animStep > 0 ? wedges.length : 0);
  const visibleWedges = wedges.slice(0, visibleCount);

  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    if (animPlaying) return;
    e.stopPropagation();
    const point = e.point;
    let bestDist = Infinity;
    let bestIdx = -1;
    for (let idx = 0; idx < visibleWedges.length; idx++) {
      const w = visibleWedges[idx];
      const dx = point.x - w.cx;
      const dy = point.y - w.cy;
      const dz = point.z - w.cz;
      const dist = dx * dx + dy * dy + dz * dz;
      if (dist < bestDist) { bestDist = dist; bestIdx = idx; }
    }
    if (bestIdx >= 0 && bestDist < 0.8) {
      const w = visibleWedges[bestIdx];
      const key = { i: w.i, j: w.j };
      if (selectedPrism && selectedPrism.i === w.i && selectedPrism.j === w.j) {
        setSelectedPrism(null);
      } else {
        setSelectedPrism(key);
      }
    } else {
      setSelectedPrism(null);
    }
  }, [animPlaying, visibleWedges, selectedPrism, setSelectedPrism]);

  if (wedges.length === 0) return null;

  return (
    <group onClick={handleClick}>
      {visibleWedges.map((w) => {
        const isSel = selectedPrism && selectedPrism.i === w.i && selectedPrism.j === w.j;
        return (
          <mesh key={`${w.i}-${w.j}-${w.k}`} geometry={w.geo}>
            <meshPhongMaterial
              color={isSel ? '#ffd700' : w.color}
              emissive={isSel ? '#ffd700' : '#000'}
              emissiveIntensity={isSel ? 0.6 : 0}
              transparent opacity={isSel ? 0.85 : 0.45}
              depthWrite={true}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}
