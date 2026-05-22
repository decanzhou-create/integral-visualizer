'use client';

import { useMemo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { sampleParametricSurface } from '@/lib/surface-eval';

export default function SurfaceNormals() {
  const surface = useStore((s) => s.surface);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const sampleData = useMemo(() => {
    const { points } = sampleParametricSurface(surface);
    const res = surface.resolution;
    const step = Math.max(2, Math.floor(res / 12));

    const data: { pos: THREE.Vector3; normal: THREE.Vector3 }[] = [];

    for (let i = 0; i < res; i += step) {
      for (let j = 0; j < res; j += step) {
        const pt = points[i]?.[j];
        if (!pt) continue;

        const [px, py, pz] = pt.pos;
        const [nx, ny, nz] = pt.normal;

        const normal = new THREE.Vector3(nx, nz, ny);
        if (normal.length() < 1e-6) continue;
        normal.normalize();

        const pos = new THREE.Vector3(px, pz, py);
        data.push({ pos, normal });
      }
    }

    return data;
  }, [surface]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || sampleData.length === 0) return;

    const up = new THREE.Vector3(0, 1, 0);
    const dummy = new THREE.Object3D();

    sampleData.forEach(({ pos, normal }, idx) => {
      dummy.position.copy(pos);
      const quat = new THREE.Quaternion().setFromUnitVectors(up, normal);
      dummy.setRotationFromQuaternion(quat);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
  }, [sampleData]);

  if (sampleData.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, sampleData.length]}
    >
      <coneGeometry args={[0.06, 0.25, 8, 4]} />
      <meshPhongMaterial color="#f0a0ff" emissive="#8030a0" emissiveIntensity={0.4} />
    </instancedMesh>
  );
}
