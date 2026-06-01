'use client';

import { useMemo, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { useStore } from '@/lib/store';
import { evalFunc, getZRange } from '@/lib/evaluate';
import { colorForScheme } from '@/lib/colors';

export default function RiemannPrisms() {
  const {
    funcExpr, bounds, animPlaying, animStep, animSubdivisions, animSpeed,
    selectedPrism, domainConstraint, colorScheme, colorVersion,
    setAnimStep, setAnimPlaying, setSelectedPrism,
  } = useStore();

  const phaseRef = useRef(0);
  const groupRef = useRef<THREE.Group>(null);

  // Cap rendered subdivisions for performance
  const renderN = Math.min(animSubdivisions, 50);

  const { prisms, instancedData } = useMemo(() => {
    const { xMin, xMax, yMin, yMax } = bounds;
    const n = renderN;
    const stepX = (xMax - xMin) / n;
    const stepY = (yMax - yMin) / n;
    const range = getZRange(funcExpr, xMin, xMax, yMin, yMax);
    const zRng = range.zMax - range.zMin || 1;

    const allPrisms: {
      i: number; j: number;
      cx: number; cy: number; h: number;
      box: THREE.BoxGeometry;
      pos: [number, number, number];
      color: THREE.Color;
    }[] = [];

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const cx = xMin + (i + 0.5) * stepX;
        const cy = yMin + (j + 0.5) * stepY;

        // Check domain constraint for non-rectangular regions
        if (domainConstraint) {
          const valid = evalFunc(domainConstraint, cx, cy);
          if (valid < 0) continue;
        }

        const fVal = evalFunc(funcExpr, cx, cy);
        const h = isFinite(fVal) ? fVal : 0;
        if (Math.abs(h) < 0.001) continue;

        const box = new THREE.BoxGeometry(stepX * 0.92, Math.abs(h), stepY * 0.92);
        const pos: [number, number, number] = [cx, h / 2, cy];
        const t = (h - range.zMin) / zRng;
        allPrisms.push({ i, j, cx, cy, h, box, pos, color: colorForScheme(colorScheme, t) });
      }
    }

    // Build instanced mesh data for higher counts
    let instancedData = null;
    if (n > 15 && allPrisms.length > 0) {
      const sampleBox = new THREE.BoxGeometry(stepX * 0.92, 1, stepY * 0.92);
      const matrices: number[] = [];
      const instColors: number[] = [];
      for (const p of allPrisms) {
        const m = new THREE.Matrix4();
        m.compose(
          new THREE.Vector3(...p.pos),
          new THREE.Quaternion(),
          new THREE.Vector3(1, Math.abs(p.h), 1)
        );
        const arr = m.toArray();
        for (let k = 0; k < 16; k++) matrices.push(arr[k]);
        instColors.push(p.color.r, p.color.g, p.color.b);
      }
      instancedData = {
        boxProto: sampleBox,
        matrices: new Float32Array(matrices),
        colors: new Float32Array(instColors),
        count: allPrisms.length,
      };
    }

    return { prisms: allPrisms, instancedData };
  }, [funcExpr, bounds, renderN, domainConstraint, colorScheme, colorVersion]);

  // Build instanced mesh
  const instancedMeshRef = useRef<THREE.InstancedMesh>(null);

  useMemo(() => {
    if (!instancedData || !instancedMeshRef.current) return;
    const mesh = instancedMeshRef.current;
    // Update matrices
    for (let i = 0; i < instancedData.count; i++) {
      const m = new THREE.Matrix4();
      m.fromArray(instancedData.matrices, i * 16);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new THREE.Color(
        instancedData.colors[i * 3],
        instancedData.colors[i * 3 + 1],
        instancedData.colors[i * 3 + 2]
      ));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.count = instancedData.count;
  }, [instancedData]);

  // Animation
  useFrame((_, delta) => {
    if (!animPlaying) return;
    phaseRef.current += delta * animSpeed * 3;
    const total = prisms.length;
    const vis = Math.min(Math.floor(phaseRef.current), total);
    if (vis >= total && total > 0) {
      setAnimPlaying(false);
      phaseRef.current = 0;
      setAnimStep(renderN);
    } else {
      setAnimStep(vis);
    }
  });

  const visibleCount = animPlaying
    ? Math.min(Math.floor(phaseRef.current), prisms.length)
    : (animStep > 0 ? prisms.length : 0);

  const visiblePrisms = prisms.slice(0, visibleCount);

  // Click handler for prism selection
  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    if (animPlaying) return;
    e.stopPropagation();

    const point = e.point;
    // Find closest prism center
    let bestDist = Infinity;
    let bestPrism: typeof prisms[0] | null = null;

    for (let idx = 0; idx < visiblePrisms.length; idx++) {
      const p = visiblePrisms[idx];
      const dx = point.x - p.cx;
      const dy = point.z - p.cy;
      const dist = dx * dx + dy * dy;
      if (dist < bestDist) {
        bestDist = dist;
        bestPrism = p;
      }
    }

    if (bestPrism && bestDist < 0.3) {
      if (selectedPrism && selectedPrism.i === bestPrism.i && selectedPrism.j === bestPrism.j) {
        setSelectedPrism(null);
      } else {
        setSelectedPrism({ i: bestPrism.i, j: bestPrism.j });
      }
    } else {
      setSelectedPrism(null);
    }
  }, [animPlaying, visiblePrisms, selectedPrism, setSelectedPrism]);

  if (prisms.length === 0) return null;

  return (
    <group ref={groupRef} onClick={handleClick}>
      {/* Instanced mesh fallback for high counts */}
      {instancedData && visibleCount > 30 ? (
        <instancedMesh
          ref={instancedMeshRef}
          args={[instancedData.boxProto, undefined as unknown as THREE.Material, instancedData.count]}
          count={instancedData.count}
        >
          <meshPhongMaterial
            transparent
            opacity={0.5}
            depthWrite={true}
          />
        </instancedMesh>
      ) : (
        visiblePrisms.map((p) => {
          const isSel = selectedPrism && selectedPrism.i === p.i && selectedPrism.j === p.j;
          return (
            <mesh
              key={`${p.i}-${p.j}`}
              geometry={p.box}
              position={p.pos}
            >
              <meshPhongMaterial
                color={isSel ? '#ffd700' : p.color}
                emissive={isSel ? '#ffd700' : '#000'}
                emissiveIntensity={isSel ? 0.6 : 0}
                transparent
                opacity={isSel ? 0.85 : 0.5}
                depthWrite={true}
              />
              {isSel && (
                <lineSegments>
                  <edgesGeometry args={[p.box]} />
                  <lineBasicMaterial color="#ffd700" linewidth={2} />
                </lineSegments>
              )}
            </mesh>
          );
        })
      )}
    </group>
  );
}
