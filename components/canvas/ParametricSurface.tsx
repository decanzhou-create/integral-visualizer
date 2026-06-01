'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { sampleParametricSurface } from '@/lib/surface-eval';
import { colorForScheme } from '@/lib/colors';

export default function ParametricSurface() {
  const surface = useStore((s) => s.surface);
  const colorScheme = useStore((s) => s.colorScheme);
  const colorVersion = useStore((s) => s.colorVersion);

  const { surfaceGeo, edgeVerts } = useMemo(() => {
    const { points } = sampleParametricSurface(surface);
    const res = surface.resolution;

    // Compute z range for coloring (math z → Three.js Y)
    let zMin = Infinity, zMax = -Infinity;
    for (const row of points) {
      for (const pt of row) {
        const z = pt.pos[2];
        if (isFinite(z)) { zMin = Math.min(zMin, z); zMax = Math.max(zMax, z); }
      }
    }
    if (!isFinite(zMin)) { zMin = 0; zMax = 1; }
    const zRng = zMax - zMin || 1;

    const verts: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < res; i++) {
      for (let j = 0; j < res; j++) {
        const [px, py, pz] = points[i][j].pos;
        // math(x,y,z) → Three.js(X, z, Y)
        verts.push(px, pz, py);
        const t = (pz - zMin) / zRng;
        const c = colorForScheme(colorScheme, t);
        colors.push(c.r, c.g, c.b);
      }
    }

    for (let i = 0; i < res - 1; i++) {
      for (let j = 0; j < res - 1; j++) {
        const a = i * res + j;
        const b = a + 1;
        const c = a + res;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const surfaceGeo = new THREE.BufferGeometry();
    surfaceGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    surfaceGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    surfaceGeo.setIndex(indices);
    surfaceGeo.computeVertexNormals();

    // Edge lines (wireframe overlay)
    const edgeArr: number[] = [];
    for (let i = 0; i < res; i++) {
      for (let j = 0; j < res; j++) {
        const [px, py, pz] = points[i][j].pos;
        edgeArr.push(px, pz + 0.005, py);
      }
    }

    return { surfaceGeo, edgeVerts: new Float32Array(edgeArr) };
  }, [surface, colorScheme, colorVersion]);

  // Wireframe line indices: horizontal + vertical lines
  const wireIndices = useMemo(() => {
    const res = surface.resolution;
    const idx: number[] = [];
    for (let i = 0; i < res; i++) {
      for (let j = 0; j < res - 1; j++) {
        idx.push(i * res + j, i * res + j + 1);
      }
    }
    for (let j = 0; j < res; j++) {
      for (let i = 0; i < res - 1; i++) {
        idx.push(i * res + j, (i + 1) * res + j);
      }
    }
    return idx;
  }, [surface.resolution]);

  return (
    <group>
      <mesh geometry={surfaceGeo}>
        <meshPhongMaterial
          vertexColors
          side={THREE.DoubleSide}
          transparent
          opacity={0.82}
          specular={0x111111}
          shininess={30}
        />
      </mesh>

      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[edgeVerts, 3]}
          />
          <bufferAttribute
            attach="index"
            args={[new Uint16Array(wireIndices), 1]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#555" transparent opacity={0.15} />
      </lineSegments>
    </group>
  );
}
