'use client';

import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { colorForScheme } from '@/lib/colors';
import { sampleVectorField2D, sampleVectorField3D } from '@/lib/vector-eval';

const ARROW_UP = new THREE.Vector3(0, 1, 0);

export default function VectorFieldArrows() {
  const vectorField = useStore((s) => s.vectorField);
  const bounds = useStore((s) => s.bounds);
  const zBounds = useStore((s) => s.zBounds);
  const arrowScale = useStore((s) => s.arrowScale);
  const colorScheme = useStore((s) => s.colorScheme);
  const colorVersion = useStore((s) => s.colorVersion);
  const instancedRef = useRef<THREE.InstancedMesh>(null);

  const { arrowGeo, sample } = useMemo(() => {
    const is2D = vectorField.domain === '2d';
    const density = is2D ? 16 : 10;

    const sampleData = is2D
      ? sampleVectorField2D(
          vectorField.components,
          bounds.xMin, bounds.xMax, bounds.yMin, bounds.yMax,
          density
        )
      : sampleVectorField3D(
          vectorField.components,
          bounds.xMin, bounds.xMax, bounds.yMin, bounds.yMax,
          zBounds.zMin, zBounds.zMax,
          density
        );

    // Arrow geometry: cone pointing up (+Y)
    const geo = new THREE.ConeGeometry(0.08, 0.35, 6, 4);
    geo.translate(0, 0.175, 0); // tip at origin+height

    return { arrowGeo: geo, sample: sampleData };
  }, [vectorField, bounds, zBounds]);

  useEffect(() => {
    if (!instancedRef.current || sample.count === 0) return;
    const mesh = instancedRef.current;

    const maxMag = sample.magnitudes.reduce((a, b) => Math.max(a, b), 0);
    if (maxMag === 0) return;

    const q = new THREE.Quaternion();
    const up = ARROW_UP.clone();

    for (let i = 0; i < sample.count; i++) {
      const px = sample.positions[i * 3];
      const py = sample.positions[i * 3 + 1];
      const pz = sample.positions[i * 3 + 2];
      const dx = sample.directions[i * 3];
      const dy = sample.directions[i * 3 + 1];
      const dz = sample.directions[i * 3 + 2];
      const mag = sample.magnitudes[i];

      const dir = new THREE.Vector3(dx, dy, dz).normalize();
      q.setFromUnitVectors(up, dir);

      const t = mag / maxMag;
      const s = arrowScale * (0.3 + t * 0.7);
      const color = colorForScheme(colorScheme, t);

      const m = new THREE.Matrix4();
      m.compose(
        new THREE.Vector3(px, py, pz),
        q,
        new THREE.Vector3(s, s, s)
      );

      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color);
    }

    mesh.count = sample.count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [sample, arrowScale, colorScheme, colorVersion]);

  if (sample.count === 0) return null;

  return (
    <instancedMesh
      ref={instancedRef}
      args={[arrowGeo, undefined, sample.count]}
      count={sample.count}
      frustumCulled={false}
    >
      <meshPhongMaterial vertexColors />
    </instancedMesh>
  );
}
