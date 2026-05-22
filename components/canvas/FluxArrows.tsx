'use client';

import { useMemo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { sampleParametricSurface } from '@/lib/surface-eval';
import { evalVectorField } from '@/lib/vector-eval';

const GREEN = new THREE.Color('#22c55e');
const RED = new THREE.Color('#ef4444');

export default function FluxArrows() {
  const surface = useStore((s) => s.surface);
  const fluxField = useStore((s) => s.fluxField);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const sampleData = useMemo(() => {
    if (!fluxField) return [];

    const { points } = sampleParametricSurface(surface);
    const res = surface.resolution;
    const step = Math.max(2, Math.floor(res / 10));

    const data: {
      pos: THREE.Vector3;
      normal: THREE.Vector3;
      fluxDensity: number;
      fieldMag: number;
    }[] = [];

    for (let i = 0; i < res; i += step) {
      for (let j = 0; j < res; j += step) {
        const pt = points[i]?.[j];
        if (!pt) continue;

        const [px, py, pz] = pt.pos;
        const [nx, ny, nz] = pt.normal;
        const [fx, fy, fz] = evalVectorField(fluxField.components, px, py, pz);

        const fd = fx * nx + fy * ny + fz * nz;
        const mag = Math.sqrt(fx * fx + fy * fy + fz * fz);
        if (!isFinite(fd) || !isFinite(mag)) continue;

        const pos = new THREE.Vector3(px, pz, py);
        const normal = new THREE.Vector3(nx, nz, ny);
        if (normal.length() < 1e-6) continue;
        normal.normalize();

        data.push({ pos, normal, fluxDensity: fd, fieldMag: mag });
      }
    }

    return data;
  }, [surface, fluxField]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || sampleData.length === 0) return;

    const up = new THREE.Vector3(0, 1, 0);
    const dummy = new THREE.Object3D();
    const maxAbsFlux = Math.max(...sampleData.map((d) => Math.abs(d.fluxDensity)), 1e-6);

    sampleData.forEach(({ pos, normal, fluxDensity }, idx) => {
      const abs = Math.abs(fluxDensity);
      const scale = 0.15 + (abs / maxAbsFlux) * 0.6;

      // Position arrow slightly above the surface along the normal
      const arrowPos = pos.clone().addScaledVector(normal, 0.15);
      dummy.position.copy(arrowPos);

      // Orient arrow along normal, flip if flux is negative (inward)
      const direction = fluxDensity >= 0 ? normal.clone() : normal.clone().negate();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, direction);
      dummy.setRotationFromQuaternion(quat);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      mesh.setColorAt(idx, fluxDensity >= 0 ? GREEN : RED);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [sampleData]);

  if (!fluxField || sampleData.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, sampleData.length]}
    >
      <coneGeometry args={[0.05, 0.3, 8, 4]} />
      <meshPhongMaterial
        emissiveIntensity={0.5}
        specular={0x222222}
        shininess={20}
      />
    </instancedMesh>
  );
}
