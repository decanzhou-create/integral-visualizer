import { evaluate } from 'mathjs';
import type { CartesianTripleBounds } from './types';
import { evaluateBound, isExpression } from './bound-eval';

export function hasCartesianVariableBounds(bounds: CartesianTripleBounds): boolean {
  return isExpression(bounds.yMin) || isExpression(bounds.yMax)
    || isExpression(bounds.zMin) || isExpression(bounds.zMax);
}

export function sampleCartesianTripleVolume(
  expr: string,
  bounds: CartesianTripleBounds,
  resolution: number
) {
  const xMin = evaluateBound(bounds.xMin);
  const xMax = evaluateBound(bounds.xMax);
  const stepX = (xMax - xMin) / resolution;

  const xs: number[] = [];
  const ysByX: number[][] = [];
  const zsByXY: number[][][] = [];
  const values: number[][][] = [];

  for (let i = 0; i <= resolution; i++) {
    const x = xMin + i * stepX;
    xs.push(x);

    const yMin = evaluateBound(bounds.yMin, { x });
    const yMax = evaluateBound(bounds.yMax, { x });
    const stepY = (yMax - yMin) / resolution;

    const ysRow: number[] = [];
    const zsPlane: number[][] = [];
    const valPlane: number[][] = [];

    for (let j = 0; j <= resolution; j++) {
      const y = yMin + j * stepY;
      ysRow.push(y);

      const zMin = evaluateBound(bounds.zMin, { x, y });
      const zMax = evaluateBound(bounds.zMax, { x, y });
      const stepZ = (zMax - zMin) / resolution;

      const zsRow: number[] = [];
      const valRow: number[] = [];

      for (let k = 0; k <= resolution; k++) {
        const z = zMin + k * stepZ;
        zsRow.push(z);
        try {
          const val = evaluate(expr, { x, y, z, X: x, Y: y, Z: z });
          valRow.push(isFinite(val) ? val : 0);
        } catch {
          valRow.push(0);
        }
      }
      zsPlane.push(zsRow);
      valPlane.push(valRow);
    }
    ysByX.push(ysRow);
    zsByXY.push(zsPlane);
    values.push(valPlane);
  }

  return { xs, ysByX, zsByXY, values };
}

export function cartesianTripleRiemannSum(
  expr: string,
  bounds: CartesianTripleBounds,
  resolution: number
): number {
  const xMin = evaluateBound(bounds.xMin);
  const xMax = evaluateBound(bounds.xMax);
  const stepX = (xMax - xMin) / resolution;

  let sum = 0;
  for (let i = 0; i < resolution; i++) {
    const x = xMin + (i + 0.5) * stepX;

    const yMin = evaluateBound(bounds.yMin, { x });
    const yMax = evaluateBound(bounds.yMax, { x });
    const stepY = (yMax - yMin) / resolution;

    for (let j = 0; j < resolution; j++) {
      const y = yMin + (j + 0.5) * stepY;

      const zMin = evaluateBound(bounds.zMin, { x, y });
      const zMax = evaluateBound(bounds.zMax, { x, y });
      const stepZ = (zMax - zMin) / resolution;

      for (let k = 0; k < resolution; k++) {
        const z = zMin + (k + 0.5) * stepZ;
        try {
          const val = evaluate(expr, { x, y, z, X: x, Y: y, Z: z });
          if (isFinite(val)) {
            sum += val * stepX * stepY * stepZ;
          }
        } catch { /* skip */ }
      }
    }
  }
  return sum;
}

export function getCartesianTripleRange(
  expr: string,
  bounds: CartesianTripleBounds
) {
  const samples = 15;
  const xMin = evaluateBound(bounds.xMin);
  const xMax = evaluateBound(bounds.xMax);
  const stepX = (xMax - xMin) / samples;

  let vMin = Infinity, vMax = -Infinity;
  for (let i = 0; i <= samples; i++) {
    const x = xMin + i * stepX;
    const yMin = evaluateBound(bounds.yMin, { x });
    const yMax = evaluateBound(bounds.yMax, { x });
    const stepY = (yMax - yMin) / samples;

    for (let j = 0; j <= samples; j++) {
      const y = yMin + j * stepY;
      const zMin = evaluateBound(bounds.zMin, { x, y });
      const zMax = evaluateBound(bounds.zMax, { x, y });
      const stepZ = (zMax - zMin) / Math.floor(samples / 2);

      for (let k = 0; k <= Math.floor(samples / 2); k++) {
        const z = zMin + k * stepZ;
        try {
          const val = evaluate(expr, { x, y, z, X: x, Y: y, Z: z });
          if (isFinite(val)) {
            vMin = Math.min(vMin, val);
            vMax = Math.max(vMax, val);
          }
        } catch { /* skip */ }
      }
    }
  }

  return { zMin: isFinite(vMin) ? vMin : 0, zMax: isFinite(vMax) ? vMax : 1 };
}
