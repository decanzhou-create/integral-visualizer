import { parse } from 'mathjs';
import type { MathNode } from 'mathjs';
import type { SurfaceDef } from './types';
import { evalVectorField } from './vector-eval';
import { preprocessExpression } from './expr-preprocess';

const cache = new Map<string, MathNode>();

function getCompiled(expr: string): MathNode {
  const processed = preprocessExpression(expr);
  let node = cache.get(processed);
  if (!node) {
    node = parse(processed);
    cache.set(processed, node);
  }
  return node;
}

export interface SurfacePoint {
  u: number;
  v: number;
  pos: [number, number, number];
  normal: [number, number, number];
  tangentU: [number, number, number];
  tangentV: [number, number, number];
}

export interface SurfaceSample {
  uGrid: number[];
  vGrid: number[];
  points: SurfacePoint[][];
}

export function evalParametricSurface(
  surface: SurfaceDef,
  u: number,
  v: number
): {
  pos: [number, number, number];
  normal: [number, number, number];
  tangentU: [number, number, number];
  tangentV: [number, number, number];
} {
  try {
    const vars = { u, v, U: u, V: v };
    const px = getCompiled(surface.xExpr).evaluate(vars);
    const py = getCompiled(surface.yExpr).evaluate(vars);
    const pz = getCompiled(surface.zExpr).evaluate(vars);

    const h = 0.0001;

    const varsUR = { u: u + h, v, U: u + h, V: v };
    const varsUL = { u: u - h, v, U: u - h, V: v };
    const pxu = (getCompiled(surface.xExpr).evaluate(varsUR) - getCompiled(surface.xExpr).evaluate(varsUL)) / (2 * h);
    const pyu = (getCompiled(surface.yExpr).evaluate(varsUR) - getCompiled(surface.yExpr).evaluate(varsUL)) / (2 * h);
    const pzu = (getCompiled(surface.zExpr).evaluate(varsUR) - getCompiled(surface.zExpr).evaluate(varsUL)) / (2 * h);

    const varsVR = { u, v: v + h, U: u, V: v + h };
    const varsVL = { u, v: v - h, U: u, V: v - h };
    const pxv = (getCompiled(surface.xExpr).evaluate(varsVR) - getCompiled(surface.xExpr).evaluate(varsVL)) / (2 * h);
    const pyv = (getCompiled(surface.yExpr).evaluate(varsVR) - getCompiled(surface.yExpr).evaluate(varsVL)) / (2 * h);
    const pzv = (getCompiled(surface.zExpr).evaluate(varsVR) - getCompiled(surface.zExpr).evaluate(varsVL)) / (2 * h);

    const tangentU: [number, number, number] = [pxu, pyu, pzu];
    const tangentV: [number, number, number] = [pxv, pyv, pzv];

    const nx = pyu * pzv - pzu * pyv;
    const ny = pzu * pxv - pxu * pzv;
    const nz = pxu * pyv - pyu * pxv;
    const nMag = Math.sqrt(nx * nx + ny * ny + nz * nz);
    const normal: [number, number, number] =
      nMag < 1e-9 ? [0, 0, 1] : [nx / nMag, ny / nMag, nz / nMag];

    return { pos: [px, py, pz], normal, tangentU, tangentV };
  } catch {
    return { pos: [0, 0, 0], normal: [0, 0, 1], tangentU: [1, 0, 0], tangentV: [0, 1, 0] };
  }
}

export function sampleParametricSurface(surface: SurfaceDef): SurfaceSample {
  const res = surface.resolution;
  const uGrid: number[] = [];
  const vGrid: number[] = [];
  const du = (surface.uMax - surface.uMin) / (res - 1);
  const dv = (surface.vMax - surface.vMin) / (res - 1);

  for (let i = 0; i < res; i++) {
    uGrid.push(surface.uMin + i * du);
    vGrid.push(surface.vMin + i * dv);
  }

  const points: SurfacePoint[][] = [];
  for (let i = 0; i < res; i++) {
    const row: SurfacePoint[] = [];
    for (let j = 0; j < res; j++) {
      const u = uGrid[i];
      const v = vGrid[j];
      const { pos, normal, tangentU, tangentV } = evalParametricSurface(surface, u, v);
      row.push({ u, v, pos, normal, tangentU, tangentV });
    }
    points.push(row);
  }

  return { uGrid, vGrid, points };
}

