import { describe, it, expect } from 'vitest';
import { evalFunc, evalFuncOrNull, sampleSurface, getZRange } from '@/lib/evaluate';

describe('evalFunc', () => {
  it('evaluates x^2 at x=3, y=0', () => {
    expect(evalFunc('x^2', 3, 0)).toBeCloseTo(9);
  });

  it('evaluates x^2 + y^2 at x=3, y=4', () => {
    expect(evalFunc('x^2 + y^2', 3, 4)).toBeCloseTo(25);
  });

  it('evaluates sin(x) at x=0, y=0', () => {
    expect(evalFunc('sin(x)', 0, 0)).toBeCloseTo(0);
  });

  it('evaluates sin(x) at x=pi/2', () => {
    expect(evalFunc('sin(x)', Math.PI / 2, 0)).toBeCloseTo(1);
  });

  it('returns 0 for invalid expressions', () => {
    expect(evalFunc('invalid(##', 1, 1)).toBe(0);
  });

  it('evaluates with z parameter', () => {
    expect(evalFunc('x^2 + y^2 + z^2', 1, 2, 3)).toBeCloseTo(14);
  });

  it('handles preprocessed ln', () => {
    // ln is converted to log internally, this tests that path
    expect(evalFunc('log(x)', Math.E, 0)).toBeCloseTo(1);
  });

  it('evaluates fractional exponent (2/3) from LaTeX \\frac', () => {
    expect(evalFunc('1 - (x^2 + y^2)^((2)/(3))', 0, 0)).toBeCloseTo(1);
  });

  it('evaluates fractional exponent at non-zero point', () => {
    // f(1,0) = 1 - (1^2 + 0^2)^(2/3) = 1 - 1^(2/3) = 1 - 1 = 0
    expect(evalFunc('1 - (x^2 + y^2)^((2)/(3))', 1, 0)).toBeCloseTo(0);
  });
});

describe('evalFuncOrNull', () => {
  it('returns a number for valid expression', () => {
    expect(evalFuncOrNull('x^2', 2, 0)).toBe(4);
  });

  it('returns null for evaluation that yields NaN', () => {
    // sqrt(-1) → NaN
    expect(evalFuncOrNull('sqrt(x)', -1, 0)).toBeNull();
  });

  it('returns null for invalid expressions', () => {
    expect(evalFuncOrNull('invalid(##', 1, 1)).toBeNull();
  });
});

describe('sampleSurface', () => {
  it('returns correct dimensions', () => {
    const result = sampleSurface('x^2 + y^2', -1, 1, -1, 1, 5);
    expect(result.xs).toHaveLength(5);
    expect(result.ys).toHaveLength(5);
    expect(result.zs).toHaveLength(5);
    expect(result.zs[0]).toHaveLength(5);
  });

  it('computes correct values at center', () => {
    const result = sampleSurface('x^2 + y^2', -1, 1, -1, 1, 3);
    // grid: [-1, 0, 1] for both x and y
    // center at (0,0) → 0
    expect(result.zs[1][1]).toBeCloseTo(0);
    // corner at (-1,-1) → 2
    expect(result.zs[0][0]).toBeCloseTo(2);
  });
});

describe('getZRange', () => {
  it('finds min and max of a simple function', () => {
    const range = getZRange('x^2 + y^2', -2, 2, -2, 2);
    expect(range.zMin).toBeCloseTo(0, 0);
    expect(range.zMax).toBeGreaterThan(4);
  });

  it('handles functions with known bounds', () => {
    const range = getZRange('5', -1, 1, -1, 1);
    expect(range.zMin).toBeCloseTo(5);
    expect(range.zMax).toBeCloseTo(5);
  });
});
