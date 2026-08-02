import { NextRequest } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

// Simple in-memory rate limiter (resets on cold start)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 10;       // max requests per window
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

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
  parts.push('根据用户正在查看的内容，提供有针对性的解释和帮助。');

  return parts.join('\n');
}

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      || request.headers.get('x-real-ip')
      || '127.0.0.1';

    if (!checkRateLimit(ip)) {
      return new Response(
        JSON.stringify({ error: '请求过于频繁，请稍后重试。' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: '未配置 ANTHROPIC_API_KEY' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json();
    const { messages, context } = body as {
      messages: ChatMessage[];
      context?: ChatContext;
    };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: '请提供消息列表' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const systemPrompt = context
      ? buildSystemPrompt(context)
      : '你是一个数学和物理助教，请用中文回答。';

    const anthropic = new Anthropic({
      apiKey,
      baseURL: process.env.ANTHROPIC_BASE_URL || undefined,
    });

    const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514';
    const stream = anthropic.messages.stream({
      model,
      max_tokens: 2000,
      system: systemPrompt,
      messages: messages.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    });

    // Create a ReadableStream that yields SSE events
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (
              event.type === 'content_block_delta' &&
              event.delta.type === 'text_delta'
            ) {
              const text = event.delta.text;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
            }
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (err) {
          console.error('Stream error:', err);
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: '流式响应中断' })}\n\n`)
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    console.error('Chat API error:', err);
    return new Response(
      JSON.stringify({ error: '服务器内部错误' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
