'use client';

import { useMemo, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { useStore } from '@/lib/store';
import { samplePolarSurface, getPolarZRange, getThetaRange } from '@/lib/polar-utils';
import { colorForScheme } from '@/lib/colors';
import { evalFunc } from '@/lib/evaluate';

function createWedgeGeometry(
  r1: number, r2: number,
  theta1: number, theta2: number,
  height: number,
  arcSegments: number = 4
): THREE.BufferGeometry {
  const verts: number[] = [];
  const indices: number[] = [];
  const n = arcSegments;
  const h = Math.abs(height);
  const baseY = 0.01;

  // inner bottom
  for (let i = 0; i <= n; i++) {
    const t = theta1 + (i / n) * (theta2 - theta1);
    verts.push(r1 * Math.cos(t), baseY, r1 * Math.sin(t));
  }
  // outer bottom
  for (let i = 0; i <= n; i++) {
    const t = theta1 + (i / n) * (theta2 - theta1);
    verts.push(r2 * Math.cos(t), baseY, r2 * Math.sin(t));
  }
  // inner top
  for (let i = 0; i <= n; i++) {
    const t = theta1 + (i / n) * (theta2 - theta1);
    verts.push(r1 * Math.cos(t), baseY + h, r1 * Math.sin(t));
  }
  // outer top
  for (let i = 0; i <= n; i++) {
    const t = theta1 + (i / n) * (theta2 - theta1);
    verts.push(r2 * Math.cos(t), baseY + h, r2 * Math.sin(t));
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

export default function PolarRiemannPrisms() {
  const {
    funcExpr, polarBounds, animPlaying, animStep, animSubdivisions, animSpeed,
    selectedPrism, colorScheme, colorVersion, domainConstraint,
    setAnimStep, setAnimPlaying, setSelectedPrism,
  } = useStore();

  const phaseRef = useRef(0);
  const renderN = Math.min(animSubdivisions, 40);

  const { wedges } = useMemo(() => {
    const { rMin, rMax } = polarBounds;
    const [tMin, tMax] = getThetaRange(polarBounds);
    const n = renderN;
    const stepR = (rMax - rMin) / n;
    const stepT = (tMax - tMin) / n;
    const { zs } = samplePolarSurface(funcExpr, polarBounds, n + 1);
    const zRange = getPolarZRange(funcExpr, polarBounds);
    const zRng = zRange.zMax - zRange.zMin || 1;

    const allWedges: {
      i: number; j: number;
      rc: number; tc: number;
      h: number;
      geo: THREE.BufferGeometry;
      color: THREE.Color;
    }[] = [];

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const r1 = rMin + i * stepR;
        const r2 = rMin + (i + 1) * stepR;
        const t1 = tMin + j * stepT;
        const t2 = tMin + (j + 1) * stepT;
        const rc = (r1 + r2) / 2;
        const tc = (t1 + t2) / 2;
        const fVal = zs[i]?.[j] ?? 0;
        if (!isFinite(fVal) || Math.abs(fVal) < 0.001) continue;

        // Check domain constraint for non-rectangular regions
        if (domainConstraint) {
          const cx = rc * Math.cos(tc);
          const cy = rc * Math.sin(tc);
          const valid = evalFunc(domainConstraint, cx, cy);
          if (valid < 0) continue;
        }

        const t = (fVal - zRange.zMin) / zRng;
        const geo = createWedgeGeometry(r1, r2, t1, t2, fVal);
        allWedges.push({ i, j, rc, tc, h: fVal, geo, color: colorForScheme(colorScheme, t) });
      }
    }

    return { wedges: allWedges };
  }, [funcExpr, polarBounds, renderN, colorScheme, colorVersion, domainConstraint]);

  // Animation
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

  const visibleCount = animPlaying
    ? Math.min(Math.floor(phaseRef.current), wedges.length)
    : (animStep > 0 ? wedges.length : 0);

  const visibleWedges = wedges.slice(0, visibleCount);

  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    if (animPlaying) return;
    e.stopPropagation();

    const point = e.point;
    let bestDist = Infinity;
    let bestIdx = -1;

    for (let idx = 0; idx < visibleWedges.length; idx++) {
      const w = visibleWedges[idx];
      const cx = w.rc * Math.cos(w.tc);
      const cz = w.rc * Math.sin(w.tc);
      const dx = point.x - cx;
      const dy = point.z - cz;
      const dist = dx * dx + dy * dy;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    }

    if (bestIdx >= 0 && bestDist < 0.5) {
      const w = visibleWedges[bestIdx];
      if (selectedPrism && selectedPrism.i === w.i && selectedPrism.j === w.j) {
        setSelectedPrism(null);
      } else {
        setSelectedPrism({ i: w.i, j: w.j });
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
          <mesh key={`${w.i}-${w.j}`} geometry={w.geo}>
            <meshPhongMaterial
              color={isSel ? '#ffd700' : w.color}
              emissive={isSel ? '#ffd700' : '#000'}
              emissiveIntensity={isSel ? 0.6 : 0}
              transparent
              opacity={isSel ? 0.85 : 0.5}
              depthWrite={true}
              side={THREE.DoubleSide}
            />
            {isSel && (
              <lineSegments>
                <edgesGeometry args={[w.geo]} />
                <lineBasicMaterial color="#ffd700" linewidth={2} />
              </lineSegments>
            )}
          </mesh>
        );
      })}
    </group>
  );
}
