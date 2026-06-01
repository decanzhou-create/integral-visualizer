'use client';

import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { discretizePath, pathToThree } from '@/lib/path-eval';
import { evalVectorField } from '@/lib/vector-eval';
import { colorForScheme } from '@/lib/colors';

const ARROW_UP = new THREE.Vector3(0, 1, 0);

export default function FieldAlongPath() {
  const path = useStore((s) => s.path);
  const vectorField = useStore((s) => s.vectorField);
  const colorScheme = useStore((s) => s.colorScheme);
  const colorVersion = useStore((s) => s.colorVersion);

  const meshRef = useRef<THREE.InstancedMesh>(null);
  const arrowGeo = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.06, 0.25, 6, 1);
    geo.translate(0, 0.15, 0);
    return geo;
  }, []);

  const { count, matrices, colors } = useMemo(() => {
    const n = 30;
    const samples = discretizePath(path, n);
    const mats: number[] = [];
    const cols: number[] = [];

    let maxMag = 0;
    const fieldValues: { pos: [number, number, number]; dir: [number, number, number]; mag: number }[] = [];

    for (const s of samples) {
      const [fx, fy, fz] = evalVectorField(vectorField.components, s.pos[0], s.pos[1], s.pos[2]);
      const mag = Math.sqrt(fx * fx + fy * fy + fz * fz);
      if (mag > 1e-6) {
        fieldValues.push({ pos: s.pos, dir: [fx / mag, fy / mag, fz / mag], mag });
        maxMag = Math.max(maxMag, mag);
      }
    }

    for (const fv of fieldValues) {
      const [tx, ty, tz] = pathToThree(fv.pos);
      // Direction: math(Fx,Fy,Fz) → Three.js(Fx, Fz, Fy)
      const dir = new THREE.Vector3(fv.dir[0], fv.dir[2], fv.dir[1]).normalize();
      const s = 0.3 + 0.7 * (fv.mag / (maxMag || 1));
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromUnitVectors(ARROW_UP, dir);
      m.compose(new THREE.Vector3(tx, ty, tz), q, new THREE.Vector3(s, s, s));
      const arr = m.toArray();
      for (let k = 0; k < 16; k++) mats.push(arr[k]);

      const c = colorForScheme(colorScheme, fv.mag / (maxMag || 1));
      cols.push(c.r, c.g, c.b);
    }

    return { count: fieldValues.length, matrices: new Float32Array(mats), colors: new Float32Array(cols) };
  }, [path, vectorField.components, colorScheme, colorVersion]);

  useEffect(() => {
    if (!meshRef.current || count === 0) return;
    const mesh = meshRef.current;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Matrix4();
      m.fromArray(matrices, i * 16);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new THREE.Color(colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.count = count;
  }, [count, matrices, colors]);

  if (count === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[arrowGeo, undefined as unknown as THREE.Material, count]}>
      <meshPhongMaterial opacity={0.7} transparent depthWrite={true} />
    </instancedMesh>
  );
}
