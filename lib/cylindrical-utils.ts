import { evaluate } from 'mathjs';
import type { CylindricalBounds } from './types';
import { evaluateBound } from './bound-eval';
import { preprocessExpression } from './expr-preprocess';

export function cylindricalToCartesian(r: number, theta: number, z: number): [number, number, number] {
  return [r * Math.cos(theta), r * Math.sin(theta), z];
}

export function getCylindricalThetaRange(bounds: CylindricalBounds): [number, number] {
  const tMin = bounds.thetaUnit === 'deg' ? (bounds.thetaMin * Math.PI) / 180 : bounds.thetaMin;
  const tMax = bounds.thetaUnit === 'deg' ? (bounds.thetaMax * Math.PI) / 180 : bounds.thetaMax;
  return [tMin, tMax];
}

export function sampleCylindricalVolume(
  expr: string,
  bounds: CylindricalBounds,
  resolution: number
) {
  const rMin = evaluateBound(bounds.rMin); const rMax = evaluateBound(bounds.rMax);
  const [tMin, tMax] = getCylindricalThetaRange(bounds);
  const zMin = evaluateBound(bounds.zMin); const zMax = evaluateBound(bounds.zMax);

  const rs: number[] = [];
  const thetas: number[] = [];
  const zs_arr: number[] = [];
  const values: number[][][] = [];

  const stepR = (rMax - rMin) / resolution;
  const stepT = (tMax - tMin) / resolution;
  const stepZ = (zMax - zMin) / Math.max(1, Math.floor(resolution / 3));

  const zRes = Math.max(1, Math.floor(resolution / 3)) + 1;

  for (let i = 0; i <= resolution; i++) rs.push(rMin + i * stepR);
  for (let j = 0; j <= resolution; j++) thetas.push(tMin + j * stepT);
  for (let k = 0; k < zRes; k++) zs_arr.push(zMin + k * stepZ);

  for (let i = 0; i <= resolution; i++) {
    const plane: number[][] = [];
    for (let j = 0; j <= resolution; j++) {
      const row: number[] = [];
      for (let k = 0; k < zRes; k++) {
        const [x, y, z] = cylindricalToCartesian(rs[i], thetas[j], zs_arr[k]);
        try {
          const val = evaluate(preprocessExpression(expr), { r: rs[i], theta: thetas[j], z: zs_arr[k], x, y, X: x, Y: y, Z: z });
          row.push(isFinite(val) ? val : 0);
        } catch {
          row.push(0);
        }
      }
      plane.push(row);
    }
    values.push(plane);
  }

  return { rs, thetas, zs: zs_arr, values };
}

export function getCylindricalRange(expr: string, bounds: CylindricalBounds) {
  const rMin = evaluateBound(bounds.rMin); const rMax = evaluateBound(bounds.rMax);
  const [tMin, tMax] = getCylindricalThetaRange(bounds);
  const zMin = evaluateBound(bounds.zMin); const zMax = evaluateBound(bounds.zMax);
  const samples = 15;

  let vMin = Infinity, vMax = -Infinity;
  for (let i = 0; i <= samples; i++) {
    for (let j = 0; j <= samples; j++) {
      for (let k = 0; k <= Math.floor(samples / 2); k++) {
        const r = rMin + (i / samples) * (rMax - rMin);
        const theta = tMin + (j / samples) * (tMax - tMin);
        const z = zMin + (k / Math.floor(samples / 2)) * (zMax - zMin);
        const [x, y] = cylindricalToCartesian(r, theta, z);
        try {
          const val = evaluate(preprocessExpression(expr), { r, theta, z, x, y, X: x, Y: y, Z: z });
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

export function cylindricalRiemannSum(
  expr: string,
  bounds: CylindricalBounds,
  resolution: number
): number {
  const rMin = evaluateBound(bounds.rMin); const rMax = evaluateBound(bounds.rMax);
  const [tMin, tMax] = getCylindricalThetaRange(bounds);
  const zMin = evaluateBound(bounds.zMin); const zMax = evaluateBound(bounds.zMax);

  const zRes = Math.max(4, Math.floor(resolution / 3));
  const stepR = (rMax - rMin) / resolution;
  const stepT = (tMax - tMin) / resolution;
  const stepZ = (zMax - zMin) / zRes;

  let sum = 0;
  for (let i = 0; i < resolution; i++) {
    const r = rMin + (i + 0.5) * stepR;
    for (let j = 0; j < resolution; j++) {
      const theta = tMin + (j + 0.5) * stepT;
      for (let k = 0; k < zRes; k++) {
        const z = zMin + (k + 0.5) * stepZ;
        const [x, y] = cylindricalToCartesian(r, theta, z);
        try {
          const val = evaluate(preprocessExpression(expr), { r, theta, z, x, y, X: x, Y: y, Z: z });
          if (isFinite(val)) sum += val * r * stepR * stepT * stepZ;
        } catch { /* skip */ }
      }
    }
  }
  return sum;
}
