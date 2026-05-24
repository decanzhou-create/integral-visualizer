'use client';

import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useStore } from '@/lib/store';
import { evaluate } from 'mathjs';

export default function CurveBall() {
  const funcExpr = useStore((s) => s.funcExpr);
  const bounds = useStore((s) => s.bounds);
  const resolution = useStore((s) => s.resolution);
  const showCurveBall = useStore((s) => s.showCurveBall);

  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);

  const curvePoints = useMemo(() => {
    const { xMin, xMax, yMin, yMax } = bounds;
    const yMid = (yMin + yMax) / 2;
    const n = Math.min(resolution * 2, 300);
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const x = xMin + (xMax - xMin) * (i / n);
      try {
        const z = evaluate(funcExpr, { x, y: yMid });
        if (isFinite(z)) {
          pts.push([x, z, yMid]);
        }
      } catch { /* skip */ }
    }
    return pts;
  }, [funcExpr, bounds, resolution]);

  const sphereGeo = useMemo(() => new THREE.SphereGeometry(0.15, 20, 20), []);
  const glowGeo = useMemo(() => new THREE.SphereGeometry(0.22, 16, 16), []);
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#ff6b9d',
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  }), []);

  useFrame((_, delta) => {
    if (!showCurveBall || !meshRef.current || !glowRef.current || curvePoints.length < 2) return;

    const speed = 0.12;
    progressRef.current = (progressRef.current + delta * speed) % 1;

    const idx = progressRef.current * (curvePoints.length - 1);
    const i0 = Math.floor(idx);
    const i1 = Math.min(i0 + 1, curvePoints.length - 1);
    const t = idx - i0;
    const p0 = curvePoints[i0];
    const p1 = curvePoints[i1];

    const px = p0[0] + (p1[0] - p0[0]) * t;
    const py = p0[1] + (p1[1] - p0[1]) * t;
    const pz = p0[2] + (p1[2] - p0[2]) * t;

    meshRef.current.position.set(px, py, pz);
    glowRef.current.position.set(px, py, pz);
  });

  if (!showCurveBall || curvePoints.length < 2) return null;

  return (
    <group>
      <mesh ref={meshRef} geometry={sphereGeo}>
        <meshStandardMaterial
          color="#ff6b9d"
          emissive="#ff6b9d"
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={glowRef} geometry={glowGeo} material={glowMat} />
    </group>
  );
}
