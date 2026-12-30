import { useEffect, useId, useRef } from 'react';

export default function ConfirmModal({
  isOpen,
  tag = 'CONFIRM ACTION',
  title,
  description,
  previewTitle,
  previewText,
  thumbnailUrl,
  thumbnailAlt,
  note = 'This action cannot be undone.',
  confirmLabel = 'YES, DELETE',
  confirmingLabel = 'DELETING...',
  cancelLabel = 'CANCEL',
  loading = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  const cancelBtnRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!isOpen) return;
    // Default focus to CANCEL so accidental Enter does not confirm deletion
    cancelBtnRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    // Lock body scroll while dialog is open
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !loading) {
        onCancel?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !loading) {
      onCancel?.();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.45)' }}
      onClick={handleBackdropClick}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-md bg-[#F8F8F6] border border-[#111111] p-6 sm:p-7"
      >
        <span className="inline-block px-2 py-0.5 border border-[#111111] bg-[#EAE3D9] font-mono text-[10px] uppercase tracking-[0.16em] text-[#111111]">
          {tag}
        </span>

        <h2
          id={titleId}
          className="mt-4 font-pixel text-xl sm:text-2xl uppercase leading-tight text-[#111111]"
        >
          {title}
        </h2>

        <div id={descId} className="mt-4 space-y-3">
          {description && (
            <p className="font-mono text-xs text-[#666666] leading-relaxed">{description}</p>
          )}

          {(thumbnailUrl || previewTitle || previewText) && (
            <div className="border border-[#111111] bg-white p-3 flex items-start gap-3">
              {thumbnailUrl && (
                <img
                  src={thumbnailUrl}
                  alt={thumbnailAlt || previewTitle || 'Recipe thumbnail'}
                  className="w-14 h-14 object-cover border border-[#111111] shrink-0 bg-[#EFECE6]"
                />
              )}
              <div className="min-w-0 flex-1">
                {previewTitle && (
                  <p className="font-pixel text-xs uppercase leading-snug text-[#111111] break-words">
                    {previewTitle}
                  </p>
                )}
                {previewText && (
                  <p className="mt-1 font-mono text-xs text-[#666666] leading-relaxed line-clamp-3 break-words">
                    {previewText}
                  </p>
                )}
              </div>
            </div>
          )}

          {note && (
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8B2E2E]">
              {note}
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 border border-[#8B2E2E] bg-white px-3 py-2.5 font-mono text-xs text-[#8B2E2E]"
          >
            {error}
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-[#111111] flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={loading}
            onClick={() => onCancel?.()}
            className="px-5 py-2.5 border border-[#111111] bg-[#F8F8F6] text-[#111111] font-mono text-xs uppercase tracking-[0.14em] hover:bg-[#EAE3D9] transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => onConfirm?.()}
            className="px-5 py-2.5 border border-[#111111] bg-[#8B2E2E] text-[#F8F8F6] font-mono text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#6E2222] transition-colors disabled:opacity-60"
          >
            {loading ? confirmingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
