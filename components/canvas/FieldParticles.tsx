'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { evalVectorField } from '@/lib/vector-eval';

const PARTICLE_COUNT = 80;
const PARTICLE_LIFETIME = 4; // seconds
const STEP_SIZE = 0.04;

export default function FieldParticles() {
  const vectorField = useStore((s) => s.vectorField);
  const bounds = useStore((s) => s.bounds);
  const zBounds = useStore((s) => s.zBounds);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<{
    positions: Float32Array;
    lifetimes: Float32Array;
  }>({ positions: new Float32Array(PARTICLE_COUNT * 3), lifetimes: new Float32Array(PARTICLE_COUNT) });

  // Initialize particles randomly in the domain
  const initialized = useRef(false);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const domain = useMemo(() => ({
    xMin: bounds?.xMin ?? -5,
    xMax: bounds?.xMax ?? 5,
    yMin: bounds?.yMin ?? -5,
    yMax: bounds?.yMax ?? 5,
    zMin: zBounds?.zMin ?? -5,
    zMax: zBounds?.zMax ?? 5,
  }), [bounds, zBounds]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    const { positions, lifetimes } = particlesRef.current;
    const components = vectorField.components;
    const is2D = vectorField.domain === '2d';

    // Initialize on first frame
    if (!initialized.current) {
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        positions[i * 3] = domain.xMin + Math.random() * (domain.xMax - domain.xMin);
        positions[i * 3 + 1] = is2D ? 0 : domain.zMin + Math.random() * (domain.zMax - domain.zMin);
        positions[i * 3 + 2] = domain.yMin + Math.random() * (domain.yMax - domain.yMin);
        lifetimes[i] = Math.random() * PARTICLE_LIFETIME;
      }
      initialized.current = true;
    }

    const dt = Math.min(delta, 0.1); // cap delta for stability
    const mx = domain.xMin, Mx = domain.xMax;
    const my = domain.yMin, My = domain.yMax;
    const mz = domain.zMin, Mz = domain.zMax;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      lifetimes[i] -= dt;

      // Respawn expired or out-of-bounds particles
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      const outOfBounds = x < mx || x > Mx || z < my || z > My || y < mz || y > Mz;

      if (lifetimes[i] <= 0 || outOfBounds) {
        positions[i * 3] = mx + Math.random() * (Mx - mx);
        positions[i * 3 + 1] = is2D ? 0 : mz + Math.random() * (Mz - mz);
        positions[i * 3 + 2] = my + Math.random() * (My - my);
        lifetimes[i] = PARTICLE_LIFETIME * (0.3 + Math.random() * 0.7);
        continue;
      }

      // Euler step: move in direction of vector field
      const vel = evalVectorField(components, x, z, is2D ? 0 : y);
      const speed = Math.sqrt(vel[0] * vel[0] + vel[1] * vel[1] + vel[2] * vel[2]) || 1;
      const step = Math.min(STEP_SIZE / speed, 0.5);

      positions[i * 3] += vel[0] * step * dt * 20;
      positions[i * 3 + 1] += vel[1] * step * dt * 20;
      positions[i * 3 + 2] += vel[2] * step * dt * 20;

      // Update instanced mesh matrix
      dummy.position.set(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      dummy.scale.setScalar(0.04 + (lifetimes[i] / PARTICLE_LIFETIME) * 0.06);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, PARTICLE_COUNT]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial
        color="#f0e68c"
        transparent
        opacity={0.7}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </instancedMesh>
  );
}
