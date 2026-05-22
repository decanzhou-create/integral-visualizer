'use client';

type Panel = 'left' | 'right';

interface Props {
  onToggle: (panel: Panel) => void;
}

export default function HamburgerMenu({ onToggle }: Props) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex gap-3 lg:hidden">
      {/* Info / Right panel button */}
      <button
        onClick={() => onToggle('right')}
        className="min-h-[48px] min-w-[48px] rounded-full bg-ink-800/90 backdrop-blur border border-ink-600
                   text-stone-300 hover:text-brass hover:border-brass
                   flex items-center justify-center shadow-lg shadow-black/30
                   transition-all active:scale-95"
        aria-label="展开信息面板"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="16" x2="12" y2="12"/>
          <line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
      </button>

      {/* Menu / Left panel button */}
      <button
        onClick={() => onToggle('left')}
        className="min-h-[56px] min-w-[56px] rounded-full bg-brass/90 backdrop-blur
                   text-white shadow-lg shadow-amber-700/20
                   flex items-center justify-center
                   transition-all active:scale-95"
        aria-label="展开设置面板"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="4" y1="6" x2="20" y2="6"/>
          <line x1="4" y1="12" x2="20" y2="12"/>
          <line x1="4" y1="18" x2="20" y2="18"/>
        </svg>
      </button>
    </div>
  );
}
