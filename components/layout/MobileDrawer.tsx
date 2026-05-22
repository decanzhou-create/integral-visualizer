'use client';

import { useEffect } from 'react';
import LeftPanel from './LeftPanel';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function MobileDrawer({ open, onClose }: Props) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 left-0 z-50 h-full w-[300px] max-w-[85vw] bg-ink-950/98 border-r border-ink-700
                    shadow-2xl shadow-black/50 transition-transform duration-300 ease-out lg:hidden ${
                      open ? 'translate-x-0' : '-translate-x-full'
                    }`}
      >
        {/* Close button */}
        <div className="flex justify-end p-3">
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-ink-800 border border-ink-600
                       text-stone-500 hover:text-stone-200 hover:border-ink-500
                       flex items-center justify-center transition-colors"
            aria-label="关闭设置面板"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="h-[calc(100%-56px)] overflow-y-auto">
          <LeftPanel />
        </div>
      </div>
    </>
  );
}
