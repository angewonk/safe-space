import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-16 md:top-20 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : Info;
        const toneClasses =
          toast.tone === 'error'
            ? 'bg-[#FFF5F5] text-[#8A2C3B] border-[#F0C8CE] dark:bg-[#351F24] dark:text-[#F6B4BF] dark:border-[#5C313A]'
            : toast.tone === 'success'
              ? 'bg-[#F2F8F3] text-[#285437] border-[#CCE2D1] dark:bg-[#1E2E23] dark:text-[#A9D5B5] dark:border-[#324D3A]'
              : 'bg-white text-[#2B2124] border-[#E9DFD7] dark:bg-[#2A2227] dark:text-[#F4EBE6] dark:border-[#41353C]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-fade-soft flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm shadow-lg ${toneClasses}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              aria-label="Dismiss message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
