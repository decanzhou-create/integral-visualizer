import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ChatContext {
  mode: string;
  coordinateSystem: string;
  funcExpr?: string;
  integralType?: string;
  bounds?: Record<string, number>;
  vectorField?: string[];
  activePreset?: string | null;
  path?: Record<string, unknown>;
  surface?: Record<string, unknown>;
}

function buildSystemPrompt(context: ChatContext): string {
  const modeLabels: Record<string, string> = {
    'integral': '积分计算模式',
    'vector-field': '向量场可视化模式',
    'line-integral': '曲线积分模式',
    'surface-integral': '曲面积分模式',
  };

  const coordLabels: Record<string, string> = {
    'cartesian': '直角坐标',
    'polar': '极坐标',
    'cylindrical': '柱面坐标',
    'spherical': '球面坐标',
  };

  const parts: string[] = [
    '你是一个数学和物理助教，帮助用户理解积分、向量场、电磁学等概念。',
    '请用中文回答，解释要清晰易懂，善用类比和具体例子。',
    '回答应简洁有力，不要过于冗长。',
    '',
    `用户当前正在查看：${modeLabels[context.mode] || context.mode}`,
  ];

  if (context.coordinateSystem) {
    parts.push(`坐标系：${coordLabels[context.coordinateSystem] || context.coordinateSystem}`);
  }

  if (context.funcExpr) {
    parts.push(`当前函数表达式：f = ${context.funcExpr}`);
  }

  if (context.vectorField && context.vectorField.length === 3) {
    parts.push(`当前向量场：F = [${context.vectorField.join(', ')}]`);
  }

  if (context.integralType) {
    parts.push(`积分类型：${context.integralType === 'double' ? '二重积分' : '三重积分'}`);
  }

  if (context.path) {
    parts.push(`路径参数：x=${context.path.xExpr}, y=${context.path.yExpr}, z=${context.path.zExpr}`);
  }

  if (context.surface) {
    parts.push(`曲面参数：x=${context.surface.xExpr}, y=${context.surface.yExpr}, z=${context.surface.zExpr}`);
  }

  if (context.bounds) {
    parts.push(`积分域：${JSON.stringify(context.bounds)}`);
  }

  parts.push('');
  parts.push('根据用户正在查看的内容，提供有针对性的解释和帮助。如果用户问概念性问题（如散度、旋度、通量等），结合他们当前的函数/向量场来举例说明。');

  return parts.join('\n');
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: '未配置 ANTHROPIC_API_KEY，请在 .env.local 中添加' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { messages, context } = body as {
      messages: ChatMessage[];
      context?: ChatContext;
    };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: '请提供消息列表' },
        { status: 400 }
      );
    }

    const systemPrompt = context
      ? buildSystemPrompt(context)
      : '你是一个数学和物理助教，请用中文回答。';

    const anthropic = new Anthropic({ apiKey });

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      system: systemPrompt,
      messages: messages.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    });

    const reply = response.content
      .filter((block) => block.type === 'text')
      .map((block) => (block as { type: 'text'; text: string }).text)
      .join('\n') || '抱歉，没有收到回复。';

    return NextResponse.json({ reply });
  } catch (err) {
    console.error('Chat API error:', err);
    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}
