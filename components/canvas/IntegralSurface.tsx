'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '@/lib/store';
import { sampleSurface, getZRange } from '@/lib/evaluate';
import { samplePolarSurface, getPolarZRange, getThetaRange } from '@/lib/polar-utils';
import { colorForScheme } from '@/lib/colors';

export default function IntegralSurface() {
  const { funcExpr, bounds, resolution, colorScheme, coordinateSystem, polarBounds, colorVersion } = useStore();
  const domainConstraint = useStore((s) => s.domainConstraint);
  const integralType = useStore((s) => s.integralType);

  const { surfaceGeo, edgeLines, wallsGeo, bottomGeo, domainBorder } =
    useMemo(() => {
      const range = coordinateSystem === 'polar'
        ? getPolarZRange(funcExpr, polarBounds)
        : getZRange(funcExpr, bounds.xMin, bounds.xMax, bounds.yMin, bounds.yMax);
      const zRng = range.zMax - range.zMin || 1;

      if (coordinateSystem === 'polar') {
        const { rs, thetas, zs } = samplePolarSurface(funcExpr, polarBounds, resolution);
        const [tMin, tMax] = getThetaRange(polarBounds);
        const { rMin, rMax } = polarBounds;

        // Surface geometry
        const verts: number[] = [];
        const colors: number[] = [];
        const indices: number[] = [];

        for (let i = 0; i < resolution; i++) {
          for (let j = 0; j < resolution; j++) {
            const r = rs[i], theta = thetas[j];
            const yVal = zs[i][j];
            verts.push(r * Math.cos(theta), yVal, r * Math.sin(theta));
            const t = (yVal - range.zMin) / zRng;
            const c = colorForScheme(colorScheme, t);
            colors.push(c.r, c.g, c.b);
          }
        }

        for (let i = 0; i < resolution - 1; i++) {
          for (let j = 0; j < resolution - 1; j++) {
            const a = i * resolution + j;
            const b = a + 1;
            const c = a + resolution;
            const d = c + 1;
            indices.push(a, b, d, a, d, c);
          }
        }

        const surfaceGeo = new THREE.BufferGeometry();
        surfaceGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        surfaceGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        surfaceGeo.setIndex(indices);
        surfaceGeo.computeVertexNormals();

        // Edge lines
        const edgeVerts: number[] = [];
        for (let i = 0; i < resolution; i++) {
          for (let j = 0; j < resolution; j++) {
            const r = rs[i], theta = thetas[j];
            edgeVerts.push(r * Math.cos(theta), zs[i][j] + 0.005, r * Math.sin(theta));
          }
        }

        // Walls: rMin, rMax + thetaMin, thetaMax
        const wallVerts: number[] = [];
        const wallColors: number[] = [];
        const wallIndices: number[] = [];
        const addWall = (
          x1: number, z1: number, y1: number,
          x2: number, z2: number, y2: number,
          f1: number, f2: number
        ) => {
          const base = wallVerts.length / 3;
          wallVerts.push(x1, f1, y1, x2, f2, y2, x2, 0, y2, x1, 0, y1);
          const c1 = colorForScheme(colorScheme, (f1 - range.zMin) / zRng);
          const c2 = colorForScheme(colorScheme, (f2 - range.zMin) / zRng);
          wallColors.push(c1.r, c1.g, c1.b, c2.r, c2.g, c2.b, 0.85, 0.85, 0.9, 0.85, 0.85, 0.9);
          wallIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        };

        const res = resolution - 1;
        // r = rMin wall
        for (let j = 0; j < res; j++) {
          const t1 = thetas[j], t2 = thetas[j + 1];
          addWall(
            rMin * Math.cos(t1), zs[0][j], rMin * Math.sin(t1),
            rMin * Math.cos(t2), zs[0][j + 1], rMin * Math.sin(t2),
            zs[0][j], zs[0][j + 1]
          );
        }
        // r = rMax wall
        for (let j = 0; j < res; j++) {
          const t1 = thetas[j], t2 = thetas[j + 1];
          addWall(
            rMax * Math.cos(t1), zs[res][j], rMax * Math.sin(t1),
            rMax * Math.cos(t2), zs[res][j + 1], rMax * Math.sin(t2),
            zs[res][j], zs[res][j + 1]
          );
        }
        // theta = thetaMin wall
        for (let i = 0; i < res; i++) {
          const r1 = rs[i], r2 = rs[i + 1];
          addWall(
            r1 * Math.cos(tMin), zs[i][0], r1 * Math.sin(tMin),
            r2 * Math.cos(tMin), zs[i + 1][0], r2 * Math.sin(tMin),
            zs[i][0], zs[i + 1][0]
          );
        }
        // theta = thetaMax wall
        for (let i = 0; i < res; i++) {
          const r1 = rs[i], r2 = rs[i + 1];
          addWall(
            r1 * Math.cos(tMax), zs[i][res], r1 * Math.sin(tMax),
            r2 * Math.cos(tMax), zs[i + 1][res], r2 * Math.sin(tMax),
            zs[i][res], zs[i + 1][res]
          );
        }

        const wallsGeo = new THREE.BufferGeometry();
        wallsGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallVerts, 3));
        wallsGeo.setAttribute('color', new THREE.Float32BufferAttribute(wallColors, 3));
        wallsGeo.setIndex(wallIndices);
        wallsGeo.computeVertexNormals();

        // Bottom: annular sector shape
        const bottomShape = new THREE.Shape();
        const arcSegs = 64;
        bottomShape.moveTo(rMin * Math.cos(tMin), rMin * Math.sin(tMin));
        for (let k = 0; k <= arcSegs; k++) {
          const t = tMin + (k / arcSegs) * (tMax - tMin);
          bottomShape.lineTo(rMin * Math.cos(t), rMin * Math.sin(t));
        }
        for (let k = arcSegs; k >= 0; k--) {
          const t = tMin + (k / arcSegs) * (tMax - tMin);
          bottomShape.lineTo(rMax * Math.cos(t), rMax * Math.sin(t));
        }
        bottomShape.closePath();

        const bottomGeo = new THREE.ShapeGeometry(bottomShape);
        bottomGeo.rotateX(-Math.PI / 2);

        // Domain border
        const borderVerts: number[] = [];
        const borderSegs = 80;
        for (let k = 0; k <= borderSegs; k++) {
          const t = tMin + (k / borderSegs) * (tMax - tMin);
          borderVerts.push(rMin * Math.cos(t), 0.005, rMin * Math.sin(t));
        }
        for (let k = 0; k <= borderSegs; k++) {
          const t = tMin + (k / borderSegs) * (tMax - tMin);
          borderVerts.push(rMax * Math.cos(t), 0.005, rMax * Math.sin(t));
        }
        const domainBorder = new Float32Array(borderVerts);

        return { surfaceGeo, edgeLines: edgeVerts, wallsGeo, bottomGeo, domainBorder };
      }

      // ── Cartesian path ──
      const { xMin, xMax, yMin, yMax } = bounds;
      const { xs, ys, zs } = sampleSurface(funcExpr, xMin, xMax, yMin, yMax, resolution);

      const verts: number[] = [];
      const colors: number[] = [];
      const indices: number[] = [];

      for (let i = 0; i < resolution; i++) {
        for (let j = 0; j < resolution; j++) {
          const yVal = zs[i][j];
          verts.push(xs[i], yVal, ys[j]);
          const t = (yVal - range.zMin) / zRng;
          const c = colorForScheme(colorScheme, t);
          colors.push(c.r, c.g, c.b);
        }
      }

      for (let i = 0; i < resolution - 1; i++) {
        for (let j = 0; j < resolution - 1; j++) {
          const a = i * resolution + j;
          const b = a + 1;
          const c = a + resolution;
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }

      const surfaceGeo = new THREE.BufferGeometry();
      surfaceGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      surfaceGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      surfaceGeo.setIndex(indices);
      surfaceGeo.computeVertexNormals();

      const edgeVerts: number[] = [];
      for (let i = 0; i < resolution; i++) {
        for (let j = 0; j < resolution; j++) {
          edgeVerts.push(xs[i], zs[i][j] + 0.005, ys[j]);
        }
      }

      const wallVerts: number[] = [];
      const wallColors: number[] = [];
      const wallIndices: number[] = [];

      function addWallQuad(
        x1: number, z1: number, y1: number,
        x2: number, z2: number, y2: number,
        f1: number, f2: number
      ) {
        const base = wallVerts.length / 3;
        wallVerts.push(x1, f1, y1, x2, f2, y2, x2, 0, y2, x1, 0, y1);
        const c1 = colorForScheme(colorScheme, (f1 - range.zMin) / zRng);
        const c2 = colorForScheme(colorScheme, (f2 - range.zMin) / zRng);
        wallColors.push(c1.r, c1.g, c1.b, c2.r, c2.g, c2.b, 0.85, 0.85, 0.9, 0.85, 0.85, 0.9);
        wallIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }

      const res = resolution - 1;
      for (let j = 0; j < res; j++) {
        addWallQuad(xMin, zs[0][j], ys[j], xMin, zs[0][j + 1], ys[j + 1], zs[0][j], zs[0][j + 1]);
      }
      for (let j = 0; j < res; j++) {
        addWallQuad(xMax, zs[res][j], ys[j], xMax, zs[res][j + 1], ys[j + 1], zs[res][j], zs[res][j + 1]);
      }
      for (let i = 0; i < res; i++) {
        addWallQuad(xs[i], zs[i][0], yMin, xs[i + 1], zs[i + 1][0], yMin, zs[i][0], zs[i + 1][0]);
      }
      for (let i = 0; i < res; i++) {
        addWallQuad(xs[i], zs[i][res], yMax, xs[i + 1], zs[i + 1][res], yMax, zs[i][res], zs[i + 1][res]);
      }

      const wallsGeo = new THREE.BufferGeometry();
      wallsGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallVerts, 3));
      wallsGeo.setAttribute('color', new THREE.Float32BufferAttribute(wallColors, 3));
      wallsGeo.setIndex(wallIndices);
      wallsGeo.computeVertexNormals();

      const bottomGeo = new THREE.PlaneGeometry(xMax - xMin, yMax - yMin);
      bottomGeo.rotateX(-Math.PI / 2);
      bottomGeo.translate((xMin + xMax) / 2, 0, (yMin + yMax) / 2);

      const domainBorder = new Float32Array([
        xMin, 0, yMin, xMax, 0, yMin,
        xMax, 0, yMin, xMax, 0, yMax,
        xMax, 0, yMax, xMin, 0, yMax,
        xMin, 0, yMax, xMin, 0, yMin,
      ]);

      return { surfaceGeo, edgeLines: edgeVerts, wallsGeo, bottomGeo, domainBorder };
    }, [funcExpr, bounds, resolution, colorScheme, coordinateSystem, polarBounds, colorVersion]);

  return (
    <group>
      {/* Surface with vertex colors */}
      <mesh geometry={surfaceGeo}>
        <meshPhongMaterial
          vertexColors
          side={THREE.DoubleSide}
          transparent
          opacity={0.82}
          specular={0x111111}
          shininess={30}
        />
      </mesh>

      {/* Wireframe overlay */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(edgeLines), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#555" transparent opacity={0.15} />
      </lineSegments>

      {/* Side walls */}
      <mesh geometry={wallsGeo}>
        <meshPhongMaterial
          vertexColors
          side={THREE.DoubleSide}
          transparent
          opacity={0.5}
          depthWrite={false}
        />
      </mesh>

      {/* Bottom projection — hidden when domain constraint is active */}
      {!(domainConstraint && integralType === 'double') && (
        <mesh geometry={bottomGeo} position={[0, 0, 0]}>
          <meshBasicMaterial
            color="#c9b1db"
            side={THREE.DoubleSide}
            transparent
            opacity={0.3}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Integration domain border — hidden when domain constraint is active */}
      {!(domainConstraint && integralType === 'double') && (
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[domainBorder, 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#8b5cf6" linewidth={1} />
        </lineSegments>
      )}
    </group>
  );
}
