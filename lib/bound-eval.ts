import { evaluate } from 'mathjs';
import { preprocessExpression } from './expr-preprocess';

export function evaluateBound(expr: string, scope: Record<string, number> = {}): number {
  const trimmed = preprocessExpression(expr.trim());
  if (!trimmed) return 0;
  const num = Number(trimmed);
  if (!isNaN(num) && isFinite(num)) return num;
  try {
    const val = evaluate(trimmed, scope);
    if (typeof val === 'number' && isFinite(val)) return val;
  } catch { /* fall through */ }
  return 0;
}

export function isExpression(expr: string): boolean {
  const trimmed = expr.trim();
  if (!trimmed) return false;
  const num = Number(trimmed);
  return isNaN(num) || /[a-zA-Z]/.test(trimmed);
}
