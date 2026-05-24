'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { detectSpecialPoints } from '@/lib/special-points';

export default function SpecialPoints() {
  const funcExpr = useStore((s) => s.funcExpr);
  const bounds = useStore((s) => s.bounds);
  const showSpecialPoints = useStore((s) => s.showSpecialPoints);

  const { xMin, xMax, yMin, yMax } = bounds;

  const points = useMemo(() => {
    if (!showSpecialPoints) return [];
    return detectSpecialPoints(funcExpr, xMin, xMax, yMin, yMax);
  }, [funcExpr, xMin, xMax, yMin, yMax, showSpecialPoints]);

  if (!showSpecialPoints || points.length === 0) return null;

  return (
    <group>
      {points.map((p, idx) => {
        // Offset z to avoid z-fighting with surface
        const offset = p.type === 'min' ? -0.04 : p.type === 'max' ? 0.04 : p.type === 'saddle' ? 0.02 : 0;
        const pos: [number, number, number] = [p.pos[0], p.pos[1] + offset, p.pos[2]];

        return (
          <group key={`${p.type}-${idx}`}>
            {/* Main marker */}
            <mesh position={pos}>
              {p.type === 'discontinuity' ? (
                <octahedronGeometry args={[0.05, 0]} />
              ) : (
                <icosahedronGeometry args={[0.04, 1]} />
              )}
              <meshStandardMaterial
                color={p.color}
                emissive={p.color}
                emissiveIntensity={0.3}
              />
            </mesh>

            {/* Glow ring (horizontal) */}
            <mesh position={pos} rotation={[-Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.06, 0.006, 8, 24]} />
              <meshBasicMaterial
                color={p.color}
                side={THREE.DoubleSide}
                transparent
                opacity={0.65}
                depthTest={false}
              />
            </mesh>

            {/* Discontinuity: base-plane ring */}
            {p.type === 'discontinuity' && (
              <mesh position={[p.pos[0], 0.01, p.pos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.09, 0.008, 8, 32]} />
                <meshBasicMaterial
                  color={p.color}
                  side={THREE.DoubleSide}
                  transparent
                  opacity={0.35}
                  depthTest={false}
                />
              </mesh>
            )}

            {/* Vertical dashed line to base */}
            <line>
              <bufferGeometry>
                <bufferAttribute
                  attach="attributes-position"
                  args={[
                    new Float32Array([
                      p.pos[0], 0, p.pos[2],
                      p.pos[0], p.pos[1], p.pos[2],
                    ]),
                    3,
                  ]}
                />
              </bufferGeometry>
              <lineDashedMaterial
                color={p.color}
                transparent
                opacity={0.25}
                dashSize={0.12}
                gapSize={0.08}
              />
            </line>
          </group>
        );
      })}
    </group>
  );
}
