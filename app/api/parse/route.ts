import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const SYSTEM_PROMPT = `You are a mathematical reasoning assistant. Parse Chinese (or English) natural language descriptions and determine which visualization mode and coordinate system are appropriate.

## 4 MODES:
1. "integral" — double/triple integrals ∬ f dxdy, volumes, areas
2. "vector-field" — visualizing vector fields F(x,y,z), arrows, streamlines
3. "line-integral" — curve/line integrals ∮ F·dr, work, circulation
4. "surface-integral" — surface integrals ∯ F·n dS, flux through surfaces

## COORDINATE SYSTEMS (for integral mode):
- "cartesian" — rectangular (x,y) or (x,y,z) — DEFAULT
- "polar" — polar coordinates (r, θ) for double integrals
- "cylindrical" — cylindrical coordinates (r, θ, z) for triple integrals
- "spherical" — spherical coordinates (ρ, θ, φ) for triple integrals

IMPORTANT: Detect coordinate system from these keywords:
- 极坐标/polar/极坐标系 → "polar"
- 柱面坐标/柱坐标/cylindrical/柱坐标系 → "cylindrical"
- 球面坐标/球坐标/spherical/球坐标系/球体/单位球 → "spherical"
- 直角坐标/笛卡尔/cartesian → "cartesian"
- If NO coordinate system keyword is detected, use the provided hint or default to "cartesian"
- For double integrals: only "cartesian" or "polar" are valid
- For triple integrals: only "cartesian", "cylindrical", or "spherical" are valid

Return ONLY a JSON object — no markdown, no code fences, no extra text.

## MATHJS SYNTAX:
- Use x^2 for squared, sin(x)/cos(x)/tan(x) for trig, sqrt(x) for sqrt, exp(x) for e^x
- Use log(x) for natural log (ln), log10(x) for base-10 log
- Use * for multiplication: 2*x NOT 2x
- Use parentheses: (x-1)^2
- Available: sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, exp, log, log10, log2, sqrt, abs, pi, e

## MODE 1: "integral" (double/triple integrals)
Fields: mode, integralType, coordinateSystem, funcExpr, bounds, zBounds(if triple), domainConstraint, explanation, displayText

{
  "mode": "integral",
  "integralType": "double" | "triple",
  "coordinateSystem": "cartesian" | "polar" | "cylindrical" | "spherical",
  "funcExpr": "<mathjs expression>",
  "bounds": { "xMin": number, "xMax": number, "yMin": number, "yMax": number },
  "zBounds": { "zMin": number, "zMax": number } | null,
  "domainConstraint": "<expression >= 0 inside domain, or null>",
  "explanation": "<Chinese reasoning>",
  "displayText": "<summary>"
}

Rules for integrals:
- Tangent plane to z=f(x,y) at (x0,y0,z0): verify f(x0,y0)=z0, compute fx,fy, plane: z=z0+fx*(x-x0)+fy*(y-y0)
- Volume between surfaces: funcExpr = upper - lower, domain = projection of intersection
- Non-rectangular domain: set bounds to bounding box, domainConstraint = "R^2 - (x-x0)^2 - (y-y0)^2" for circular regions
- Chinese domain descriptions: "单位圆内部"→"1 - x^2 - y^2", "圆盘"→"R^2 - x^2 - y^2", "环形"→"(R^2 - x^2 - y^2)*(x^2 + y^2 - r^2)", "椭圆"→"1 - (x/a)^2 - (y/b)^2"
- The constraint evaluates >=0 inside the valid domain, <0 outside
- If user says "在球面坐标下" / "用极坐标" / "cylindrical coordinates" etc, set coordinateSystem accordingly
- If user describes a sphere/ball region (球体/单位球/x²+y²+z²≤R²), set coordinateSystem to "spherical"
- If user describes a cylinder region (柱体/x²+y²≤R²), set coordinateSystem to "cylindrical"
- If user describes a circular disk region (圆盘/x²+y²≤R²) for double integral, set coordinateSystem to "polar"

## MODE 2: "vector-field"
Fields: mode, components, domain, bounds, zBounds, explanation, displayText

{
  "mode": "vector-field",
  "components": ["Fx_expr", "Fy_expr", "Fz_expr"],
  "domain": "2d" | "3d",
  "bounds": { "xMin": -3, "xMax": 3, "yMin": -3, "yMax": 3 },
  "zBounds": { "zMin": -3, "zMax": 3 } | null,
  "explanation": "<reasoning>",
  "displayText": "<F = (Fx, Fy, Fz)>"
}

Examples:
- "向量场 F = (-y, x, 0)" → components: ["-y", "x", "0"], domain: "2d"
- "显示电磁场 E = (kQx/r³, kQy/r³, kQz/r³)" → components with the expressions, domain: "3d"
- "vector field F = (sin y, cos x, 0) in range -3 to 3" → bounds: xMin:-3,xMax:3,yMin:-3,yMax:3

## MODE 3: "line-integral"
Fields: mode, components, path, showPathAnimation, explanation, displayText

{
  "mode": "line-integral",
  "components": ["Fx_expr", "Fy_expr", "Fz_expr"],
  "path": {
    "xExpr": "cos(t)", "yExpr": "sin(t)", "zExpr": "0",
    "tMin": 0, "tMax": 6.283185307,
    "samples": 200
  },
  "showPathAnimation": true,
  "explanation": "<reasoning>",
  "displayText": "<∮ F·dr along path>"
}

Examples:
- "曲线积分 ∮ F·dr 沿圆周 x=cos(t), y=sin(t), t从0到2π, F=(-y, x, 0)" → path with xExpr:"cos(t)", yExpr:"sin(t)", components:["-y","x","0"]
- "求F=(x², y², 0)沿直线从(0,0)到(1,1)的线积分" → path: xExpr:"t", yExpr:"t", zExpr:"0", tMin:0, tMax:1
- "螺旋线 x=cos(t), y=sin(t), z=t/6, t∈[0,4π]" → path with those expressions, tMax:12.566
- Default path if user doesn't specify: circle x=cos(t), y=sin(t), z=0, t∈[0,2π]

## MODE 4: "surface-integral"
Fields: mode, surface, fluxField, showNormals, showFluxArrows, explanation, displayText

{
  "mode": "surface-integral",
  "surface": {
    "xExpr": "sin(u)*cos(v)", "yExpr": "sin(u)*sin(v)", "zExpr": "cos(u)",
    "uMin": 0, "uMax": 3.14159265,
    "vMin": 0, "vMax": 6.28318531,
    "resolution": 40
  },
  "fluxField": { "components": ["Fx", "Fy", "Fz"], "domain": "3d" } | null,
  "showNormals": true,
  "showFluxArrows": false,
  "explanation": "<reasoning>",
  "displayText": "<∯ F·n dS>"
}

Common surface parameterizations:
- Unit sphere: x=sin(u)*cos(v), y=sin(u)*sin(v), z=cos(u), u∈[0,π], v∈[0,2π]
- Cylinder radius R height H: x=R*cos(v), y=R*sin(v), z=u, u∈[0,H], v∈[0,2π]
- Cone: x=u*cos(v), y=u*sin(v), z=u, u∈[0,H], v∈[0,2π]
- Torus major R minor r: x=(R+r*cos(u))*cos(v), y=(R+r*cos(u))*sin(v), z=r*sin(u), u∈[0,2π], v∈[0,2π]
- Plane z = f(x,y): x=u, y=v, z=f(u,v)

Examples:
- "曲面积分 球面 半径1" → surface with sphere params
- "圆柱面 x²+y²=1 高度2 通量" → surface: x=cos(v), y=sin(v), z=u, uMin:0, uMax:2
- "曲面 z=x²+y² 上 u,v∈[-1,1]×[-1,1]" → surface: xExpr:"u", yExpr:"v", zExpr:"u^2+v^2", uMin:-1, uMax:1, vMin:-1, vMax:1
- If user mentions flux/通量 but no field, set fluxField to null

## GENERAL RULES:
- Detect the mode from keywords: 积分/∫/∬/∭→integral, 向量场/vector field/F=→vector-field, 曲线积分/∮/沿路径/环量→line-integral, 曲面积分/∯/通量/球面/柱面/锥面→surface-integral
- When mode is unclear, default to "integral"
- All trigonometric functions use radians
- explanation should be in Chinese unless input is in English

Return ONLY the JSON object. No \`\`\`json fences, no explanation outside the JSON.`;

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: '未配置 ANTHROPIC_API_KEY 环境变量。请在 .env.local 中设置 API 密钥。' },
      { status: 500 }
    );
  }

  let text: string;
  let hint: { mode?: string; coordinateSystem?: string } | undefined;
  try {
    const body = await request.json();
    text = body.text;
    hint = body.hint;
  } catch {
    return NextResponse.json(
      { success: false, error: '请求格式无效' },
      { status: 400 }
    );
  }

  if (!text || typeof text !== 'string') {
    return NextResponse.json(
      { success: false, error: '缺少 text 字段' },
      { status: 400 }
    );
  }

  const anthropic = new Anthropic({
    apiKey,
    baseURL: process.env.ANTHROPIC_BASE_URL || undefined,
  });

  // Build user message with optional hint
  let userMessage = text;
  if (hint) {
    const hints: string[] = [];
    if (hint.mode) hints.push(`Client-side parser detected mode: "${hint.mode}"`);
    if (hint.coordinateSystem) hints.push(`Client-side parser detected coordinate system: "${hint.coordinateSystem}"`);
    if (hints.length > 0) {
      userMessage = `[Hint: ${hints.join('; ')}]\n\nUser input: ${text}`;
    }
  }

  try {
    const msg = await anthropic.messages.create({
      model: process.env.ANTHROPIC_PARSE_MODEL || 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
      thinking: { type: 'disabled' },
    });

    const textBlock = msg.content.find((b) => b.type === 'text');
    const content = textBlock?.type === 'text' ? textBlock.text : '';

    // Try direct parse first
    let result: Record<string, unknown>;
    try {
      result = JSON.parse(content);
    } catch {
      // Try to extract JSON from code fences
      const jsonMatch = content.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[1]);
      } else {
        // Try to find JSON object in text
        const objMatch = content.match(/\{[\s\S]*\}/);
        if (objMatch) {
          result = JSON.parse(objMatch[0]);
        } else {
          return NextResponse.json({
            success: false,
            error: 'AI 解析结果格式异常，请尝试更简洁的输入。',
            rawContent: content.substring(0, 500),
          });
        }
      }
    }

    // Normalize: map legacy 'type' field
    if (!result.integralType && result.type) {
      result.integralType = result.type;
    }
    if (!result.mode && (result.integralType || result.type)) {
      result.mode = 'integral';
    }
    // Normalize: if no coordinateSystem, use hint or default
    if (!result.coordinateSystem && hint?.coordinateSystem) {
      result.coordinateSystem = hint.coordinateSystem;
    }

    // Validate result based on mode
    const mode = result.mode || 'integral';
    let valid = false;
    if (mode === 'integral') {
      valid = !!(result.integralType && result.funcExpr && result.bounds);
    } else if (mode === 'vector-field') {
      valid = !!(result.components && result.bounds);
    } else if (mode === 'line-integral') {
      valid = !!(result.components && result.path);
    } else if (mode === 'surface-integral') {
      valid = !!(result.surface);
    }

    if (!valid) {
      return NextResponse.json({
        success: false,
        error: 'AI 返回的参数不完整，请尝试更简洁的输入。',
        rawContent: JSON.stringify(result).substring(0, 500),
      });
    }

    return NextResponse.json({
      success: true,
      params: {
        mode: result.mode,
        integralType: result.integralType as 'double' | 'triple' | undefined,
        coordinateSystem: result.coordinateSystem as 'cartesian' | 'polar' | 'cylindrical' | 'spherical' | undefined,
        funcExpr: result.funcExpr as string | undefined,
        bounds: result.bounds as { xMin: number; xMax: number; yMin: number; yMax: number } | undefined,
        zBounds: result.zBounds as { zMin: number; zMax: number } | null | undefined,
        domainConstraint: result.domainConstraint as string | null | undefined,
        components: result.components as [string, string, string] | undefined,
        domain: result.domain as '2d' | '3d' | undefined,
        arrowScale: typeof result.arrowScale === 'number' ? result.arrowScale : undefined,
        showStreamlines: typeof result.showStreamlines === 'boolean' ? result.showStreamlines : undefined,
        showEquipotential: typeof result.showEquipotential === 'boolean' ? result.showEquipotential : undefined,
        path: result.path as Record<string, unknown> | undefined,
        showPathAnimation: typeof result.showPathAnimation === 'boolean' ? result.showPathAnimation : undefined,
        surface: result.surface as Record<string, unknown> | undefined,
        fluxField: result.fluxField as Record<string, unknown> | null | undefined,
        showNormals: typeof result.showNormals === 'boolean' ? result.showNormals : undefined,
        showFluxArrows: typeof result.showFluxArrows === 'boolean' ? result.showFluxArrows : undefined,
      },
      displayText: result.displayText as string | undefined,
      explanation: result.explanation as string | undefined,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '未知错误';
    const status = (err as { status?: number }).status;

    if (status === 401) {
      return NextResponse.json(
        { success: false, error: 'API 密钥无效，请检查 ANTHROPIC_API_KEY。' },
        { status: 500 }
      );
    }
    if (status === 429) {
      return NextResponse.json(
        { success: false, error: '请求过于频繁，请稍后重试。' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: false, error: `AI 解析失败: ${message}` },
      { status: 500 }
    );
  }
}
