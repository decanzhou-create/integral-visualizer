import { evalFunc } from './evaluate';

export interface DomainGrid {
  values: number[][];
  xs: number[];
  ys: number[];
}

export interface DomainBoundary {
  boundaryLines: Float32Array;
  interiorFill: Float32Array;
}

export function evaluateDomainConstraint(
  constraint: string,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  resolution: number
): DomainGrid {
  const xs: number[] = [];
  const ys: number[] = [];
  const stepX = (xMax - xMin) / resolution;
  const stepY = (yMax - yMin) / resolution;

  for (let i = 0; i <= resolution; i++) {
    xs.push(xMin + i * stepX);
    ys.push(yMin + i * stepY);
  }

  const values: number[][] = [];
  for (let i = 0; i <= resolution; i++) {
    const row: number[] = [];
    for (let j = 0; j <= resolution; j++) {
      row.push(evalFunc(constraint, xs[i], ys[j]));
    }
    values.push(row);
  }

  return { values, xs, ys };
}

function lerp(v0: number, v1: number, t: number): number {
  return v0 + t * (v1 - v0);
}

export function marchingSquaresBoundary(
  values: number[][],
  xs: number[],
  ys: number[]
): DomainBoundary {
  const rows = values.length;
  const cols = rows > 0 ? values[0].length : 0;
  if (rows < 2 || cols < 2) {
    return { boundaryLines: new Float32Array(0), interiorFill: new Float32Array(0) };
  }

  const linePts: number[] = [];
  const fillPts: number[] = [];
  const BOUNDARY_Y = 0.01;

  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const v00 = values[i][j];
      const v10 = values[i + 1][j];
      const v01 = values[i][j + 1];
      const v11 = values[i + 1][j + 1];

      const x0 = xs[i], x1 = xs[i + 1];
      const y0 = ys[j], y1 = ys[j + 1];

      // Interior fill: all 4 corners inside domain (>= 0)
      if (v00 >= 0 && v10 >= 0 && v01 >= 0 && v11 >= 0) {
        fillPts.push(x0, BOUNDARY_Y, y0,  x1, BOUNDARY_Y, y0,  x1, BOUNDARY_Y, y1);
        fillPts.push(x0, BOUNDARY_Y, y0,  x1, BOUNDARY_Y, y1,  x0, BOUNDARY_Y, y1);
        continue;
      }

      // Collect edge crossing points for this cell
      const crossings: number[] = [];
      const z = BOUNDARY_Y;

      // Bottom edge: (i,j) → (i+1,j)
      if (v00 * v10 < 0) {
        const t = -v00 / (v10 - v00);
        crossings.push(lerp(x0, x1, t), z, lerp(y0, y0, t));
      }
      // Right edge: (i+1,j) → (i+1,j+1)
      if (v10 * v11 < 0) {
        const t = -v10 / (v11 - v10);
        crossings.push(lerp(x1, x1, t), z, lerp(y0, y1, t));
      }
      // Top edge: (i,j+1) → (i+1,j+1)
      if (v01 * v11 < 0) {
        const t = -v01 / (v11 - v01);
        crossings.push(lerp(x0, x1, t), z, lerp(y1, y1, t));
      }
      // Left edge: (i,j) → (i,j+1)
      if (v00 * v01 < 0) {
        const t = -v00 / (v01 - v00);
        crossings.push(lerp(x0, x0, t), z, lerp(y0, y1, t));
      }

      // Connect crossings as line segments (each crossing: 3 floats)
      if (crossings.length === 6) {
        // 2 crossings → 1 segment
        linePts.push(crossings[0], crossings[1], crossings[2]);
        linePts.push(crossings[3], crossings[4], crossings[5]);
      } else if (crossings.length === 12) {
        // Saddle case (4 crossings) → 2 segments: connect opposite pairs
        // Pair bottom↔top (indices 0,2 and 6,8)
        linePts.push(crossings[0], crossings[1], crossings[2]);
        linePts.push(crossings[6], crossings[7], crossings[8]);
        // Pair left↔right (indices 9,10,11 and 3,4,5)
        linePts.push(crossings[9], crossings[10], crossings[11]);
        linePts.push(crossings[3], crossings[4], crossings[5]);
      }
    }
  }

  return {
    boundaryLines: new Float32Array(linePts),
    interiorFill: new Float32Array(fillPts),
  };
}
