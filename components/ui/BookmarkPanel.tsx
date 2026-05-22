'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import type { VisualizationMode } from '@/lib/types';

const MODE_LABELS: Record<VisualizationMode, string> = {
  'integral': '积分',
  'vector-field': '向量场',
  'line-integral': '曲线积分',
  'surface-integral': '曲面积分',
};

const MODE_ICONS: Record<VisualizationMode, string> = {
  'integral': '∫',
  'vector-field': '⇀',
  'line-integral': '∮',
  'surface-integral': '∯',
};

export default function BookmarkPanel() {
  const bookmarks = useStore((s) => s.bookmarks);
  const addBookmark = useStore((s) => s.addBookmark);
  const removeBookmark = useStore((s) => s.removeBookmark);
  const restoreBookmark = useStore((s) => s.restoreBookmark);
  const pushHistory = useStore((s) => s.pushHistory);
  const [name, setName] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importJson, setImportJson] = useState('');

  const handleSave = () => {
    const n = name.trim() || new Date().toLocaleString('zh-CN');
    pushHistory();
    addBookmark(n);
    setName('');
  };

  const handleRestore = (id: string) => {
    pushHistory();
    restoreBookmark(id);
  };

  const handleExport = () => {
    const json = JSON.stringify(bookmarks, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `integral-bookmarks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importJson);
      if (!Array.isArray(parsed)) return;
      parsed.forEach((bm) => {
        if (bm.id && bm.name && bm.state) {
          useStore.setState((s) => ({
            bookmarks: [...s.bookmarks.filter((b) => b.id !== bm.id), bm],
          }));
        }
      });
      setImportJson('');
      setShowImport(false);
    } catch { /* invalid JSON */ }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-purple-300 tracking-wide border-b border-purple-900/30 pb-2">
          书签
        </h2>
        <span className="text-[10px] text-slate-500">{bookmarks.length} 个</span>
      </div>

      {/* Save */}
      <div className="flex gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          placeholder="书签名称..."
          className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200
                     focus:outline-none focus:border-purple-500 font-mono placeholder:text-slate-600"
        />
        <button
          onClick={handleSave}
          className="min-h-[44px] min-w-[60px] bg-purple-600 hover:bg-purple-500 text-white rounded-lg px-4
                     text-sm font-medium transition-colors active:scale-95"
        >
          保存
        </button>
      </div>

      {/* Bookmark list */}
      {bookmarks.length === 0 ? (
        <p className="text-xs text-slate-600 text-center py-4">暂无书签，保存当前状态以便后续恢复</p>
      ) : (
        <div className="space-y-2 max-h-[320px] overflow-y-auto">
          {[...bookmarks]
            .sort((a, b) => b.createdAt - a.createdAt)
            .map((bm) => (
              <div
                key={bm.id}
                className="bg-slate-800 rounded-lg p-3 flex items-center justify-between group
                           hover:bg-slate-700/50 transition-colors"
              >
                <button
                  onClick={() => handleRestore(bm.id)}
                  className="flex-1 text-left min-h-[44px] flex items-center gap-3"
                >
                  <span className="text-lg" title={MODE_LABELS[bm.state.visualizationMode]}>
                    {MODE_ICONS[bm.state.visualizationMode]}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-slate-200 truncate">{bm.name}</p>
                    <p className="text-[10px] text-slate-500">
                      {MODE_LABELS[bm.state.visualizationMode]} · {new Date(bm.createdAt).toLocaleString('zh-CN')}
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => removeBookmark(bm.id)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center
                             text-slate-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                  aria-label="删除书签"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            ))}
        </div>
      )}

      {/* Import / Export */}
      <div className="flex gap-2 pt-2 border-t border-slate-800">
        <button
          onClick={handleExport}
          disabled={bookmarks.length === 0}
          className="flex-1 min-h-[40px] bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-400
                     hover:text-white hover:border-slate-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          导出 JSON
        </button>
        <button
          onClick={() => setShowImport(!showImport)}
          className="flex-1 min-h-[40px] bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-400
                     hover:text-white hover:border-slate-600 transition-colors"
        >
          导入 JSON
        </button>
      </div>

      {/* Import textarea */}
      {showImport && (
        <div className="space-y-2">
          <textarea
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder="粘贴 JSON..."
            rows={4}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200
                       focus:outline-none focus:border-purple-500 font-mono resize-none placeholder:text-slate-600"
          />
          <button
            onClick={handleImport}
            className="w-full min-h-[40px] bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg
                       text-sm font-medium transition-colors active:scale-95"
          >
            确认导入
          </button>
        </div>
      )}
    </div>
  );
}
