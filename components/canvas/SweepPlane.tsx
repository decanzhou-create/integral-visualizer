'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useStore } from '@/lib/store';
import { evalFunc } from '@/lib/evaluate';

export default function SweepPlane() {
  const {
    funcExpr, bounds, sweepMode, sweepPosition, animPlaying, animSpeed,
    setSweepPosition,
  } = useStore();

  const { xMin, xMax, yMin, yMax } = bounds;

  // High-res sampling for smooth intersection curve
  const SAMPLE_COUNT = 200;
  const phaseRef = useRef(sweepPosition);
  const isX = sweepMode === 'x-first';

  // Advance sweep animation
  useFrame((_, delta) => {
    if (sweepMode === 'off' || !animPlaying) return;

    const start = isX ? xMin : yMin;
    const end = isX ? xMax : yMax;
    const range = end - start;
    phaseRef.current += delta * animSpeed * range * 0.15;

    if (phaseRef.current >= end) {
      phaseRef.current = start;
    }

    setSweepPosition(phaseRef.current);
  });

  // Sync ref when sweepMode changes
  if (sweepMode !== 'off' && phaseRef.current === 0) {
    phaseRef.current = isX ? xMin : yMin;
  }

  const pos = sweepMode === 'off' ? (isX ? xMin : yMin) : sweepPosition;
  const currentPos = animPlaying ? pos : sweepPosition;

  // Compute intersection curve and filled area
  const { curveGeo, fillGeo } = useMemo(() => {
    const pts: [number, number, number][] = [];
    const fillVerts: number[] = [];
    if (isX) {
      // Sweep in X direction: vertical plane at x = currentPos, parallel to YZ
      const cx = currentPos;
      const step = (yMax - yMin) / SAMPLE_COUNT;

      for (let k = 0; k <= SAMPLE_COUNT; k++) {
        const y = yMin + k * step;
        const z = evalFunc(funcExpr, cx, y);
        const h = isFinite(z) ? z : 0;
        pts.push([cx, h, y]);

        // Fill vertices: curve point + corresponding ground point
        if (k < SAMPLE_COUNT) {
          const y2 = y + step;
          const z2 = evalFunc(funcExpr, cx, y2);
          const h2 = isFinite(z2) ? z2 : 0;
          fillVerts.push(cx, h, y, cx, h2, y2, cx, 0, y2);
          fillVerts.push(cx, h, y, cx, 0, y2, cx, 0, y);
        }
      }
      return buildGeo(pts, fillVerts);
    } else {
      // Sweep in Y direction: vertical plane at y = currentPos, parallel to XZ
      const cy = currentPos;
      const step = (xMax - xMin) / SAMPLE_COUNT;

      for (let k = 0; k <= SAMPLE_COUNT; k++) {
        const x = xMin + k * step;
        const z = evalFunc(funcExpr, x, cy);
        const h = isFinite(z) ? z : 0;
        pts.push([x, h, cy]);

        if (k < SAMPLE_COUNT) {
          const x2 = x + step;
          const z2 = evalFunc(funcExpr, x2, cy);
          const h2 = isFinite(z2) ? z2 : 0;
          fillVerts.push(x, h, cy, x2, h2, cy, x2, 0, cy);
          fillVerts.push(x, h, cy, x2, 0, cy, x, 0, cy);
        }
      }
      return buildGeo(pts, fillVerts);
    }
  }, [funcExpr, xMin, xMax, yMin, yMax, currentPos, isX]);

  function buildGeo(
    pts: [number, number, number][],
    fillVerts: number[]
  ) {
    // Curve line
    const curveGeo = new THREE.BufferGeometry();
    const flat = pts.flat();
    curveGeo.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));

    // Filled area under curve
    const fillGeo = new THREE.BufferGeometry();
    fillGeo.setAttribute('position', new THREE.Float32BufferAttribute(fillVerts, 3));
    fillGeo.computeVertexNormals();

    return { curveGeo, fillGeo };
  }

  // Semi-transparent sweeping plane
  const planeW = isX ? 0.01 : xMax - xMin;
  const planeH = yMax - yMin;
  const planeGeo = useMemo(() => {
    if (isX) {
      const g = new THREE.PlaneGeometry(planeH + 0.1, 3);
      g.rotateY(Math.PI / 2);
      g.translate(0, 1.5, 0);
      return g;
    } else {
      const g = new THREE.PlaneGeometry(planeW + 0.1, 3);
      g.translate(0, 1.5, 0);
      return g;
    }
  }, [isX, planeW, planeH]);

  if (sweepMode === 'off') return null;

  return (
    <group position={isX ? [currentPos, 0, 0] : [0, 0, currentPos]}>
      {/* Sweeping plane */}
      <mesh geometry={planeGeo}>
        <meshBasicMaterial
          color={isX ? '#ef4444' : '#3b82f6'}
          side={THREE.DoubleSide}
          transparent
          opacity={0.12}
          depthWrite={false}
        />
      </mesh>

      {/* Intersection curve */}
      <line>
        <primitive object={curveGeo} />
        <lineBasicMaterial
          color={isX ? '#f87171' : '#60a5fa'}
          linewidth={2}
        />
      </line>

      {/* Filled area under curve */}
      <mesh geometry={fillGeo}>
        <meshBasicMaterial
          color={isX ? '#fca5a5' : '#93c5fd'}
          side={THREE.DoubleSide}
          transparent
          opacity={0.35}
          depthWrite={false}
        />
      </mesh>

      {/* Area indicator */}
      <mesh position={isX ? [0.05, -0.3, (yMin + yMax) / 2] : [(xMin + xMax) / 2, -0.3, 0.05]}>
        <planeGeometry args={[1.5, 0.3]} />
        <meshBasicMaterial color="#1e293b" transparent opacity={0.85} depthTest={false} />
      </mesh>
    </group>
  );
}
