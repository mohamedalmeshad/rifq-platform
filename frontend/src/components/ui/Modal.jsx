import { useEffect } from 'react';
import { X } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
  full: 'max-w-5xl',
};

export const Modal = ({
  open,
  onClose,
  title,
  subtitle = null,
  size = 'lg',
  isSubmitting = false,
  footer = null,
  children,
}) => {
  useEffect(() => {
    if (!open) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSubmitting, onClose, open]);

  if (!open) return null;

  const maxWidthClass = SIZE_CLASSES[size] || SIZE_CLASSES.lg;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rifq-modal-title"
    >
      <div
        className="fixed inset-0 bg-ink/40"
        onClick={() => {
          if (!isSubmitting) onClose?.();
        }}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full ${maxWidthClass} bg-surface border border-hairline rounded-2xl overflow-hidden my-auto animate-fade-slide`}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-hairline flex items-start justify-between gap-3 bg-canvas">
          <div className="min-w-0">
            <h3 id="rifq-modal-title" className="text-base sm:text-lg font-bold text-ink">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isSubmitting) onClose?.();
            }}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-surface border border-transparent hover:border-hairline disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
            aria-label="إغلاق النافذة"
          >
            <X className="w-4 h-4" strokeWidth={1.65} />
          </button>
        </div>

        <div className="p-5 sm:p-6 max-h-[78vh] overflow-y-auto">{children}</div>

        {footer && (
          <div className="px-5 sm:px-6 py-3.5 border-t border-hairline bg-canvas flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