export interface FluxSegment {
  u: number;
  v: number;
  pos: [number, number, number];
  normal: [number, number, number];
  fluxDensity: number;
  areaElement: number;
  flux: number;
}

export function computeSurfaceFlux(
  components: [string, string, string],
  surface: SurfaceDef
): { totalFlux: number; segments: FluxSegment[] } {
  const res = surface.resolution;
  const du = (surface.uMax - surface.uMin) / (res - 1);
  const dv = (surface.vMax - surface.vMin) / (res - 1);

  let totalFlux = 0;
  const segments: FluxSegment[] = [];

  for (let i = 0; i < res; i++) {
    for (let j = 0; j < res; j++) {
      const u = surface.uMin + (i + 0.5) * du;
      const v = surface.vMin + (j + 0.5) * dv;
      const { pos, normal, tangentU, tangentV } = evalParametricSurface(surface, u, v);

      const [fx, fy, fz] = evalVectorField(components, pos[0], pos[1], pos[2]);
      const fluxDensity = fx * normal[0] + fy * normal[1] + fz * normal[2];

      const crossMag = Math.sqrt(
        Math.pow(tangentU[1] * tangentV[2] - tangentU[2] * tangentV[1], 2) +
        Math.pow(tangentU[2] * tangentV[0] - tangentU[0] * tangentV[2], 2) +
        Math.pow(tangentU[0] * tangentV[1] - tangentU[1] * tangentV[0], 2)
      );
      const areaElement = crossMag * du * dv;
      const flux = fluxDensity * areaElement;

      if (isFinite(flux)) {
        totalFlux += flux;
        segments.push({ u, v, pos, normal, fluxDensity, areaElement, flux });
      }
    }
  }

  return { totalFlux, segments };
}

export function computeSurfaceArea(surface: SurfaceDef): number {
  const res = Math.max(50, Math.min(100, surface.resolution * 2));
  const du = (surface.uMax - surface.uMin) / (res - 1);
  const dv = (surface.vMax - surface.vMin) / (res - 1);
  let area = 0;

  for (let i = 0; i < res; i++) {
    for (let j = 0; j < res; j++) {
      const u = surface.uMin + (i + 0.5) * du;
      const v = surface.vMin + (j + 0.5) * dv;
      const { tangentU, tangentV } = evalParametricSurface(surface, u, v);

      const crossMag = Math.sqrt(
        Math.pow(tangentU[1] * tangentV[2] - tangentU[2] * tangentV[1], 2) +
        Math.pow(tangentU[2] * tangentV[0] - tangentU[0] * tangentV[2], 2) +
        Math.pow(tangentU[0] * tangentV[1] - tangentU[1] * tangentV[0], 2)
      );
      const dA = crossMag * du * dv;
      if (isFinite(dA)) area += dA;
    }
  }

  return area;
}

export function surfaceToThree(p: [number, number, number]): [number, number, number] {
  return [p[0], p[2], p[1]];
}

export function normalToThree(n: [number, number, number]): [number, number, number] {
  return [n[0], n[2], n[1]];
}

export function getSurfaceBounds(surface: SurfaceDef): {
  xMin: number; xMax: number;
  yMin: number; yMax: number;
  zMin: number; zMax: number;
} {
  const coarse = sampleParametricSurface({ ...surface, resolution: 20 });
  let xMin = Infinity, xMax = -Infinity;
  let yMin = Infinity, yMax = -Infinity;
  let zMin = Infinity, zMax = -Infinity;

  for (const row of coarse.points) {
    for (const pt of row) {
      const [px, py, pz] = pt.pos;
      if (isFinite(px)) { xMin = Math.min(xMin, px); xMax = Math.max(xMax, px); }
      if (isFinite(py)) { yMin = Math.min(yMin, py); yMax = Math.max(yMax, py); }
      if (isFinite(pz)) { zMin = Math.min(zMin, pz); zMax = Math.max(zMax, pz); }
    }
  }

  if (!isFinite(xMin)) { xMin = -1; xMax = 1; }
  if (!isFinite(yMin)) { yMin = -1; yMax = 1; }
  if (!isFinite(zMin)) { zMin = -1; zMax = 1; }

  return { xMin, xMax, yMin, yMax, zMin, zMax };
}
