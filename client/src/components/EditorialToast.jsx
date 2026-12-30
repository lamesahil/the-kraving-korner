import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function EditorialToast({ toast, onDismiss, durationMs = 3000 }) {
  useEffect(() => {
    if (!toast || !toast.title) return;
    const timer = setTimeout(() => {
      onDismiss?.();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [toast, durationMs, onDismiss]);

  if (!toast || !toast.title) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] border border-[#111111] bg-[#F8F8F6] flex items-stretch"
    >
      <div className="bg-[#111111] text-[#F8F8F6] px-3 py-3 flex items-center shrink-0">
        <span className="font-pixel text-[10px] uppercase tracking-wider">OK</span>
      </div>

      <div className="flex-1 px-3.5 py-2.5 min-w-0">
        <p className="font-pixel text-[11px] uppercase text-[#111111]">{toast.title}</p>
        {toast.message && (
          <p className="mt-0.5 font-mono text-[11px] text-[#666666] truncate">{toast.message}</p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss?.()}
        aria-label="Dismiss notification"
        className="px-2.5 border-l border-[#111111]/25 text-[#111111] hover:bg-[#EAE3D9] transition-colors inline-flex items-center justify-center"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
