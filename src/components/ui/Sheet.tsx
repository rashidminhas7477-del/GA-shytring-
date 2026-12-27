import { X } from 'lucide-react';
import React, { useEffect } from 'react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}

export const Sheet: React.FC<SheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidthClass = 'sm:max-w-lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F2F2E]/50 backdrop-blur-[2px] p-0 sm:p-4 no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`animate-sheet-up w-full ${maxWidthClass} max-h-[92dvh] sm:max-h-[88vh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-[#E2E5DF] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#CBD2CC]" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-3.5 sm:py-4 border-b border-[#E2E5DF] shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#0F2F2E] leading-snug truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#52606D] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] -me-2 -my-1.5 flex items-center justify-center rounded-xl text-[#52606D] hover:bg-[#F4F5F2] hover:text-[#0F2F2E] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {/* Sticky footer */}
        {footer && (
          <div className="px-5 py-3.5 border-t border-[#E2E5DF] bg-[#FAFBF9] pb-safe shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
