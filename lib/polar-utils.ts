import { evalFunc } from './evaluate';

export interface PolarBounds {
  rMin: number;
  rMax: number;
  thetaMin: number;
  thetaMax: number;
  thetaUnit: 'rad' | 'deg';
}

export function polarToCartesian(r: number, theta: number): [number, number] {
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

function toRadians(theta: number, unit: 'rad' | 'deg'): number {
  return unit === 'deg' ? (theta * Math.PI) / 180 : theta;
}

export function getThetaRange(bounds: PolarBounds): [number, number] {
  return [
    toRadians(bounds.thetaMin, bounds.thetaUnit),
    toRadians(bounds.thetaMax, bounds.thetaUnit),
  ];
}

export function samplePolarSurface(
  expr: string,
  bounds: PolarBounds,
  resolution: number
): {
  rs: number[];
  thetas: number[];
  zs: number[][];
  withJacobian: number[][];
} {
  const { rMin, rMax } = bounds;
  const [tMin, tMax] = getThetaRange(bounds);

  const stepR = (rMax - rMin) / (resolution - 1);
  const stepT = (tMax - tMin) / (resolution - 1);

  const rs: number[] = [];
  const thetas: number[] = [];

  for (let i = 0; i < resolution; i++) {
    rs.push(rMin + i * stepR);
    thetas.push(tMin + i * stepT);
  }

  const zs: number[][] = [];
  const withJacobian: number[][] = [];

  for (let i = 0; i < resolution; i++) {
    const zRow: number[] = [];
    const jRow: number[] = [];
    for (let j = 0; j < resolution; j++) {
      const [x, y] = polarToCartesian(rs[i], thetas[j]);
      const z = evalFunc(expr, x, y);
      zRow.push(z);
      // Multiply by Jacobian r
      jRow.push(z * rs[i]);
    }
    zs.push(zRow);
    withJacobian.push(jRow);
  }

  return { rs, thetas, zs, withJacobian };
}

export function getPolarZRange(
  expr: string,
  bounds: PolarBounds
): { zMin: number; zMax: number } {
  const coarse = samplePolarSurface(expr, bounds, 20);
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

// Compute Riemann sum in polar coordinates with Jacobian
export function polarRiemannSum(
  expr: string,
  bounds: PolarBounds,
  resolution: number
): number {
  const { rMin, rMax } = bounds;
  const [tMin, tMax] = getThetaRange(bounds);
  const stepR = (rMax - rMin) / resolution;
  const stepT = (tMax - tMin) / resolution;
  let sum = 0;

  for (let i = 0; i < resolution; i++) {
    for (let j = 0; j < resolution; j++) {
      const r = rMin + (i + 0.5) * stepR;
      const theta = tMin + (j + 0.5) * stepT;
      const [x, y] = polarToCartesian(r, theta);
      const val = evalFunc(expr, x, y);
      if (isFinite(val)) sum += val * r * stepR * stepT; // Jacobian r * dr * dθ
    }
  }

  return sum;
}

// Cartesian bounding box of polar domain
export function polarBoundingBox(bounds: PolarBounds): {
  xMin: number; xMax: number;
  yMin: number; yMax: number;
} {
  const { rMin, rMax } = bounds;
  const [tMin, tMax] = getThetaRange(bounds);

  // Sample corners and edges to find bounding box
  const angles = [tMin, tMax];
  if (tMin <= 0 && tMax >= 0) angles.push(0);
  if (tMin <= Math.PI / 2 && tMax >= Math.PI / 2) angles.push(Math.PI / 2);
  if (tMin <= Math.PI && tMax >= Math.PI) angles.push(Math.PI);
  if (tMin <= 3 * Math.PI / 2 && tMax >= 3 * Math.PI / 2) angles.push(3 * Math.PI / 2);

  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;

  for (const r of [rMin, rMax]) {
    for (const theta of angles) {
      const [x, y] = polarToCartesian(r, theta);
      xMin = Math.min(xMin, x);
      xMax = Math.max(xMax, x);
      yMin = Math.min(yMin, y);
      yMax = Math.max(yMax, y);
    }
  }

  return { xMin, xMax, yMin, yMax };
}
