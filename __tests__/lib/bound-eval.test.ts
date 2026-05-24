import { describe, it, expect } from 'vitest';
import { evaluateBound, isExpression } from '@/lib/bound-eval';

describe('evaluateBound', () => {
  it('returns the number for a numeric string', () => {
    expect(evaluateBound('5')).toBe(5);
  });

  it('returns 0 for empty string', () => {
    expect(evaluateBound('')).toBe(0);
  });

  it('evaluates math expressions', () => {
    expect(evaluateBound('2+2')).toBe(4);
  });

  it('evaluates expressions with pi', () => {
    expect(evaluateBound('pi/2')).toBeCloseTo(Math.PI / 2);
  });

  it('evaluates with scope variables', () => {
    expect(evaluateBound('x^2', { x: 3 })).toBe(9);
  });

  it('returns 0 for invalid expressions', () => {
    expect(evaluateBound('invalid##')).toBe(0);
  });

  it('handles Chinese math through preprocessing', () => {
    // 平方 → ^2, so "2的平方" becomes "2^2"
    expect(evaluateBound('2的平方')).toBe(4);
  });
});

describe('isExpression', () => {
  it('returns false for a plain number', () => {
    expect(isExpression('5')).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(isExpression('')).toBe(false);
  });

  it('returns true for expression with variables', () => {
    expect(isExpression('x^2')).toBe(true);
  });

  it('returns true for math expressions', () => {
    expect(isExpression('sin(x)')).toBe(true);
  });
});
