import { parse } from 'mathjs';
import type { MathNode } from 'mathjs';
import type { PathDef } from './types';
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

export interface PathSample {
  t: number;
  pos: [number, number, number];
  tangent: [number, number, number];
}

export function evalPath(path: PathDef, t: number): { pos: [number, number, number]; tangent: [number, number, number] } {
  try {
    const vars = { t, T: t };
    const px = getCompiled(path.xExpr).evaluate(vars);
    const py = getCompiled(path.yExpr).evaluate(vars);
    const pz = getCompiled(path.zExpr).evaluate(vars);

    // Numerical tangent via central difference
    const h = 0.0001;
    const pxR = getCompiled(path.xExpr).evaluate({ t: t + h, T: t + h });
    const pyR = getCompiled(path.yExpr).evaluate({ t: t + h, T: t + h });
    const pzR = getCompiled(path.zExpr).evaluate({ t: t + h, T: t + h });
    const pxL = getCompiled(path.xExpr).evaluate({ t: t - h, T: t - h });
    const pyL = getCompiled(path.yExpr).evaluate({ t: t - h, T: t - h });
    const pzL = getCompiled(path.zExpr).evaluate({ t: t - h, T: t - h });

    return {
      pos: [px, py, pz],
      tangent: [(pxR - pxL) / (2 * h), (pyR - pyL) / (2 * h), (pzR - pzL) / (2 * h)],
    };
  } catch {
    return { pos: [0, 0, 0], tangent: [0, 0, 0] };
  }
}

export function discretizePath(path: PathDef, n: number): PathSample[] {
  const dt = (path.tMax - path.tMin) / n;
  const samples: PathSample[] = [];
  for (let i = 0; i <= n; i++) {
    const t = path.tMin + i * dt;
    const { pos, tangent } = evalPath(path, t);
    samples.push({ t, pos, tangent });
  }
  return samples;
}

export function computeLineIntegral(
  components: [string, string, string],
  path: PathDef
): { value: number; segments: { t: number; dot: number; pos: [number, number, number] }[] } {
  const n = path.samples;
  const dt = (path.tMax - path.tMin) / n;
  let sum = 0;
  const segments: { t: number; dot: number; pos: [number, number, number] }[] = [];

  for (let i = 0; i < n; i++) {
    const t = path.tMin + (i + 0.5) * dt;
    const { pos, tangent } = evalPath(path, t);
    const [fx, fy, fz] = evalVectorField(components, pos[0], pos[1], pos[2]);

    // F · dr = F(r(t)) · r'(t) dt
    const dot = (fx * tangent[0] + fy * tangent[1] + fz * tangent[2]) * dt;
    if (isFinite(dot)) {
      sum += dot;
      segments.push({ t, dot, pos });
    }
  }

  return { value: sum, segments };
}

// Convert math-space path points to Three.js coordinates
export function pathToThree(p: [number, number, number]): [number, number, number] {
  return [p[0], p[2], p[1]];
}
