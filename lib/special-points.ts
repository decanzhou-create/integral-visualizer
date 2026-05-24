import { evalFuncOrNull } from './evaluate';
import type { SpecialPointData } from './types';

const GRID = 31;
const MAX_POINTS = 20;
const MIN_SEPARATION = 0.3;

function iqr(vals: number[]): number {
  if (vals.length < 4) return 1;
  const sorted = [...vals].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length / 4)];
  const q3 = sorted[Math.floor((3 * sorted.length) / 4)];
  return q3 - q1;
}

export function detectSpecialPoints(
  expr: string,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number
): SpecialPointData[] {
  const stepX = (xMax - xMin) / (GRID - 1);
  const stepY = (yMax - yMin) / (GRID - 1);

  // Step A: sample grid
  const grid: (number | null)[][] = [];
  const allFinite: number[] = [];

  for (let i = 0; i < GRID; i++) {
    const row: (number | null)[] = [];
    const x = xMin + i * stepX;
    for (let j = 0; j < GRID; j++) {
      const y = yMin + j * stepY;
      const val = evalFuncOrNull(expr, x, y);
      row.push(val);
      if (val !== null) allFinite.push(val);
    }
    grid.push(row);
  }

  const globalIQR = iqr(allFinite);
  const jumpThreshold = Math.max(globalIQR * 3, 0.5);

  const candidates: { x: number; y: number; val: number | null; type: SpecialPointData['type']; severity?: number }[] = [];

  // Step B: local extrema (3x3 comparison)
  for (let i = 1; i < GRID - 1; i++) {
    for (let j = 1; j < GRID - 1; j++) {
      const v = grid[i][j];
      if (v === null) continue;

      const neighbors: number[] = [];
      for (let di = -1; di <= 1; di++) {
        for (let dj = -1; dj <= 1; dj++) {
          if (di === 0 && dj === 0) continue;
          const nv = grid[i + di][j + dj];
          if (nv !== null) neighbors.push(nv);
        }
      }
      if (neighbors.length < 4) continue;

      const isLocalMax = neighbors.every((n) => v > n);
      const isLocalMin = neighbors.every((n) => v < n);

      if (isLocalMax || isLocalMin) {
        const mean = allFinite.reduce((a, b) => a + b, 0) / allFinite.length;
        if (Math.abs(v - mean) < globalIQR * 0.3) continue; // not significant
        candidates.push({
          x: xMin + i * stepX,
          y: yMin + j * stepY,
          val: v,
          type: isLocalMax ? 'max' : 'min',
        });
      }
    }
  }

  // Step C: saddle points (Hessian determinant)
  const hx = stepX * 2;
  const hy = stepY * 2;
  for (let i = 2; i < GRID - 2; i++) {
    for (let j = 2; j < GRID - 2; j++) {
      const v = grid[i][j];
      if (v === null) continue;

      const r = grid[i + 1][j], l = grid[i - 1][j];
      const u = grid[i][j + 1], d = grid[i][j - 1];
      const ru = grid[i + 1][j + 1], rd = grid[i + 1][j - 1];
      const lu = grid[i - 1][j + 1], ld = grid[i - 1][j - 1];

      if ([r, l, u, d, ru, rd, lu, ld].some((n) => n === null)) continue;

      const dx = ((r as number) - (l as number)) / hx;
      const dy = ((u as number) - (d as number)) / hy;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) continue;

      const fxx = ((r as number) - 2 * v + (l as number)) / (stepX * stepX);
      const fyy = ((u as number) - 2 * v + (d as number)) / (stepY * stepY);
      const fxy = ((ru as number) - (rd as number) - (lu as number) + (ld as number)) / (4 * stepX * stepY);
      const D = fxx * fyy - fxy * fxy;

      if (D < -0.01) {
        candidates.push({
          x: xMin + i * stepX,
          y: yMin + j * stepY,
          val: v,
          type: 'saddle',
        });
      }
    }
  }

  // Step D: discontinuities
  const addedDiscont = new Set<string>();
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const v = grid[i][j];

      // Explicit null (NaN/Infinity/error)
      if (v === null) {
        const key = `${i},${j}`;
        if (!addedDiscont.has(key)) {
          // refine: sub-sample 5x5 to confirm
          let nullCount = 0;
          const subN = 5;
          for (let si = 0; si < subN; si++) {
            for (let sj = 0; sj < subN; sj++) {
              const sx = xMin + (i + (si - 2) / subN) * stepX;
              const sy = yMin + (j + (sj - 2) / subN) * stepY;
              const sv = evalFuncOrNull(expr, sx, sy);
              if (sv === null) nullCount++;
            }
          }
          if (nullCount >= subN) {
            candidates.push({
              x: xMin + i * stepX,
              y: yMin + j * stepY,
              val: 0,
              type: 'discontinuity',
              severity: Math.min(nullCount / (subN * subN), 1),
            });
            addedDiscont.add(key);
          }
        }
      } else {
        // Check large jump to neighbors
        for (const [di, dj] of [[1, 0], [0, 1]]) {
          const ni = i + di, nj = j + dj;
          if (ni < GRID && nj < GRID) {
            const nv = grid[ni][nj];
            if (nv !== null && Math.abs(v - nv) > jumpThreshold) {
              const key = `${i},${j}`;
              if (!addedDiscont.has(key)) {
                candidates.push({
                  x: xMin + i * stepX,
                  y: yMin + j * stepY,
                  val: v,
                  type: 'discontinuity',
                  severity: Math.min(Math.abs(v - nv) / (jumpThreshold * 2), 1),
                });
                addedDiscont.add(key);
              }
            }
          }
        }
      }
    }
  }

  // Step E: merge, deduplicate, sort, cap
  const sorted = candidates.sort((a, b) => {
    const prio: Record<string, number> = { discontinuity: 0, max: 1, min: 1, saddle: 2 };
    return (prio[a.type] ?? 3) - (prio[b.type] ?? 3);
  });

  const result: SpecialPointData[] = [];
  const colors: Record<string, string> = {
    max: '#ef4444',
    min: '#3b82f6',
    saddle: '#f59e0b',
    discontinuity: '#ec4899',
  };
  const typeLabels: Record<string, string> = {
    max: '极大',
    min: '极小',
    saddle: '鞍点',
    discontinuity: '间断',
  };

  for (const c of sorted) {
    if (result.length >= MAX_POINTS) break;

    // spatial dedup
    const tooClose = result.some(
      (r) => Math.hypot(c.x - r.domainPos[0], c.y - r.domainPos[1]) < MIN_SEPARATION
    );
    if (tooClose) continue;

    result.push({
      pos: [c.x, c.val ?? 0, c.y],
      domainPos: [c.x, c.y],
      label: `${typeLabels[c.type]}: ${c.val !== null ? c.val.toFixed(2) : '无定义'}`,
      color: colors[c.type],
      type: c.type,
      value: c.val ?? 0,
      severity: c.severity,
    });
  }

  return result;
}
