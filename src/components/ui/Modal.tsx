import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  tone?: 'default' | 'blue' | 'chatgpt';
  hideHeader?: boolean;
  containerClassName?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
  tone = 'default',
  hideHeader = false,
  containerClassName = '',
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4 dark:bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-modal-in w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto shadow-2xl ${
          tone === 'chatgpt'
            ? 'overflow-hidden rounded-t-2xl border border-slate-200 bg-white text-slate-900 sm:rounded-2xl dark:border-white/15 dark:bg-[#111A28] dark:text-slate-100'
            : tone === 'blue'
              ? 'rounded-t-lg border-2 border-[#163A5C] bg-[#265C8F] text-white sm:rounded-lg dark:border-sky-400 dark:bg-[#13294B] dark:text-slate-100'
              : 'rounded-t-lg border border-slate-200 bg-white sm:rounded-lg dark:border-slate-700 dark:bg-[#181C24]'
        } ${containerClassName}`}
      >
        {hideHeader ? (
          <h2 id="modal-title" className="sr-only">
            {title}
          </h2>
        ) : (
          <div
            className={`sticky top-0 z-10 flex items-start justify-between gap-4 px-5 py-4 backdrop-blur-sm sm:px-6 ${
              tone === 'blue'
                ? 'border-b border-white/20 bg-[#265C8F]/95 dark:border-sky-700/60 dark:bg-[#13294B]/95'
                : 'border-b border-slate-200/80 bg-white/95 dark:border-slate-800 dark:bg-[#181C24]/95'
            }`}
          >
            <div className="min-w-0">
              <h2
                id="modal-title"
                className={`text-lg font-bold ${
                  tone === 'blue' ? 'text-white' : 'text-[#0F172A] dark:text-slate-100'
                }`}
              >
                {title}
              </h2>
              {subtitle && (
                <p
                  className={`mt-0.5 text-sm ${
                    tone === 'blue' ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors ${
                tone === 'blue'
                  ? 'text-sky-100 hover:bg-white/15 hover:text-white'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-[#0F172A] dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className={hideHeader ? '' : 'px-5 py-5 sm:px-6'}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}
