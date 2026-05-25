import { describe, it, expect } from 'vitest';
import { preprocessExpression } from '@/lib/expr-preprocess';

describe('preprocessExpression', () => {
  describe('Chinese math terms', () => {
    it('converts 正弦 to sin', () => {
      expect(preprocessExpression('正弦(x)')).toBe('sin(x)');
    });

    it('converts 余弦 to cos', () => {
      expect(preprocessExpression('余弦(x)')).toBe('cos(x)');
    });

    it('converts 平方 to ^2', () => {
      expect(preprocessExpression('x平方')).toBe('x^2');
    });

    it('converts 的平方 to ^2', () => {
      expect(preprocessExpression('x的平方')).toBe('x^2');
    });

    it('converts 的立方 to ^3', () => {
      expect(preprocessExpression('x的立方')).toBe('x^3');
    });

    it('converts 根号 to sqrt', () => {
      expect(preprocessExpression('根号(x)')).toBe('sqrt(x)');
    });

    it('converts 绝对值 to abs', () => {
      expect(preprocessExpression('绝对值(x)')).toBe('abs(x)');
    });
  });

  describe('ln and lg conversion', () => {
    it('converts ln to log', () => {
      expect(preprocessExpression('ln(x)')).toBe('log(x)');
    });

    it('converts lg to log10', () => {
      expect(preprocessExpression('lg(x)')).toBe('log10(x)');
    });

    it('converts ln with uppercase', () => {
      expect(preprocessExpression('LN(x)')).toBe('log(x)');
    });
  });

  describe('compact notation expansion', () => {
    it('expands sinx to sin(x)', () => {
      expect(preprocessExpression('sinx')).toBe('sin(x)');
    });

    it('expands cosx to cos(x)', () => {
      expect(preprocessExpression('cosx')).toBe('cos(x)');
    });

    it('does not expand regular variables like xy', () => {
      expect(preprocessExpression('xy')).toBe('xy');
    });

    it('expands lny to log(y)', () => {
      expect(preprocessExpression('lny')).toBe('log(y)');
    });

    it('expands lgy to log10(y)', () => {
      expect(preprocessExpression('lgy')).toBe('log10(y)');
    });
  });

  describe('space-separated function and arg', () => {
    it('expands sin x to sin(x)', () => {
      expect(preprocessExpression('sin x')).toBe('sin(x)');
    });

    it('expands cos y to cos(y)', () => {
      expect(preprocessExpression('cos y')).toBe('cos(y)');
    });

    it('expands ln x to log(x)', () => {
      expect(preprocessExpression('ln x')).toBe('log(x)');
    });
  });

  describe('power notation', () => {
    it('converts x方 to x^2', () => {
      expect(preprocessExpression('x方')).toBe('x^2');
    });

    it('converts y的3次方 to y^3', () => {
      expect(preprocessExpression('y的3次方')).toBe('y^3');
    });
  });

  describe('LaTeX \\frac conversion', () => {
    it('converts \\frac{2}{3} inside exponent braces', () => {
      expect(preprocessExpression('(x^2 + y^2)^{\\frac{2}{3}}')).toBe('(x^2 + y^2)^((2)/(3))');
    });

    it('converts \\frac{1}{2} inside exponent braces', () => {
      expect(preprocessExpression('x^{\\frac{1}{2}}')).toBe('x^((1)/(2))');
    });

    it('converts standalone \\frac{a}{b}', () => {
      expect(preprocessExpression('\\frac{sin(x)}{cos(x)}')).toBe('(sin(x))/(cos(x))');
    });
  });

  describe('LaTeX brace stripping', () => {
    it('strips {} around exponent expression', () => {
      expect(preprocessExpression('x^{2+3}')).toBe('x^(2+3)');
    });

    it('strips {} in complex LaTeX exponent', () => {
      expect(preprocessExpression('e^{-x^2}')).toBe('e^(-x^2)');
    });

    it('handles general {} grouping', () => {
      expect(preprocessExpression('{x + y}^2')).toBe('(x + y)^2');
    });
  });

  describe('no change for valid mathjs', () => {
    it('passes through x^2 + y^2 unchanged', () => {
      expect(preprocessExpression('x^2 + y^2')).toBe('x^2 + y^2');
    });

    it('passes through sin(x) unchanged', () => {
      expect(preprocessExpression('sin(x)')).toBe('sin(x)');
    });
  });
});
