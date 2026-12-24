import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectMenuProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  compact?: boolean;
  className?: string;
}

export function SelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  compact = false,
  className = '',
}: SelectMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    minWidth: number;
  }>({
    top: 0,
    left: 0,
    minWidth: 160,
  });

  const selected = options.find((o) => o.value === value) || options[0];

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, compact ? 104 : 196);
    const maxLeft = Math.max(8, window.innerWidth - menuWidth - 12);
    const estimatedHeight = Math.min(288, options.length * 40 + 16);
    const spaceBelow = window.innerHeight - rect.bottom - 10;
    const spaceAbove = rect.top - 10;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    setCoords({
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
      left: Math.min(rect.left, maxLeft),
      minWidth: menuWidth,
    });
  };

  useLayoutEffect(() => {
    if (open) updatePosition();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, compact]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleScrollOrResize = () => updatePosition();

    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white text-[#0F172A] shadow-xs transition-all duration-150 hover:border-[#265C8F]/50 hover:bg-slate-50/90 active:scale-[1.01] dark:border-slate-700 dark:bg-[#1E232E] dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#252B38] ${
          compact
            ? 'h-10 px-3 text-xs font-bold uppercase'
            : 'min-h-[42px] px-3.5 py-2 text-sm font-semibold'
        } ${open ? 'border-[#265C8F] ring-2 ring-[#265C8F]/15 dark:border-sky-400' : ''} ${className}`}
      >
        <span className="truncate">{selected?.label || value}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 dark:text-slate-400 ${
            open ? 'rotate-180 text-[#265C8F] dark:text-sky-400' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              top: coords.top !== undefined ? `${coords.top}px` : undefined,
              bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
              left: `${coords.left}px`,
              minWidth: `${coords.minWidth}px`,
            }}
            className="animate-dropdown-in fixed z-[80] max-h-72 overflow-y-auto rounded-xl border border-slate-200/90 bg-white/95 p-1.5 shadow-xl ring-1 ring-slate-900/5 backdrop-blur-md dark:border-slate-700 dark:bg-[#1B202A]/95 dark:ring-white/10"
          >
            <div className="space-y-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      isSelected
                        ? 'bg-sky-50 font-bold text-[#1E4B75] dark:bg-sky-950/70 dark:text-sky-300'
                        : 'font-medium text-slate-700 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-[#265C8F] dark:text-sky-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
