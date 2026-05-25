'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { parseNaturalLanguage } from '@/lib/nl-parser';
import type { ParseAPIResponse } from '@/lib/types';

export default function NaturalInput() {
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const { setAll } = useStore();

  const handleParse = async () => {
    const text = input.trim();
    if (!text) return;

    setIsLoading(true);
    setFeedback(null);
    setExplanation(null);

    // Step 1: Try client-side parser
    const clientResult = parseNaturalLanguage(text);

    if (clientResult.success && clientResult.params) {
      setAll(clientResult.params);
      setFeedback({
        ok: true,
        text: clientResult.displayText || '已识别',
      });
      setIsLoading(false);
      return;
    }

    // Step 2: If client parser signals API is needed (or failed), call API
    if (clientResult.needsApi || !clientResult.success) {
      // Show what the client parser detected
      if (clientResult.needsApi && clientResult.error) {
        setFeedback({ ok: false, text: clientResult.error });
      }

      try {
        const res = await fetch('/api/parse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            hint: {
              mode: clientResult.detectedMode,
              coordinateSystem: clientResult.detectedCoordinateSystem,
            },
          }),
        });
        const data: ParseAPIResponse = await res.json();

        if (data.success && data.params) {
          // Filter out null/undefined values to avoid overwriting store defaults
          const cleanParams: Partial<typeof data.params> = {};
          for (const [key, value] of Object.entries(data.params)) {
            if (value !== null && value !== undefined) {
              (cleanParams as Record<string, unknown>)[key] = value;
            }
          }
          setAll(cleanParams);
          setFeedback({
            ok: true,
            text: data.displayText || 'AI 已识别',
          });
          if (data.explanation) {
            setExplanation(data.explanation);
          }
        } else {
          setFeedback({
            ok: false,
            text: data.error || 'AI 解析失败',
          });
        }
      } catch {
        setFeedback({
          ok: false,
          text: '网络请求失败，请检查连接或稍后重试',
        });
      }
    } else {
      setFeedback({
        ok: false,
        text: clientResult.error || '未能识别，请尝试重新描述',
      });
    }

    setIsLoading(false);
  };

  return (
    <div className="space-y-3 mb-5 pb-4 border-b border-purple-900/30">
      <h3 className="text-sm font-bold text-purple-300 flex items-center gap-2">
        <span>💬</span> 自然语言输入
      </h3>

      <textarea
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          setFeedback(null);
          setExplanation(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleParse();
          }
        }}
        disabled={isLoading}
        placeholder="积分: 计算 x^2+y^2 在[-1,1]×[-1,1]的二重积分 | 向量场 F=(-y,x) | 曲线积分 ∮ F·dr 沿圆周 | 曲面积分 球面"
        rows={2}
        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200
                   focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50
                   resize-none placeholder:text-slate-600
                   disabled:opacity-50 disabled:cursor-not-allowed"
      />

      <button
        onClick={handleParse}
        disabled={isLoading}
        className={`w-full py-2 rounded-lg text-xs font-medium transition-all border ${
          isLoading
            ? 'bg-purple-600/30 text-purple-300 border-purple-500/20 cursor-wait animate-pulse'
            : 'bg-purple-600/50 text-purple-200 hover:bg-purple-600 border-purple-500/30'
        }`}
      >
        {isLoading ? '⏳ 解析中，请稍候...' : '🔍 解析并应用'}
      </button>

      {feedback && (
        <p className={`text-xs ${feedback.ok ? 'text-emerald-400' : 'text-red-400'}`}>
          {feedback.text}
        </p>
      )}

      {explanation && (
        <details className="bg-slate-800 rounded-lg p-3">
          <summary className="text-xs text-purple-300 cursor-pointer hover:text-purple-200">
            🤖 AI 推理过程
          </summary>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed whitespace-pre-wrap">
            {explanation}
          </p>
        </details>
      )}

      <details className="text-[10px] text-slate-600">
        <summary className="cursor-pointer hover:text-slate-500">支持格式</summary>
        <ul className="mt-1 space-y-0.5 pl-3 list-disc">
          <li>积分: 计算 x^2+y^2 在 -1,1 × -1,1 上的二重积分</li>
          <li>积分: 三重积分: 1 区域 0,2 × 0,2 × 0,1</li>
          <li>向量场: 向量场 F = (-y, x, 0) 在 -3到3 范围内显示</li>
          <li>曲线积分: ∮ F·dr 沿圆周 x=cos(t), y=sin(t), t从0到2π</li>
          <li>曲面积分: 球面 r(u,v) 通量计算</li>
          <li className="text-purple-400">复杂: 求曲面Z=x²+y²+1上一点M(1,-1,3)处的切平面与曲面Z=x²+y²围成的空间区域</li>
        </ul>
      </details>
    </div>
  );
}
