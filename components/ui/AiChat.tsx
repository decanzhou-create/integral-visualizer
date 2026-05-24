'use client';

import { useState, useRef, useEffect } from 'react';
import { useStore } from '@/lib/store';
import type { ChatMessage } from '@/lib/types';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

const PRESET_QUESTIONS: Record<string, string[]> = {
  'integral': [
    '这个积分的几何意义是什么？',
    '如何理解二重积分与三重积分的区别？',
    '换到极坐标后积分区域怎么变化？',
  ],
  'vector-field': [
    '散度和旋度有什么区别？',
    '什么是保守场？如何判断？',
    '这个向量场的物理意义是什么？',
  ],
  'line-integral': [
    '曲线积分的物理意义是什么？',
    '什么是保守场的路径无关性？',
    '格林公式说明了什么？',
  ],
  'surface-integral': [
    '曲面积分和通量有什么关系？',
    '高斯定律的直观解释是什么？',
    '如何理解散度定理？',
  ],
};

function buildContext() {
  const s = useStore.getState();
  return {
    mode: s.visualizationMode,
    coordinateSystem: s.coordinateSystem,
    funcExpr: s.funcExpr,
    integralType: s.integralType,
    bounds: s.bounds,
    vectorField: s.vectorField?.components,
    activePreset: s.activePreset,
    path: s.path ? {
      xExpr: s.path.xExpr,
      yExpr: s.path.yExpr,
      zExpr: s.path.zExpr,
    } : undefined,
    surface: s.surface ? {
      xExpr: s.surface.xExpr,
      yExpr: s.surface.yExpr,
      zExpr: s.surface.zExpr,
    } : undefined,
  };
}

const MAX_MESSAGES = 50;
const COOLDOWN_MS = 2000;

export default function AiChat() {
  const messages = useStore((s) => s.chatMessages);
  const addChatMessage = useStore((s) => s.addChatMessage);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const cooldownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mode = useStore((s) => s.visualizationMode);

  const questions = PRESET_QUESTIONS[mode] || PRESET_QUESTIONS['integral'];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const startCooldown = () => {
    setCooldownRemaining(COOLDOWN_MS);
    const start = Date.now();
    cooldownTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      if (elapsed >= COOLDOWN_MS) {
        setCooldownRemaining(0);
        if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
      } else {
        setCooldownRemaining(COOLDOWN_MS - elapsed);
      }
    }, 200);
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading || cooldownRemaining > 0) return;

    if (messages.filter((m) => m.role === 'user').length >= MAX_MESSAGES) {
      addChatMessage({ role: 'assistant', content: '⚠️ 已达到消息上限（50条），请刷新页面开始新对话。' });
      return;
    }

    const userMsg: ChatMessage = { role: 'user', content: text.trim() };
    const allMessages = [...messages, userMsg];
    addChatMessage(userMsg);
    setInput('');
    setLoading(true);
    setStreamingContent('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: allMessages.map((m) => ({ role: m.role, content: m.content })),
          context: buildContext(),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json();
        addChatMessage({ role: 'assistant', content: `❌ ${data.error || '请求失败'}` });
        setLoading(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        addChatMessage({ role: 'assistant', content: '❌ 无法读取响应流' });
        setLoading(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6);

          if (payload === '[DONE]') {
            setStreamingContent((prev) => {
              if (prev) addChatMessage({ role: 'assistant', content: prev });
              return '';
            });
            continue;
          }

          try {
            const { text, error } = JSON.parse(payload);
            if (error) {
              setStreamingContent((prev) => {
                if (prev) addChatMessage({ role: 'assistant', content: `❌ ${error}` });
                return '';
              });
            } else if (text) {
              setStreamingContent((prev) => prev + text);
            }
          } catch { /* skip malformed JSON */ }
        }
      }

      // Flush remaining streaming content
      setStreamingContent((prev) => {
        if (prev) addChatMessage({ role: 'assistant', content: prev });
        return '';
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      addChatMessage({ role: 'assistant', content: '❌ 网络请求失败，请检查网络连接。' });
    } finally {
      setLoading(false);
      setStreamingContent('');
      abortRef.current = null;
      startCooldown();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="flex flex-col h-[420px]">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1" aria-live="polite">
        {messages.length === 0 && !streamingContent && (
          <div className="text-center text-stone-500 text-xs py-8">
            <p className="text-3xl mb-2">🤖</p>
            <p className="mb-3">AI 数学助教</p>
            <p className="text-[10px] leading-relaxed px-2">
              我可以帮你理解当前正在查看的数学/物理概念。
              <br />
              试试下面的快捷问题，或直接输入你的疑问。
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed markdown-body ${
                msg.role === 'user'
                  ? 'bg-brass/20 text-brass border border-brass/30'
                  : 'bg-ink-800 text-slate-300 border border-ink-600/50'
              }`}
            >
              {msg.role === 'assistant' ? (
                <ReactMarkdown
                  remarkPlugins={[remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                  components={{
                    code({ className, children, ...props }) {
                      const isInline = !className;
                      if (isInline) {
                        return <code className="bg-ink-900/60 px-1 py-0.5 rounded text-[10px]" {...props}>{children}</code>;
                      }
                      return <code className={className} {...props}>{children}</code>;
                    },
                    p({ children }) {
                      return <p className="mb-1 last:mb-0">{children}</p>;
                    },
                    ul({ children }) {
                      return <ul className="list-disc pl-4 mb-1 space-y-0.5">{children}</ul>;
                    },
                    ol({ children }) {
                      return <ol className="list-decimal pl-4 mb-1 space-y-0.5">{children}</ol>;
                    },
                  }}
                >
                  {msg.content}
                </ReactMarkdown>
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}

        {/* Streaming message */}
        {streamingContent && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed bg-ink-800 text-slate-300 border border-ink-600/50">
              {streamingContent}
              <span className="inline-block w-1 h-3 bg-brass ml-0.5 animate-pulse" />
            </div>
          </div>
        )}

        {loading && !streamingContent && (
          <div className="flex justify-start">
            <div className="bg-ink-800 rounded-xl px-3 py-2 border border-ink-600/50">
              <div className="flex gap-1.5 items-center">
                <span className="w-1.5 h-1.5 bg-brass rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-brass rounded-full animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 bg-brass rounded-full animate-bounce [animation-delay:0.3s]" />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Preset questions */}
      {messages.length === 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {questions.map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              disabled={loading}
              className="text-[10px] px-2.5 py-1.5 rounded-full bg-ink-800 border border-ink-600/40 text-slate-400 hover:text-brass hover:border-brass/40 transition-colors text-left"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="flex gap-2 mt-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            loading
              ? '思考中...'
              : cooldownRemaining > 0
                ? `请等待 ${(cooldownRemaining / 1000).toFixed(1)}s...`
                : '输入问题...'
          }
          disabled={loading || cooldownRemaining > 0}
          className="flex-1 bg-ink-800 border border-ink-600/50 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-stone-600 focus:outline-none focus:border-brass/40 transition-colors"
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={loading || !input.trim() || cooldownRemaining > 0}
          className="px-3 py-2 rounded-lg bg-brass/20 border border-brass/30 text-brass text-xs hover:bg-brass/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          发送
        </button>
      </div>
    </div>
  );
}
