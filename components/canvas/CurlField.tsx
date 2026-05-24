'use client';

import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { curlAt } from '@/lib/vector-eval';

const ARROW_UP = new THREE.Vector3(0, 1, 0);

export default function CurlField() {
  const vectorField = useStore((s) => s.vectorField);
  const bounds = useStore((s) => s.bounds);
  const arrowScale = useStore((s) => s.arrowScale);
  const show = useStore((s) => s.showCurl);
  const instancedRef = useRef<THREE.InstancedMesh>(null);

  const { arrowGeo, samples } = useMemo(() => {
    if (!show) return { arrowGeo: null, samples: [] };

    const density = vectorField.domain === '2d' ? 12 : 8;
    const stepX = (bounds.xMax - bounds.xMin) / (density - 1);
    const stepY = (bounds.yMax - bounds.yMin) / (density - 1);

    const pts: { pos: [number, number, number]; curl: [number, number, number]; mag: number }[] = [];

    for (let i = 0; i < density; i++) {
      for (let j = 0; j < density; j++) {
        const mx = bounds.xMin + i * stepX;
        const my = bounds.yMin + j * stepY;
        const c = curlAt(vectorField.components, mx, my, 0);
        const mag = Math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2]);
        if (mag < 1e-6) continue;

        // Curl for 2D fields: points along z-axis
        // Map: math(x,y,z) → Three.js(X, z_value, Y_domain)
        // curl direction: math(cx,cy,cz) → Three.js(cx, cz, cy)
        pts.push({
          pos: [mx, 0, my],
          curl: [c[0], c[2], c[1]],
          mag,
        });
      }
    }

    const geo = new THREE.ConeGeometry(0.07, 0.3, 5, 4);
    geo.translate(0, 0.15, 0);

    return { arrowGeo: geo, samples: pts };
  }, [show, vectorField.components.join(','), bounds.xMin, bounds.xMax, bounds.yMin, bounds.yMax, vectorField.domain]);

  useEffect(() => {
    if (!instancedRef.current || samples.length === 0) return;
    const mesh = instancedRef.current;

    const maxMag = samples.reduce((a, s) => Math.max(a, s.mag), 0);
    if (maxMag === 0) return;

    const q = new THREE.Quaternion();
    const up = ARROW_UP.clone();

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const dir = new THREE.Vector3(s.curl[0], s.curl[1], s.curl[2]).normalize();
      q.setFromUnitVectors(up, dir);

      const t = s.mag / maxMag;
      const scale = arrowScale * (0.3 + t * 0.7);
      // Green-yellow-red for curl magnitude: low→green, high→red
      const color = new THREE.Color();
      color.setHSL(0.35 - t * 0.35, 1.0, 0.3 + t * 0.4);

      const m = new THREE.Matrix4();
      m.compose(
        new THREE.Vector3(s.pos[0], s.pos[1] + 0.05, s.pos[2]),
        q,
        new THREE.Vector3(scale, scale, scale)
      );

      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color);
    }

    mesh.count = samples.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [samples, arrowScale]);

  if (!show || samples.length === 0 || !arrowGeo) return null;

  return (
    <instancedMesh
      ref={instancedRef}
      args={[arrowGeo, undefined, samples.length]}
      count={samples.length}
      frustumCulled={false}
    >
      <meshPhongMaterial vertexColors />
    </instancedMesh>
  );
}
