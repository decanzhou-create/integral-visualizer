'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { getCylindricalThetaRange } from '@/lib/cylindrical-utils';
import { getSphericalThetaRange, getSphericalPhiRange, sphericalToCartesian } from '@/lib/spherical-utils';
import { evaluateBound } from '@/lib/bound-eval';

function CartesianVolume() {
  const { bounds, zBounds } = useStore();
  const { xMin, xMax, yMin, yMax } = bounds;
  const { zMin, zMax } = zBounds;

  const boxGeo = useMemo(() => {
    const w = xMax - xMin;
    const h = zMax - zMin;
    const d = yMax - yMin;
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.translate((xMin + xMax) / 2, (zMin + zMax) / 2, (yMin + yMax) / 2);
    return geo;
  }, [xMin, xMax, yMin, yMax, zMin, zMax]);

  const edgeVerts = useMemo(() => {
    const v: number[] = [];
    const x = [xMin, xMax];
    const z = [zMin, zMax];
    const y = [yMin, yMax];
    for (const xi of x)
      for (const zj of z)
        v.push(xi, zj, yMin, xi, zj, yMax);
    for (const xi of x)
      for (const yk of y)
        v.push(xi, zMin, yk, xi, zMax, yk);
    for (const zj of z)
      for (const yk of y)
        v.push(xMin, zj, yk, xMax, zj, yk);
    return new Float32Array(v);
  }, [xMin, xMax, yMin, yMax, zMin, zMax]);

  return (
    <group>
      <mesh geometry={boxGeo}>
        <meshPhongMaterial color="#8b5cf6" side={THREE.DoubleSide} transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[edgeVerts, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#a78bfa" transparent opacity={0.6} />
      </lineSegments>
      {[
        [xMin, yMin], [xMax, yMin], [xMax, yMax], [xMin, yMax],
      ].map(([cx, cy]) => (
        <line key={`${cx}-${cy}`}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[new Float32Array([cx, zMin, cy, cx, zMax, cy]), 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#c4b5fd" />
        </line>
      ))}
    </group>
  );
}

function CylindricalVolume() {
  const cylindricalBounds = useStore((s) => s.cylindricalBounds);
  const rMin = evaluateBound(cylindricalBounds.rMin);
  const rMax = evaluateBound(cylindricalBounds.rMax);
  const zMin = evaluateBound(cylindricalBounds.zMin);
  const zMax = evaluateBound(cylindricalBounds.zMax);
  const [tMin, tMax] = getCylindricalThetaRange(cylindricalBounds);

  const { shellGeo, edgeVerts } = useMemo(() => {
    // Outer cylindrical shell
    const segs = 64;
    const topVerts: number[] = [];
    const botVerts: number[] = [];
    const edgeVerts: number[] = [];

    // Points on outer boundary
    for (let i = 0; i <= segs; i++) {
      const t = tMin + (i / segs) * (tMax - tMin);
      const ox = rMax * Math.cos(t), oy = rMax * Math.sin(t);
      topVerts.push(ox, zMax, oy);
      botVerts.push(ox, zMin, oy);
    }

    // Vertical edges at corners
    for (let i = 0; i <= segs; i += 8) {
      const t = tMin + (i / segs) * (tMax - tMin);
      const ox = rMax * Math.cos(t), oy = rMax * Math.sin(t);
      edgeVerts.push(ox, zMin, oy, ox, zMax, oy);
      if (rMin > 0.001) {
        const ix = rMin * Math.cos(t), iy = rMin * Math.sin(t);
        edgeVerts.push(ix, zMin, iy, ix, zMax, iy);
      }
    }

    // Create thick ring shapes for top/bottom
    const createRingShape = (r1: number, r2: number) => {
      const shape = new THREE.Shape();
      shape.moveTo(r1 * Math.cos(tMin), r1 * Math.sin(tMin));
      for (let i = 0; i <= segs; i++) {
        const t = tMin + (i / segs) * (tMax - tMin);
        shape.lineTo(r2 * Math.cos(t), r2 * Math.sin(t));
      }
      for (let i = segs; i >= 0; i--) {
        const t = tMin + (i / segs) * (tMax - tMin);
        shape.lineTo(r1 * Math.cos(t), r1 * Math.sin(t));
      }
      shape.closePath();
      return shape;
    };

    const topShape = createRingShape(rMin, rMax);
    const topGeo = new THREE.ShapeGeometry(topShape);
    topGeo.rotateX(-Math.PI / 2);
    topGeo.translate(0, zMax, 0);

    const botGeo = new THREE.ShapeGeometry(createRingShape(rMin, rMax));
    botGeo.rotateX(-Math.PI / 2);
    botGeo.translate(0, zMin, 0);

    // Merge for shell
    const mergedGeo = new THREE.BufferGeometry();
    const topPos = topGeo.attributes.position;
    const botPos = botGeo.attributes.position;
    const allVerts = new Float32Array(topPos.count * 3 + botPos.count * 3);
    allVerts.set(new Float32Array(topPos.array.buffer, topPos.array.byteOffset, topPos.count * 3), 0);
    allVerts.set(new Float32Array(botPos.array.buffer, botPos.array.byteOffset, botPos.count * 3), topPos.count * 3);
    mergedGeo.setAttribute('position', new THREE.BufferAttribute(allVerts, 3));
    mergedGeo.computeVertexNormals();

    return { shellGeo: mergedGeo, edgeVerts };
  }, [rMin, rMax, tMin, tMax, zMin, zMax]);

  return (
    <group>
      <mesh geometry={shellGeo}>
        <meshPhongMaterial color="#8b5cf6" side={THREE.DoubleSide} transparent opacity={0.22} depthWrite={false} />
      </mesh>
      {/* Outer shell outline */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(edgeVerts), 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#a78bfa" transparent opacity={0.6} />
      </lineSegments>
    </group>
  );
}

function SphericalVolume() {
  const sphericalBounds = useStore((s) => s.sphericalBounds);
  const rhoMin = evaluateBound(sphericalBounds.rhoMin);
  const rhoMax = evaluateBound(sphericalBounds.rhoMax);
  const [tMin, tMax] = getSphericalThetaRange(sphericalBounds);
  const [pMin, pMax] = getSphericalPhiRange(sphericalBounds);

  const { outerLines, innerLines } = useMemo(() => {
    const segs = 48;
    const ol: number[] = [];
    const il: number[] = [];

    // Outer sphere parallels + meridians
    for (let pi = 0; pi <= 8; pi++) {
      const phi = pMin + (pi / 8) * (pMax - pMin);
      for (let i = 0; i <= segs; i++) {
        const t = tMin + (i / segs) * (tMax - tMin);
        const [x, y, z] = sphericalToCartesian(rhoMax, t, phi);
        ol.push(x, z, y);
      }
    }
    // Meridians
    for (let ti = 0; ti <= 8; ti++) {
      const theta = tMin + (ti / 8) * (tMax - tMin);
      for (let i = 0; i <= segs / 2; i++) {
        const phi = pMin + (i / (segs / 2)) * (pMax - pMin);
        const [x, y, z] = sphericalToCartesian(rhoMax, theta, phi);
        ol.push(x, z, y);
      }
    }

    // Inner sphere (if rhoMin > 0)
    if (rhoMin > 0.001) {
      for (let pi = 0; pi <= 6; pi++) {
        const phi = pMin + (pi / 6) * (pMax - pMin);
        for (let i = 0; i <= segs; i++) {
          const t = tMin + (i / segs) * (tMax - tMin);
          const [x, y, z] = sphericalToCartesian(rhoMin, t, phi);
          il.push(x, z, y);
        }
      }
    }

    return { outerLines: new Float32Array(ol), innerLines: new Float32Array(il) };
  }, [rhoMin, rhoMax, tMin, tMax, pMin, pMax]);

  return (
    <group>
      {/* Outer sphere wireframe */}
      {outerLines.length > 0 && (
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[outerLines, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#a78bfa" transparent opacity={0.5} />
        </lineSegments>
      )}
      {/* Inner sphere wireframe */}
      {innerLines.length > 0 && (
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[innerLines, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#7c6ba0" transparent opacity={0.3} />
        </lineSegments>
      )}
      {/* Semi-transparent spherical shell */}
      {rhoMin < 0.001 && (
        <mesh>
          <sphereGeometry args={[rhoMax, 32, 32, tMin, tMax - tMin, pMin, pMax - pMin]} />
          <meshPhongMaterial color="#8b5cf6" side={THREE.DoubleSide} transparent opacity={0.15} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

export default function TripleVolume() {
  const coordinateSystem = useStore((s) => s.coordinateSystem);

  if (coordinateSystem === 'cylindrical') return <CylindricalVolume />;
  if (coordinateSystem === 'spherical') return <SphericalVolume />;
  return <CartesianVolume />;
}
