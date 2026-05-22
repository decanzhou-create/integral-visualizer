'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { evalFunc } from '@/lib/evaluate';

interface SpecialPoint {
  pos: [number, number, number];
  label: string;
  color: string;
  type: 'max' | 'min' | 'saddle';
}

export default function SpecialPoints() {
  const { funcExpr, bounds } = useStore();
  const { xMin, xMax, yMin, yMax } = bounds;

  const points = useMemo(() => {
    const result: SpecialPoint[] = [];
    const stepX = (xMax - xMin) / 40;
    const stepY = (yMax - yMin) / 40;

    // Sample to find rough max, min
    let maxVal = -Infinity, minVal = Infinity;
    let maxP: [number, number] = [0, 0], minP: [number, number] = [0, 0];

    for (let i = 0; i <= 40; i++) {
      for (let j = 0; j <= 40; j++) {
        const x = xMin + i * stepX;
        const y = yMin + j * stepY;
        const z = evalFunc(funcExpr, x, y);
        if (isFinite(z)) {
          if (z > maxVal) { maxVal = z; maxP = [x, y]; }
          if (z < minVal) { minVal = z; minP = [x, y]; }
        }
      }
    }

    result.push({
      pos: [maxP[0], maxVal + 0.08, maxP[1]],
      label: `Max: ${maxVal.toFixed(2)}`,
      color: '#ef4444',
      type: 'max',
    });

    if (Math.abs(maxVal - minVal) > 0.01) {
      result.push({
        pos: [minP[0], minVal - 0.08, minP[1]],
        label: `Min: ${minVal.toFixed(2)}`,
        color: '#3b82f6',
        type: 'min',
      });
    }

    // Find approximate saddle point by checking gradient changes
    // Use a coarser grid to find sign changes in partial derivatives
    const cStepX = (xMax - xMin) / 20;
    const cStepY = (yMax - yMin) / 20;
    for (let i = 2; i < 19; i++) {
      for (let j = 2; j < 19; j++) {
        const x = xMin + i * cStepX;
        const y = yMin + j * cStepY;
        const zc = evalFunc(funcExpr, x, y);
        const zxp = evalFunc(funcExpr, x + cStepX, y);
        const zxn = evalFunc(funcExpr, x - cStepX, y);
        const zyp = evalFunc(funcExpr, x, y + cStepY);
        const zyn = evalFunc(funcExpr, x, y - cStepY);

        const dx = (zxp - zxn) / (2 * cStepX);
        const dy = (zyp - zyn) / (2 * cStepY);

        // Check if (x,y) is distinct enough from max/min
        const distToMax = Math.hypot(x - maxP[0], y - maxP[1]);
        const distToMin = Math.hypot(x - minP[0], y - minP[1]);

        if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3 &&
            distToMax > 0.3 && distToMin > 0.3 &&
            isFinite(zc)) {
          // Check it's a saddle: mixed second derivative sign
          const dxx = (zxp - 2 * zc + zxn) / (cStepX * cStepX);
          const dyy = (zyp - 2 * zc + zyn) / (cStepY * cStepY);

          if (dxx * dyy < 0 && isFinite(zc)) {
            result.push({
              pos: [x, zc + 0.06, y],
              label: `Saddle: ${zc.toFixed(2)}`,
              color: '#f59e0b',
              type: 'saddle',
            });
            break; // Just find one saddle point
          }
        }
      }
    }

    return result;
  }, [funcExpr, xMin, xMax, yMin, yMax]);

  return (
    <group>
      {points.map((p, idx) => (
        <group key={idx}>
          {/* Point sphere */}
          <mesh position={p.pos}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshBasicMaterial color={p.color} />
          </mesh>
          {/* Glow ring */}
          <mesh position={p.pos}>
            <ringGeometry args={[0.12, 0.15, 32]} />
            <meshBasicMaterial
              color={p.color}
              side={THREE.DoubleSide}
              transparent
              opacity={0.6}
              depthTest={false}
            />
          </mesh>
          {/* Vertical dashed line to base */}
          <line>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[new Float32Array([
                  p.pos[0], 0, p.pos[2],
                  p.pos[0], p.pos[1], p.pos[2],
                ]), 3]}
              />
            </bufferGeometry>
            <lineDashedMaterial
              color={p.color}
              transparent
              opacity={0.4}
              dashSize={0.15}
              gapSize={0.1}
            />
          </line>
        </group>
      ))}
    </group>
  );
}
