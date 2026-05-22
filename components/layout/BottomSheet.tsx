'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import RightPanel from './RightPanel';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function BottomSheet({ open, onClose }: Props) {
  const [dragY, setDragY] = useState(0);
  const dragging = useRef(false);
  const startY = useRef(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      setDragY(0);
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    dragging.current = true;
    startY.current = e.touches[0].clientY;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!dragging.current) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy > 0) setDragY(dy);
  }, []);

  const handleTouchEnd = useCallback(() => {
    dragging.current = false;
    if (dragY > 120) {
      onClose();
    }
    setDragY(0);
  }, [dragY, onClose]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    dragging.current = true;
    startY.current = e.clientY;
    const handleMove = (ev: MouseEvent) => {
      if (!dragging.current) return;
      const dy = ev.clientY - startY.current;
      if (dy > 0) setDragY(dy);
    };
    const handleUp = () => {
      dragging.current = false;
      if (dragY > 120) onClose();
      setDragY(0);
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
    };
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
  }, [dragY, onClose]);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 lg:hidden ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        ref={sheetRef}
        className={`fixed bottom-0 left-0 right-0 z-50 max-h-[70vh] bg-ink-950/98
                    rounded-t-2xl shadow-2xl shadow-black/50 border-t border-ink-700
                    transition-transform duration-300 ease-out lg:hidden ${
                      open ? 'translate-y-0' : 'translate-y-full'
                    }`}
        style={{ transform: open ? `translateY(${dragY}px)` : undefined }}
      >
        {/* Drag handle */}
        <div
          className="flex justify-center py-3 cursor-grab active:cursor-grabbing touch-none"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
        >
          <div className="w-10 h-1 bg-stone-600 rounded-full" />
        </div>

        {/* Close button */}
        <div className="absolute top-3 right-3">
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-ink-800/80 border border-ink-600
                       text-stone-500 hover:text-white flex items-center justify-center transition-colors"
            aria-label="关闭信息面板"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto px-1 pb-8" style={{ maxHeight: 'calc(70vh - 44px)' }}>
          <RightPanel />
        </div>
      </div>
    </>
  );
}
