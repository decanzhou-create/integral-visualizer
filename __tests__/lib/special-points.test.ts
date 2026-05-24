import { describe, it, expect } from 'vitest';
import { detectSpecialPoints } from '@/lib/special-points';

describe('detectSpecialPoints', () => {
  it('finds minimum of a paraboloid', () => {
    const points = detectSpecialPoints('x^2 + y^2', -2, 2, -2, 2);
    const minima = points.filter((p) => p.type === 'min');
    expect(minima.length).toBeGreaterThan(0);
    // The minimum of x^2+y^2 is at (0,0)
    const origin = points.find((p) => p.type === 'min');
    expect(origin).toBeDefined();
    expect(Math.abs(origin!.domainPos[0])).toBeLessThan(0.5);
    expect(Math.abs(origin!.domainPos[1])).toBeLessThan(0.5);
  });

  it('finds maximum of an inverted paraboloid', () => {
    const points = detectSpecialPoints('-x^2 - y^2', -2, 2, -2, 2);
    const maxima = points.filter((p) => p.type === 'max');
    expect(maxima.length).toBeGreaterThan(0);
  });

  it('finds saddle point of a hyperbolic paraboloid', () => {
    const points = detectSpecialPoints('x^2 - y^2', -3, 3, -3, 3);
    const saddles = points.filter((p) => p.type === 'saddle');
    expect(saddles.length).toBeGreaterThan(0);
  });

  it('returns no more than MAX_POINTS (20)', () => {
    // sin(x)*cos(y) has many extrema - good test for cap
    const points = detectSpecialPoints('sin(x)*cos(y)', -10, 10, -10, 10);
    expect(points.length).toBeLessThanOrEqual(20);
  });

  it('finds discontinuities in 1/x type functions', () => {
    const points = detectSpecialPoints('1/(x)', -2, 2, -2, 2);
    const discont = points.filter((p) => p.type === 'discontinuity');
    expect(discont.length).toBeGreaterThan(0);
  });

  it('returns empty for a constant function', () => {
    const points = detectSpecialPoints('5', -2, 2, -2, 2);
    const extrema = points.filter((p) => p.type === 'max' || p.type === 'min');
    expect(extrema.length).toBe(0);
  });
});
