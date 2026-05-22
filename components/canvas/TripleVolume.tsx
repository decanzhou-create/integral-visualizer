'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';


export default function TripleVolume() {
  const { bounds, zBounds } = useStore();
  const { xMin, xMax, yMin, yMax } = bounds;
  const { zMin, zMax } = zBounds;

  const boxGeo = useMemo(() => {
    const w = xMax - xMin;
    const h = zMax - zMin;
    const d = yMax - yMin;
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.translate((xMin + xMax) / 2, (zMin + zMax) / 2, (yMin + yMax) / 2);
    return geo;
  }, [xMin, xMax, yMin, yMax, zMin, zMax]);

  const edgeVerts = useMemo(() => {
    const v: number[] = [];
    // 12 edges of the box
    const x = [xMin, xMax];
    const z = [zMin, zMax];
    const y = [yMin, yMax];
    for (const xi of x) {
      for (const zj of z) {
        v.push(xi, zj, yMin, xi, zj, yMax);
      }
    }
    for (const xi of x) {
      for (const yk of y) {
        v.push(xi, zMin, yk, xi, zMax, yk);
      }
    }
    for (const zj of z) {
      for (const yk of y) {
        v.push(xMin, zj, yk, xMax, zj, yk);
      }
    }
    return new Float32Array(v);
  }, [xMin, xMax, yMin, yMax, zMin, zMax]);

  return (
    <group>
      {/* Transparent box */}
      <mesh geometry={boxGeo}>
        <meshPhongMaterial
          color="#8b5cf6"
          side={THREE.DoubleSide}
          transparent
          opacity={0.22}
          depthWrite={false}
        />
      </mesh>

      {/* Edges */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[edgeVerts, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#a78bfa" transparent opacity={0.6} />
      </lineSegments>

      {/* Top face highlight */}
      <mesh
        position={[
          (xMin + xMax) / 2,
          zMax,
          (yMin + yMax) / 2,
        ]}
      >
        <planeGeometry args={[xMax - xMin, yMax - yMin]} />
        <meshBasicMaterial
          color="#c4b5fd"
          side={THREE.DoubleSide}
          transparent
          opacity={0.15}
          depthWrite={false}
        />
      </mesh>

      {/* Vertical corner lines (thicker) */}
      {[
        [xMin, yMin],
        [xMax, yMin],
        [xMax, yMax],
        [xMin, yMax],
      ].map(([cx, cy]) => (
        <line key={`${cx}-${cy}`}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[new Float32Array([cx, zMin, cy, cx, zMax, cy]), 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#c4b5fd" />
        </line>
      ))}

      {/* Z-axis tick marks inside volume */}
      {Array.from({ length: Math.floor(zMax - zMin + 1) * 2 }, (_, i) => {
        const z = zMin + (i + 1) * ((zMax - zMin) / (Math.floor(zMax - zMin + 1) * 2));
        if (z >= zMax) return null;
        return (
          <line key={`ztick-${z}`}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[
                  new Float32Array([
                    xMax, z, yMax,
                    xMax + 0.15, z, yMax + 0.15,
                  ]),
                  3,
                ]}
              />
            </bufferGeometry>
            <lineBasicMaterial color="#a78bfa" transparent opacity={0.5} />
          </line>
        );
      })}
    </group>
  );
}
