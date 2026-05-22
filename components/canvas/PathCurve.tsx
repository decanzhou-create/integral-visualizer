'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { discretizePath, pathToThree } from '@/lib/path-eval';

export default function PathCurve() {
  const path = useStore((s) => s.path);

  const tubeGeo = useMemo(() => {
    const samples = discretizePath(path, path.samples);
    const pts = samples.map((s) => {
      const [tx, ty, tz] = pathToThree(s.pos);
      return new THREE.Vector3(tx, ty, tz);
    });

    if (pts.length < 2) return null;

    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
    return new THREE.TubeGeometry(curve, path.samples * 2, 0.04, 8, false);
  }, [path]);

  if (!tubeGeo) return null;

  return (
    <mesh geometry={tubeGeo}>
      <meshPhongMaterial
        color="#a78bfa"
        emissive="#7c3aed"
        emissiveIntensity={0.3}
        specular={0x222222}
        shininess={60}
        opacity={0.9}
        transparent
      />
    </mesh>
  );
}
