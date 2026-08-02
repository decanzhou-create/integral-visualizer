import type { NLParams, VisualizationMode, CoordinateSystem } from './types';
import { preprocessExpression } from './expr-preprocess';

// Map Chinese math phrases to math expressions
const CHINESE_MATH: Record<string, string> = {
  '平方': '^2',
  '的平方': '^2',
  '方': '^2',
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
  '正弦': 'sin(',
  '余弦': 'cos(',
  '正切': 'tan(',
  '余切': 'cot(',
  '正割': 'sec(',
  '余割': 'csc(',
  '反正弦': 'asin(',
  '反余弦': 'acos(',
  '反正切': 'atan(',
  '指数': 'exp(',
  '自然对数': 'log(',
  '对数': 'log(',
  '常用对数': 'log10(',
  '根号': 'sqrt(',
  '开方': 'sqrt(',
  '绝对值': 'abs(',
  '双曲正弦': 'sinh(',
  '双曲余弦': 'cosh(',
  '双曲正切': 'tanh(',
};

const DOMAIN_PHRASES: Record<string, string> = {
  '单位圆内部': '1 - x^2 - y^2',
  '单位圆': '1 - x^2 - y^2',
  '单位圆盘': '1 - x^2 - y^2',
  '圆盘': '1 - x^2 - y^2',
  '圆形': '1 - x^2 - y^2',
  '环形': '(4 - x^2 - y^2) * (x^2 + y^2 - 1)',
  '椭圆': '1 - (x/2)^2 - (y/1.5)^2',
};

function detectCoordinateSystem(text: string): CoordinateSystem | null {
  const t = text.toLowerCase();

  const spherical = [
    /球面坐标/, /球坐标/, /球坐标系/, /spherical/, /球体/, /球壳/, /球面/, /单位球/,
    /ρ\s*[=＝]/, /rho\s*[=＝]/, /[一-鿿]*球(?:面|体|壳)?(?:坐标|系)?(?:\s*下的?)?(?:\s*(?:三重|体积|积分))/,
    /(?:用|在|使用|按)\s*球(?:面)?坐标/,
  ];
  for (const p of spherical) {
    if (p.test(t)) return 'spherical';
  }

  const cylindrical = [
    /柱面坐标/, /柱坐标/, /柱坐标系/, /cylindrical/,
    /(?:用|在|使用|按)\s*柱(?:面)?坐标/,
    /柱面(?!(?:积分|坐标)).*(?:积分|计算)/,
  ];
  for (const p of cylindrical) {
    if (p.test(t)) return 'cylindrical';
  }

  const polar = [
    /极坐标/, /极坐标系/, /polar/,
    /(?:用|在|使用|按)\s*极坐标/,
    /极坐标(?:系)?\s*(?:下|中|里)?/,
    /[一-鿿]*圆盘.*(?:积分|面积)/,
    /(?:圆域|扇形|圆形区域).*(?:积分|二重)/,
  ];
  for (const p of polar) {
    if (p.test(t)) return 'polar';
  }

  const cartesian = [
    /直角坐标/, /笛卡尔/, /cartesian/,
    /(?:用|在|使用|按)\s*(?:直角|笛卡尔)坐标/,
  ];
  for (const p of cartesian) {
    if (p.test(t)) return 'cartesian';
  }

  return null;
}

function chineseToMath(text: string): string {
  let result = text;

  // Replace known patterns
  // x方, y方 → x^2, y^2
  result = result.replace(/([a-zA-Z])方(?!程|法|式|向|案|式|面|法|块|格)/g, '$1^2');
  result = result.replace(/([a-zA-Z])的平方/g, '$1^2');
  result = result.replace(/([a-zA-Z])的立方/g, '$1^3');
  result = result.replace(/([a-zA-Z])的(\d+)次方/g, '$1^$2');

  // Replace Chinese operators
  for (const [cn, math] of Object.entries(CHINESE_MATH)) {
    result = result.split(cn).join(math);
  }

  // Apply shared expression preprocessing (ln→log, sinx→sin(x), etc.)
  result = preprocessExpression(result);

  return result;
}

export interface ParseResult {
  success: boolean;
  params?: NLParams;
  detectedMode?: VisualizationMode;
  detectedCoordinateSystem?: CoordinateSystem;
  error?: string;
  displayText?: string;
  needsApi?: boolean;
}

