'use client';

import { useEffect, useState, useCallback, createContext, useContext, type ReactNode } from 'react';
import { useStore } from '@/lib/store';

interface ToastItem {
  id: number;
  message: string;
  type: 'info' | 'success' | 'warning';
}

interface ToastContextType {
  toast: (message: string, type?: ToastItem['type']) => void;
}

const ToastContext = createContext<ToastContextType>({ toast: () => {} });

export const useToast = () => useContext(ToastContext);

let nextId = 0;

function ChangeNotifier() {
  const toast = useToast().toast;

  useEffect(() => {
    let prev = {
      funcExpr: useStore.getState().funcExpr,
      domainConstraint: useStore.getState().domainConstraint,
      bounds: { ...useStore.getState().bounds },
    };

    const unsub = useStore.subscribe((state) => {
      const now = {
        funcExpr: state.funcExpr,
        domainConstraint: state.domainConstraint,
        bounds: { ...state.bounds },
      };

      if (now.funcExpr !== prev.funcExpr) {
        toast(`函数: ${now.funcExpr}`, 'info');
      }

      if (now.domainConstraint !== prev.domainConstraint) {
        if (now.domainConstraint) {
          toast(`区域约束: ${now.domainConstraint}`, 'info');
        } else {
          toast('区域约束已清除', 'success');
        }
      }

      if (
        now.bounds.xMin !== prev.bounds.xMin ||
        now.bounds.xMax !== prev.bounds.xMax ||
        now.bounds.yMin !== prev.bounds.yMin ||
        now.bounds.yMax !== prev.bounds.yMax
      ) {
        const b = now.bounds;
        toast(`积分域: x∈[${b.xMin},${b.xMax}], y∈[${b.yMin},${b.yMax}]`, 'info');
      }

      prev = now;
    });

    return unsub;
  }, [toast]);

  return null;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = nextId++;
    setItems((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 2500);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <ChangeNotifier />
      {/* Toast container — fixed bottom-center */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 pointer-events-none">
        {items.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto animate-slide-up px-4 py-2 rounded-xl text-xs font-medium shadow-lg backdrop-blur-sm
              ${item.type === 'success' ? 'bg-emerald-600/90 text-white' : ''}
              ${item.type === 'warning' ? 'bg-amber-600/90 text-white' : ''}
              ${item.type === 'info' ? 'bg-purple-700/90 text-purple-100' : ''}
            `}
          >
            {item.type === 'success' && '✓ '}
            {item.type === 'warning' && '⚠ '}
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
