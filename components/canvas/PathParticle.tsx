'use client';

import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useStore } from '@/lib/store';
import { evalPath, pathToThree } from '@/lib/path-eval';

export default function PathParticle() {
  const path = useStore((s) => s.path);
  const showPathAnimation = useStore((s) => s.showPathAnimation);
  const particleProgress = useStore((s) => s.particleProgress);
  const setParticleProgress = useStore((s) => s.setParticleProgress);

  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  const particleGeo = useMemoOnce(() => new THREE.SphereGeometry(0.08, 16, 16));
  const glowGeo = useMemoOnce(() => new THREE.SphereGeometry(0.14, 16, 16));
  const glowMat = useMemoOnce(() => new THREE.MeshBasicMaterial({
    color: '#facc15',
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  }));

  useFrame((_, delta) => {
    if (!showPathAnimation || !meshRef.current || !glowRef.current) return;

    const speed = 0.15;
    const next = (particleProgress + delta * speed) % 1;
    setParticleProgress(next);

    const t = path.tMin + next * (path.tMax - path.tMin);
    const { pos } = evalPath(path, t);
    const [tx, ty, tz] = pathToThree(pos);

    meshRef.current.position.set(tx, ty, tz);
    glowRef.current.position.set(tx, ty, tz);
  });

  if (!showPathAnimation) return null;

  return (
    <group>
      <mesh ref={meshRef} geometry={particleGeo}>
        <meshStandardMaterial
          color="#facc15"
          emissive="#facc15"
          emissiveIntensity={1.5}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={glowRef} geometry={glowGeo} material={glowMat} />
    </group>
  );
}

// Helper: stable geometry/material references that survive re-renders
const memoCache = new Map<string, unknown>();
function useMemoOnce<T>(factory: () => T): T {
  const key = factory.toString();
  if (!memoCache.has(key)) {
    memoCache.set(key, factory());
  }
  return memoCache.get(key) as T;
}
