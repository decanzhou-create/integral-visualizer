import { parse } from 'mathjs';
import type { MathNode } from 'mathjs';
import { preprocessExpression } from './expr-preprocess';

let compiledExpr: MathNode | null = null;
let lastExpr = '';

function getCompiled(expr: string) {
  const processed = preprocessExpression(expr);
  if (processed !== lastExpr || !compiledExpr) {
    compiledExpr = parse(processed);
    lastExpr = processed;
  }
  return compiledExpr;
}

export function evalFunc(expr: string, x: number, y: number, z?: number): number {
  try {
    const node = getCompiled(expr);
    return node.evaluate({ x, y, z: z ?? 0, X: x, Y: y, Z: z ?? 0 });
  } catch {
    return 0;
  }
}

export function evalFuncOrNull(expr: string, x: number, y: number, z?: number): number | null {
  try {
    const node = getCompiled(expr);
    const val = node.evaluate({ x, y, z: z ?? 0, X: x, Y: y, Z: z ?? 0 });
    if (typeof val !== 'number' || !isFinite(val)) return null;
    return val;
  } catch {
    return null;
  }
}

export function sampleSurface(
  expr: string,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  resolution: number
): { xs: number[]; ys: number[]; zs: number[][] } {
  const xs: number[] = [];
  const ys: number[] = [];
  const stepX = (xMax - xMin) / (resolution - 1);
  const stepY = (yMax - yMin) / (resolution - 1);

  for (let i = 0; i < resolution; i++) {
    xs.push(xMin + i * stepX);
    ys.push(yMin + i * stepY);
  }

  const zs: number[][] = [];
  for (let i = 0; i < resolution; i++) {
    const row: number[] = [];
    for (let j = 0; j < resolution; j++) {
      row.push(evalFunc(expr, xs[i], ys[j]));
    }
    zs.push(row);
  }

  return { xs, ys, zs };
}

export function getZRange(
  expr: string,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number
): { zMin: number; zMax: number } {
  const coarse = sampleSurface(expr, xMin, xMax, yMin, yMax, 20);
  let zMin = Infinity;
  let zMax = -Infinity;
  for (const row of coarse.zs) {
    for (const z of row) {
      if (isFinite(z)) {
        zMin = Math.min(zMin, z);
        zMax = Math.max(zMax, z);
      }
    }
  }
  if (!isFinite(zMin)) zMin = 0;
  if (!isFinite(zMax)) zMax = 1;
  return { zMin, zMax };
}