export function parseNaturalLanguage(text: string): ParseResult {
  const normalized = text.trim();
  const detectedCS = detectCoordinateSystem(normalized);

  // ── Mode detection: Vector Field ──
  const vectorFieldPatterns = [
    /向量场\s*[Ff]\s*[=＝]/i,
    /vector\s*field\s*[Ff]\s*[=＝]/i,
    /(?:显示|可视化|draw|show|visualize)\s*向量场/i,
    /[Ff]\s*[=＝]\s*[（(]\s*-?[a-zA-Z0-9^*/+\-.\s()]+[,，]\s*-?[a-zA-Z0-9^*/+\-.\s()]+(?:[,，]\s*-?[a-zA-Z0-9^*/+\-.\s()]+)?\s*[）)]/,
    /电场|磁场|引力场|电磁场/g,
  ];
  for (const pattern of vectorFieldPatterns) {
    if (pattern.test(normalized)) {
      return {
        success: false,
        needsApi: true,
        detectedMode: 'vector-field',
        detectedCoordinateSystem: detectedCS ?? undefined,
        error: '检测到向量场描述，需要 AI 解析...',
      };
    }
  }

  // ── Mode detection: Line Integral ──
  const lineIntegralPatterns = [
    /(?:曲线积分|线积分|∮)/,
    /(?:环量|环路积分|环流)/,
    /(?:沿|沿着|路径\s*(?:C|L)?\s*(?:为|是|:)).*(?:圆周|圆|椭圆|螺旋|曲线|直线段|三角形|矩形|正方形)/i,
    /line\s*integral/i,
    /[Ff]\s*[=＝]\s*.*(?:的|沿|along).*(?:线积分|曲线积分|路径|积分)/i,
    /(?:work|circulation)\s*(?:of|along)/i,
  ];
  for (const pattern of lineIntegralPatterns) {
    if (pattern.test(normalized)) {
      return {
        success: false,
        needsApi: true,
        detectedMode: 'line-integral',
        detectedCoordinateSystem: detectedCS ?? undefined,
        error: '检测到曲线积分描述，需要 AI 解析...',
      };
    }
  }

  // ── Mode detection: Surface Integral ──
  const surfaceIntegralPatterns = [
    /(?:曲面积分|∯)/,
    /通量/,
    /surface\s*integral|flux\s*(?:through|across)/i,
    /(?:球面|柱面|锥面|抛物面|环面|椭球面|螺旋面).*(?:积分|通量|向量场|flux)/,
    /(?:穿过|通过|through|across).*(?:曲面|球面|表面|surface).*(?:通量|flux|积分)/i,
    /(?:参数曲面|parametric\s*surface).*(?:r\s*[=＝]\s*[（(]|u\s*,|v\s*[,）)])/i,
    /曲面.*(?:r\(u,v\)|参数方程).*(?:sin|cos|u|v)/i,
    /(?:高斯|gauss).*(?:定律|law|通量)/i,
    /(?:sphere|cylinder|cone|torus).*(?:surface|flux|integral)/i,
  ];
  for (const pattern of surfaceIntegralPatterns) {
    if (pattern.test(normalized)) {
      return {
        success: false,
        needsApi: true,
        detectedMode: 'surface-integral',
        detectedCoordinateSystem: detectedCS ?? undefined,
        error: '检测到曲面积分描述，需要 AI 解析...',
      };
    }
  }

  // Pattern 1: "计算 f(x,y) 在 [a,b]×[c,d] 上的二重积分"
  // Or: "求f在...区域上的二重积分"
  const doublePatterns = [
    /(?:计算|求|求解|∫)\s*([^(（\s]+(?:\([^)]*\))?[^(（\s]*)\s*(?:在|的)\s*[\[（(]?\s*(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)\s*[\]）)]?\s*[×xX,，]\s*[\[（(]?\s*(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)\s*[\]）)]?\s*(?:区域|矩形|区域上|矩形上)?\s*(?:的|上)?\s*(?:二重|双重)?\s*积分/i,
    /(?:二重|双重)\s*积分\s*[:：]?\s*([^(（]+)\s*(?:区域|范围)\s*(?:[为是])\s*[\[（(]?\s*(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)\s*[\]）)]?\s*[×xX,，]\s*[\[（(]?\s*(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)\s*[\]）)]?/i,
  ];

  // Pattern 2: "三(重)积分 f(x,y,z) 区域 [a,b]×[c,d]×[e,f]"
  const triplePatterns = [
    /(?:三重|三重积分)\s*[:：]?\s*([^(（]+)\s*(?:区域|范围|空间)\s*(?:[为是])?\s*[\[（(]?\s*(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)\s*[\]）)]?\s*[×xX,，]\s*[\[（(]?\s*(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)\s*[\]）)]?\s*[×xX,，]\s*[\[（(]?\s*(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)\s*[\]）)]?/i,
  ];

  // === Domain Constraint Detection ===
  // (Hoisted before pattern matching because it's referenced in pattern returns below)
  const detectedDomainConstraint: string | undefined = (() => {
    const domainMatch = normalized.match(
      /(?:在|区域|域|范围|约束)\s*(?:内|上|中|里)?\s*[:：]?\s*(.+?)\s*(?:<=|≤|<|<)\s*(?:0|\d+(?:\.\d+)?)?\s*(?:区域|内|上)?/i
    );
    // Check Chinese phrase mapping first
    for (const [phrase, expr] of Object.entries(DOMAIN_PHRASES)) {
      if (normalized.includes(phrase)) {
        return expr;
      }
    }
    // Try to extract expression like "x^2 + y^2 <= 4"
    if (domainMatch) {
      const extracted = domainMatch[1].trim();
      const mathExpr = preprocessExpression(chineseToMath(extracted));
      // Basic sanity: must contain x or y
      if (/[xy]/.test(mathExpr)) return mathExpr;
    }
    return undefined;
  })();

  // Try double integral patterns
  for (const pattern of doublePatterns) {
    const match = normalized.match(pattern);
    if (match) {
      const funcExpr = chineseToMath(match[1].trim());
      const xMin = parseFloat(match[2]);
      const xMax = parseFloat(match[3]);
      const yMin = parseFloat(match[4]);
      const yMax = parseFloat(match[5]);

      if (isNaN(xMin) || isNaN(xMax) || isNaN(yMin) || isNaN(yMax)) continue;

      return {
        success: true,
        params: {
          integralType: 'double',
          funcExpr,
          bounds: { xMin, xMax, yMin, yMax },
          ...(detectedDomainConstraint ? { domainConstraint: detectedDomainConstraint } : {}),
          ...(detectedCS ? { coordinateSystem: detectedCS } : {}),
        },
        detectedCoordinateSystem: detectedCS ?? undefined,
        displayText: `∬ ${funcExpr} dx dy, D: [${xMin},${xMax}]×[${yMin},${yMax}]`,
      };
    }
  }

  // Try triple integral patterns
  for (const pattern of triplePatterns) {
    const match = normalized.match(pattern);
    if (match) {
      const funcExpr = chineseToMath(match[1].trim());
      const xMin = parseFloat(match[2]);
      const xMax = parseFloat(match[3]);
      const yMin = parseFloat(match[4]);
      const yMax = parseFloat(match[5]);
      const zMin = parseFloat(match[6]);
      const zMax = parseFloat(match[7]);

      if (isNaN(xMin) || isNaN(xMax) || isNaN(yMin) || isNaN(yMax) || isNaN(zMin) || isNaN(zMax)) continue;

      return {
        success: true,
        params: {
          integralType: 'triple',
          funcExpr,
          bounds: { xMin, xMax, yMin, yMax },
          zBounds: { zMin, zMax },
          ...(detectedCS ? { coordinateSystem: detectedCS } : {}),
        },
        detectedCoordinateSystem: detectedCS ?? undefined,
        displayText: `∭ ${funcExpr} dx dy dz, Ω: [${xMin},${xMax}]×[${yMin},${yMax}]×[${zMin},${zMax}]`,
      };
    }
  }

  // === Complex patterns that need AI reasoning ===

  // Pattern: "曲面Z=...上一点M(...)处的切平面与曲面Z=...围成的空间区域"
  const tangentPlaneRegion = /曲面\s*[Zz]\s*[=＝].+上一点\s*[Mm]?\s*[（(]?\s*[-?\d.]+\s*[,，]\s*[-?\d.]+\s*[,，]\s*[-?\d.]+\s*[）)]?\s*处.+切平面.+曲面\s*[Zz]\s*[=＝].+(?:围成|所围|组成)/i;
  if (tangentPlaneRegion.test(normalized)) {
    return { success: false, needsApi: true, detectedCoordinateSystem: detectedCS ?? undefined, error: '检测到切平面与曲面围成区域问题，需要 AI 进行数学推理...' };
  }

  // Pattern: "曲面...与曲面...围成/所围的空间区域" (volume between two surfaces)
  const twoSurfaceRegion = /(?:曲面|抛物面|平面|柱面)\s*[Zz]?\s*[=＝].+(?:与|和)\s*(?:曲面|抛物面|平面|柱面)\s*[Zz]?\s*[=＝].+(?:围成|所围|组成|围成).*(?:区域|空间|体积)/i;
  if (twoSurfaceRegion.test(normalized)) {
    return { success: false, needsApi: true, detectedCoordinateSystem: detectedCS ?? undefined, error: '检测到两曲面围成区域问题，需要 AI 进行数学推理...' };
  }

  // Pattern: "切平面" appearing with coordinate numbers (tangent plane problem)
  const hasTangentPlane = /切平面/.test(normalized) && /[（(]?\s*-?\d+(?:\.\d+)?\s*[,，]\s*-?\d+(?:\.\d+)?\s*[,，]\s*-?\d+(?:\.\d+)?\s*[）)]?/.test(normalized);
  if (hasTangentPlane) {
    return { success: false, needsApi: true, detectedCoordinateSystem: detectedCS ?? undefined, error: '检测到切平面问题，需要 AI 进行数学推理...' };
  }

  // Pattern: "体积" with "求" and complex description (not just a box)
  const complexVolume = /求.+体积/.test(normalized) && /(?:曲面|抛物面|圆柱|球|锥|旋|交|围)/.test(normalized);
  if (complexVolume) {
    return { success: false, needsApi: true, detectedCoordinateSystem: detectedCS ?? undefined, error: '检测到复杂体积计算问题，需要 AI 进行数学推理...' };
  }

  // === Simple fallback: try to extract numbers and keywords ===
  // Only match standalone numbers (not x^2 exponents inside expressions)
  const numbers = normalized.match(/(?:^|[\s\[（(,，×xX])(-?\d+(?:\.\d+)?)(?=[\s\]）),，×xX]|$)/g)
    ?.map((s) => s.replace(/^[^\d-]+/, ''))
    .filter((s) => s.length > 0);
  const hasTriple = /(?:三重|体积|∭)/.test(normalized);

  if (numbers && numbers.length >= 4 && !hasTriple) {
    // Extract function: look for expression before the first number or after keywords
    let funcExpr = 'x^2 + y^2';
    const funcMatch = normalized.match(/(?:函数|f\s*[=＝]\s*|对|求)\s*([a-zA-Z0-9^*/+\-.\s()]+?)(?:\s*(?:在|的|区域|积分|$))/i);
    if (funcMatch) {
      funcExpr = chineseToMath(funcMatch[1].trim());
    }

    const nums = numbers.map(Number);
    const xMin = Math.min(nums[0], nums[1]);
    const xMax = Math.max(nums[0], nums[1]);
    const yMin = Math.min(nums[2], nums[3]);
    const yMax = Math.max(nums[2], nums[3]);

    if (numbers.length >= 6) {
      const zMin = Math.min(nums[4], nums[5]);
      const zMax = Math.max(nums[4], nums[5]);
      return {
        success: true,
        params: {
          integralType: 'triple',
          funcExpr: funcExpr === 'x^2 + y^2' ? '1' : funcExpr,
          bounds: { xMin, xMax, yMin, yMax },
          zBounds: { zMin, zMax },
          ...(detectedCS ? { coordinateSystem: detectedCS } : {}),
        },
        detectedCoordinateSystem: detectedCS ?? undefined,
        displayText: `∭ ${funcExpr} dx dy dz, Ω: [${xMin},${xMax}]×[${yMin},${yMax}]×[${zMin},${zMax}]`,
      };
    }

    return {
      success: true,
      params: {
        integralType: 'double',
        funcExpr,
        bounds: { xMin, xMax, yMin, yMax },
        ...(detectedDomainConstraint ? { domainConstraint: detectedDomainConstraint } : {}),
        ...(detectedCS ? { coordinateSystem: detectedCS } : {}),
      },
      detectedCoordinateSystem: detectedCS ?? undefined,
      displayText: `∬ ${funcExpr} dx dy, D: [${xMin},${xMax}]×[${yMin},${yMax}]`,
    };
  }

  return { success: false, error: '未能识别积分表达式，请尝试格式："计算 x^2+y^2 在 -1,1 × -1,1 上的二重积分"' };
}
