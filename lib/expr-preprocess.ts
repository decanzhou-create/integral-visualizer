const CHINESE_FN: Record<string, string> = {
  '正弦': 'sin',
  '余弦': 'cos',
  '正切': 'tan',
  '余切': 'cot',
  '正割': 'sec',
  '余割': 'csc',
  '反正弦': 'asin',
  '反余弦': 'acos',
  '反正切': 'atan',
  '双曲正弦': 'sinh',
  '双曲余弦': 'cosh',
  '双曲正切': 'tanh',
  '自然对数': 'log',
  '常用对数': 'log10',
  '指数': 'exp',
  '根号': 'sqrt',
  '开方': 'sqrt',
  '绝对值': 'abs',
  '平方': '^2',
  '的平方': '^2',
  '立方': '^3',
  '的立方': '^3',
  '三次方': '^3',
  '四次方': '^4',
  '乘以': '*',
  '乘': '*',
  '除以': '/',
  '除': '/',
  '加': '+',
  '减': '-',
};

const COMPACT_FNS = [
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
  'asin', 'acos', 'atan', 'acot', 'asec', 'acsc',
  'sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch',
  'asinh', 'acosh', 'atanh',
  'exp', 'sqrt', 'abs', 'log', 'log10', 'log2',
  'ln', 'lg',
];

export function preprocessExpression(expr: string): string {
  let result = expr;

  // 0a. LaTeX \frac{a}{b} → (a)/(b)
  result = result.replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)');

  // 0b. Strip LaTeX grouping braces: ^{expr} → ^(expr), {expr} → (expr)
  //     Must be done after \frac so its braces are already consumed.
  result = result.replace(/\^\{([^}]+)\}/g, '^($1)');
  result = result.replace(/_\{(.+?)\}/g, '_($1)');
  result = result.replace(/\{([^}]+)\}/g, '($1)');

  // 1. Replace Chinese math terms (longer patterns first to avoid partial matches)
  const sortedChineseFn = Object.entries(CHINESE_FN).sort((a, b) => b[0].length - a[0].length);
  for (const [cn, math] of sortedChineseFn) {
    result = result.split(cn).join(math);
  }

  // 2. Chinese power notation: x方 → x^2, y的立方 → y^3
  result = result.replace(/([a-zA-Z0-9])方(?!程|法|式|向|案|面|块|格)/g, '$1^2');
  result = result.replace(/([a-zA-Z0-9])的平方/g, '$1^2');
  result = result.replace(/([a-zA-Z0-9])的立方/g, '$1^3');
  result = result.replace(/([a-zA-Z0-9])的(\d+)次方/g, '$1^$2');

  // 3. ln() → log()  (mathjs uses log for natural log)
  result = result.replace(/\bln\s*\(/gi, 'log(');

  // 4. lg() → log10()
  result = result.replace(/\blg\s*\(/gi, 'log10(');

  // 5. Expand compact notation: sinx → sin(x), lny → log(y), etc.
  //    Split by word boundaries, check each token
  result = result.replace(/\b([a-zA-Z]+)([a-zA-Z])\b/g, (_match, fn: string, arg: string) => {
    const fnLower = fn.toLowerCase();
    if (fnLower === 'ln') return `log(${arg})`;
    if (fnLower === 'lg') return `log10(${arg})`;
    if (COMPACT_FNS.includes(fnLower)) return `${fn}(${arg})`;
    return `${fn}${arg}`;
  });

  // 6. Handle "fn var" (space-separated): "sin x" → "sin(x)", "ln y" → "log(y)"
  result = result.replace(
    /\b(sin|cos|tan|cot|sec|csc|asin|acos|atan|sinh|cosh|tanh|exp|sqrt|abs|log|log10|log2|ln|lg)\s+([a-zA-Z])\b(?!\s*\()/gi,
    (_m, fn: string, arg: string) => {
      const f = fn.toLowerCase();
      if (f === 'ln') return `log(${arg})`;
      if (f === 'lg') return `log10(${arg})`;
      return `${fn}(${arg})`;
    }
  );

  return result;
}
