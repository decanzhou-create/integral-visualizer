import { evaluate } from 'mathjs';
import type { SphericalBounds } from './types';
import { evaluateBound, isExpression } from './bound-eval';
import { preprocessExpression } from './expr-preprocess';

export function sphericalToCartesian(rho: number, theta: number, phi: number): [number, number, number] {
  return [
    rho * Math.sin(phi) * Math.cos(theta),
    rho * Math.sin(phi) * Math.sin(theta),
    rho * Math.cos(phi),
  ];
}

export function getSphericalThetaRange(bounds: SphericalBounds): [number, number] {
  const tMin = bounds.thetaUnit === 'deg'
    ? (evaluateBound(bounds.thetaMin) * Math.PI) / 180
    : evaluateBound(bounds.thetaMin);
  const tMax = bounds.thetaUnit === 'deg'
    ? (evaluateBound(bounds.thetaMax) * Math.PI) / 180
    : evaluateBound(bounds.thetaMax);
  return [tMin, tMax];
}

export function getSphericalPhiRange(bounds: SphericalBounds): [number, number] {
  const pMin = bounds.phiUnit === 'deg'
    ? (evaluateBound(bounds.phiMin) * Math.PI) / 180
    : evaluateBound(bounds.phiMin);
  const pMax = bounds.phiUnit === 'deg'
    ? (evaluateBound(bounds.phiMax) * Math.PI) / 180
    : evaluateBound(bounds.phiMax);
  return [pMin, pMax];
}

export function hasSphericalVariableBounds(bounds: SphericalBounds): boolean {
  return isExpression(bounds.rhoMin) || isExpression(bounds.rhoMax)
    || isExpression(bounds.thetaMin) || isExpression(bounds.thetaMax)
    || isExpression(bounds.phiMin) || isExpression(bounds.phiMax);
}

// Constant-bound sampling (original loop order: rho outer, theta middle, phi inner)
export function sampleSphericalVolume(
  expr: string,
  bounds: SphericalBounds,
  resolution: number
) {
  const rhoMin = evaluateBound(bounds.rhoMin);
  const rhoMax = evaluateBound(bounds.rhoMax);
  const [tMin, tMax] = getSphericalThetaRange(bounds);
  const [pMin, pMax] = getSphericalPhiRange(bounds);

  const rhos: number[] = [];
  const thetas: number[] = [];
  const phis: number[] = [];
  const values: number[][][] = [];

  const stepRho = (rhoMax - rhoMin) / resolution;
  const stepT = (tMax - tMin) / resolution;
  const stepP = (pMax - pMin) / resolution;

  for (let i = 0; i <= resolution; i++) rhos.push(rhoMin + i * stepRho);
  for (let j = 0; j <= resolution; j++) thetas.push(tMin + j * stepT);
  for (let k = 0; k <= resolution; k++) phis.push(pMin + k * stepP);

  for (let i = 0; i <= resolution; i++) {
    const plane: number[][] = [];
    for (let j = 0; j <= resolution; j++) {
      const row: number[] = [];
      for (let k = 0; k <= resolution; k++) {
        const [x, y, z] = sphericalToCartesian(rhos[i], thetas[j], phis[k]);
        try {
          const val = evaluate(preprocessExpression(expr), {
            rho: rhos[i], theta: thetas[j], phi: phis[k],
            x, y, z, X: x, Y: y, Z: z,
          });
          row.push(isFinite(val) ? val : 0);
        } catch {
          row.push(0);
        }
      }
      plane.push(row);
    }
    values.push(plane);
  }

  return { rhos, thetas, phis, values };
}

// Variable-bound sampling: phi outer, theta middle, rho inner
// Rho bounds can depend on theta/phi; theta bounds can depend on phi
export function sampleSphericalVolumeVariable(
  expr: string,
  bounds: SphericalBounds,
  resolution: number
) {
  const [pMin, pMax] = getSphericalPhiRange(bounds);

  const phis: number[] = [];
  const thetas: number[][] = [];  // thetas[j] for each phi[k]
  const rhoLayers: number[][][] = [];  // rhoLayers[k][j] = array of rho for phi[k], theta[j]
  const values: number[][][] = [];  // values[k][j][i]

  const stepP = (pMax - pMin) / resolution;

  for (let k = 0; k <= resolution; k++) {
    const phi = pMin + k * stepP;
    phis.push(phi);

    // Evaluate theta bounds (may depend on phi)
    const tMinK = evaluateBound(bounds.thetaMin, { phi });
    const tMaxK = evaluateBound(bounds.thetaMax, { phi });
    const stepT = (tMaxK - tMinK) / resolution;

    const thetaRow: number[] = [];
    const rhoPlane: number[][] = [];
    const valPlane: number[][] = [];

    for (let j = 0; j <= resolution; j++) {
      const theta = tMinK + j * stepT;
      thetaRow.push(theta);

      // Evaluate rho bounds (may depend on theta, phi)
      const rhoMinJ = evaluateBound(bounds.rhoMin, { theta, phi });
      const rhoMaxJ = evaluateBound(bounds.rhoMax, { theta, phi });
      const stepRho = (rhoMaxJ - rhoMinJ) / resolution;

      const rhoRow: number[] = [];
      const valRow: number[] = [];

      for (let i = 0; i <= resolution; i++) {
        const rho = rhoMinJ + i * stepRho;
        rhoRow.push(rho);
        const [x, y, z] = sphericalToCartesian(rho, theta, phi);
        try {
          const val = evaluate(preprocessExpression(expr), {
            rho, theta, phi, x, y, z, X: x, Y: y, Z: z,
          });
          valRow.push(isFinite(val) ? val : 0);
        } catch {
          valRow.push(0);
        }
      }
      rhoPlane.push(rhoRow);
      valPlane.push(valRow);
    }
    thetas.push(thetaRow);
    rhoLayers.push(rhoPlane);
    values.push(valPlane);
  }

  return { phis, thetas, rhoLayers, values };
}

