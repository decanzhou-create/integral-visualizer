import { parse } from 'mathjs';
import type { MathNode } from 'mathjs';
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

export function evalVectorField(
  components: [string, string, string],
  x: number, y: number, z: number
): [number, number, number] {
  try {
    const vars = { x, y, z, X: x, Y: y, Z: z };
    return [
      getCompiled(components[0]).evaluate(vars),
      getCompiled(components[1]).evaluate(vars),
      getCompiled(components[2]).evaluate(vars),
    ];
  } catch {
    return [0, 0, 0];
  }
}

export interface FieldSample3D {
  positions: Float32Array;
  directions: Float32Array;
  magnitudes: Float32Array;
  count: number;
}

export function sampleVectorField3D(
  components: [string, string, string],
  xMin: number, xMax: number, yMin: number, yMax: number,
  zMin: number, zMax: number,
  density: number
): FieldSample3D {
  const stepX = (xMax - xMin) / (density - 1);
  const stepY = (yMax - yMin) / (density - 1);
  const stepZ = (zMax - zMin) / Math.max(1, density - 1);

  const positions: number[] = [];
  const directions: number[] = [];
  const magnitudes: number[] = [];

  for (let i = 0; i < density; i++) {
    for (let j = 0; j < density; j++) {
      for (let k = 0; k < density; k++) {
        const mx = xMin + i * stepX;
        const my = yMin + j * stepY;
        const mz = zMin + k * stepZ;
        const [fx, fy, fz] = evalVectorField(components, mx, my, mz);

        const mag = Math.sqrt(fx * fx + fy * fy + fz * fz);
        if (mag < 1e-9) continue;

        // Map: math(x,y,z) → Three.js(X, z_value, Y_domain)
        // Direction: math(Fx,Fy,Fz) → Three.js(Fx, Fz, Fy)
        positions.push(mx, mz, my);
        directions.push(fx, fz, fy);
        magnitudes.push(mag);
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    directions: new Float32Array(directions),
    magnitudes: new Float32Array(magnitudes),
    count: positions.length / 3,
  };
}

export function sampleVectorField2D(
  components: [string, string, string],
  xMin: number, xMax: number, yMin: number, yMax: number,
  density: number
): FieldSample3D {
  const stepX = (xMax - xMin) / (density - 1);
  const stepY = (yMax - yMin) / (density - 1);

  const positions: number[] = [];
  const directions: number[] = [];
  const magnitudes: number[] = [];

  for (let i = 0; i < density; i++) {
    for (let j = 0; j < density; j++) {
      const mx = xMin + i * stepX;
      const my = yMin + j * stepY;
      const [fx, fy] = evalVectorField(components, mx, my, 0);

      const mag = Math.sqrt(fx * fx + fy * fy);
      if (mag < 1e-9) continue;

      // 2D field: arrows lie on XY plane (Three.js XZ plane at Y=0)
      // Direction: math(Fx,Fy) → Three.js(Fx, 0, Fy)
      positions.push(mx, 0, my);
      directions.push(fx, 0, fy);
      magnitudes.push(mag);
    }
  }

  return {
    positions: new Float32Array(positions),
    directions: new Float32Array(directions),
    magnitudes: new Float32Array(magnitudes),
    count: positions.length / 3,
  };
}

// RK4 streamline integration
export function computeStreamline(
  components: [string, string, string],
  seed: [number, number, number],
  stepSize: number,
  maxSteps: number
): [number, number, number][] {
  const pts: [number, number, number][] = [[...seed]];

  const derivative = (s: [number, number, number]): [number, number, number] => {
    const [fx, fy, fz] = evalVectorField(components, s[0], s[1], s[2]);
    const mag = Math.sqrt(fx * fx + fy * fy + fz * fz);
    if (mag < 1e-9) return [0, 0, 0];
    return [fx / mag, fy / mag, fz / mag];
  };

  let current: [number, number, number] = [seed[0], seed[1], seed[2]];

  for (let step = 0; step < maxSteps; step++) {
    // RK4
    const k1 = derivative(current);
    const p2: [number, number, number] = [
      current[0] + 0.5 * stepSize * k1[0],
      current[1] + 0.5 * stepSize * k1[1],
      current[2] + 0.5 * stepSize * k1[2],
    ];
    const k2 = derivative(p2);
    const p3: [number, number, number] = [
      current[0] + 0.5 * stepSize * k2[0],
      current[1] + 0.5 * stepSize * k2[1],
      current[2] + 0.5 * stepSize * k2[2],
    ];
    const k3 = derivative(p3);
    const p4: [number, number, number] = [
      current[0] + stepSize * k3[0],
      current[1] + stepSize * k3[1],
      current[2] + stepSize * k3[2],
    ];
    const k4 = derivative(p4);

    const next: [number, number, number] = [
      current[0] + (stepSize / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
      current[1] + (stepSize / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
      current[2] + (stepSize / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
    ];

    pts.push(next);
    current = next;
  }

  return pts;
}

// Numerical divergence at a point
export function divergenceAt(
  components: [string, string, string],
  x: number, y: number, z: number
): number {
  const h = 0.001;
  const [fxR] = evalVectorField(components, x + h, y, z);
  const [fxL] = evalVectorField(components, x - h, y, z);
  const [, fyR] = evalVectorField(components, x, y + h, z);
  const [, fyL] = evalVectorField(components, x, y - h, z);
  const [, , fzR] = evalVectorField(components, x, y, z + h);
  const [, , fzL] = evalVectorField(components, x, y, z - h);
  return (fxR - fxL) / (2 * h) + (fyR - fyL) / (2 * h) + (fzR - fzL) / (2 * h);
}

// Numerical curl at a point
export function curlAt(
  components: [string, string, string],
  x: number, y: number, z: number
): [number, number, number] {
  const h = 0.001;
  const [, , fz_yR] = evalVectorField(components, x, y + h, z);
  const [, , fz_yL] = evalVectorField(components, x, y - h, z);
  const [, fy_zR] = evalVectorField(components, x, y, z + h);
  const [, fy_zL] = evalVectorField(components, x, y, z - h);

  const [fx_zR] = evalVectorField(components, x, y, z + h);
  const [fx_zL] = evalVectorField(components, x, y, z - h);
  const [, , fz_xR] = evalVectorField(components, x + h, y, z);
  const [, , fz_xL] = evalVectorField(components, x - h, y, z);

  const [, fy_xR] = evalVectorField(components, x + h, y, z);
  const [, fy_xL] = evalVectorField(components, x - h, y, z);
  const [fx_yR] = evalVectorField(components, x, y + h, z);
  const [fx_yL] = evalVectorField(components, x, y - h, z);

  return [
    (fz_yR - fz_yL) / (2 * h) - (fy_zR - fy_zL) / (2 * h),
    (fx_zR - fx_zL) / (2 * h) - (fz_xR - fz_xL) / (2 * h),
    (fy_xR - fy_xL) / (2 * h) - (fx_yR - fx_yL) / (2 * h),
  ];
}

// Compute scalar potential grid (for equipotential visualization)
// V = -∫ E·dr approximated via numerical integration from reference point
export function computePotentialGrid(
  components: [string, string, string],
  xMin: number, xMax: number, yMin: number, yMax: number,
  resolution: number
): { xs: number[]; ys: number[]; values: number[][] } {
  const stepX = (xMax - xMin) / (resolution - 1);
  const stepY = (yMax - yMin) / (resolution - 1);
  const xs: number[] = [];
  const ys: number[] = [];

  for (let i = 0; i < resolution; i++) {
    xs.push(xMin + i * stepX);
    ys.push(yMin + i * stepY);
  }

  // Compute potential by integrating from origin
  // V(r) = -∫_0^r E·dr (path: go along x then y)
  const values: number[][] = [];
  const R = Math.max(Math.abs(xMin), Math.abs(xMax), Math.abs(yMin), Math.abs(yMax)) * 1.2;

  for (let i = 0; i < resolution; i++) {
    const row: number[] = [];
    for (let j = 0; j < resolution; j++) {
      const targetX = xs[i];
      const targetY = ys[j];

      // Integrate along 2 legs: (R,0)→(targetX,0)→(targetX,targetY)
      let potential = 0;
      const legSteps = 40;

      // Leg 1: from (R, 0) to (targetX, 0)
      const dx = (targetX - R) / legSteps;
      for (let k = 0; k < legSteps; k++) {
        const cx = R + (k + 0.5) * dx;
        const [fx] = evalVectorField(components, cx, 0, 0);
        potential -= fx * dx;
      }

      // Leg 2: from (targetX, 0) to (targetX, targetY)
      const dy = targetY / legSteps;
      for (let k = 0; k < legSteps; k++) {
        const cy = (k + 0.5) * dy;
        const [, fy] = evalVectorField(components, targetX, cy, 0);
        potential -= fy * dy;
      }

      row.push(isFinite(potential) ? potential : 0);
    }
    values.push(row);
  }

  return { xs, ys, values };
}