export function getSphericalRange(expr: string, bounds: SphericalBounds) {
  const rhoMin = evaluateBound(bounds.rhoMin);
  const rhoMax = evaluateBound(bounds.rhoMax);
  const [tMin, tMax] = getSphericalThetaRange(bounds);
  const [pMin, pMax] = getSphericalPhiRange(bounds);
  const samples = 12;

  let vMin = Infinity, vMax = -Infinity;
  for (let i = 0; i <= samples; i++) {
    for (let j = 0; j <= samples; j++) {
      for (let k = 0; k <= samples; k++) {
        const rho = rhoMin + (i / samples) * (rhoMax - rhoMin);
        const theta = tMin + (j / samples) * (tMax - tMin);
        const phi = pMin + (k / samples) * (pMax - pMin);
        const [x, y, z] = sphericalToCartesian(rho, theta, phi);
        try {
          const val = evaluate(preprocessExpression(expr), { rho, theta, phi, x, y, z, X: x, Y: y, Z: z });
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

export function sphericalRiemannSum(
  expr: string,
  bounds: SphericalBounds,
  resolution: number
): number {
  // Detect if variable bounds are needed
  if (hasSphericalVariableBounds(bounds)) {
    return sphericalRiemannSumVariable(expr, bounds, resolution);
  }

  const rhoMin = evaluateBound(bounds.rhoMin);
  const rhoMax = evaluateBound(bounds.rhoMax);
  const [tMin, tMax] = getSphericalThetaRange(bounds);
  const [pMin, pMax] = getSphericalPhiRange(bounds);

  const stepRho = (rhoMax - rhoMin) / resolution;
  const stepT = (tMax - tMin) / resolution;
  const stepP = (pMax - pMin) / resolution;

  let sum = 0;
  for (let i = 0; i < resolution; i++) {
    const rho = rhoMin + (i + 0.5) * stepRho;
    for (let j = 0; j < resolution; j++) {
      const theta = tMin + (j + 0.5) * stepT;
      for (let k = 0; k < resolution; k++) {
        const phi = pMin + (k + 0.5) * stepP;
        const [x, y, z] = sphericalToCartesian(rho, theta, phi);
        try {
          const val = evaluate(preprocessExpression(expr), { rho, theta, phi, x, y, z, X: x, Y: y, Z: z });
          if (isFinite(val)) {
            sum += val * rho * rho * Math.sin(phi) * stepRho * stepT * stepP;
          }
        } catch { /* skip */ }
      }
    }
  }
  return sum;
}

function sphericalRiemannSumVariable(
  expr: string,
  bounds: SphericalBounds,
  resolution: number
): number {
  const [pMin, pMax] = getSphericalPhiRange(bounds);

  const stepP = (pMax - pMin) / resolution;
  let sum = 0;

  for (let k = 0; k < resolution; k++) {
    const phi = pMin + (k + 0.5) * stepP;
    const stepPActual = stepP;

    const tMinK = evaluateBound(bounds.thetaMin, { phi });
    const tMaxK = evaluateBound(bounds.thetaMax, { phi });
    const stepT = (tMaxK - tMinK) / resolution;

    for (let j = 0; j < resolution; j++) {
      const theta = tMinK + (j + 0.5) * stepT;

      const rhoMinJ = evaluateBound(bounds.rhoMin, { theta, phi });
      const rhoMaxJ = evaluateBound(bounds.rhoMax, { theta, phi });
      const stepRho = (rhoMaxJ - rhoMinJ) / resolution;

      for (let i = 0; i < resolution; i++) {
        const rho = rhoMinJ + (i + 0.5) * stepRho;
        const [x, y, z] = sphericalToCartesian(rho, theta, phi);
        try {
          const val = evaluate(preprocessExpression(expr), { rho, theta, phi, x, y, z, X: x, Y: y, Z: z });
          if (isFinite(val)) {
            sum += val * rho * rho * Math.sin(phi) * stepRho * stepT * stepPActual;
          }
        } catch { /* skip */ }
      }
    }
  }
  return sum;
}
