import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import type { LessonRecord } from '../../types/domain';
import { getAvailableLessonMonths, getStudentMonthlyAbsences } from '../../utils/calculations';
import { useLanguage, type AppLang } from '../../i18n/translations';

const MONTH_NAMES: Record<AppLang, string[]> = {
  az: [
    'Yanvar',
    'Fevral',
    'Mart',
    'Aprel',
    'May',
    'İyun',
    'İyul',
    'Avqust',
    'Sentyabr',
    'Oktyabr',
    'Noyabr',
    'Dekabr',
  ],
  ru: [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

function formatYearMonthLabel(ym: string, lang: AppLang): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return ym;
  return `${MONTH_NAMES[lang][m - 1]} ${y}`;
}

interface MonthlyAbsencePickerProps {
  studentId: string;
  lessons: LessonRecord[];
  studentName?: string;
  compact?: boolean;
}

/**
 * Displays a student's missed-lesson count for a chosen month with a calendar-icon button
 * that opens a portal-mounted month selector popover above all backdrop-filter cards.
 */
export function MonthlyAbsencePicker({
  studentId,
  lessons,
  studentName,
  compact = false,
}: MonthlyAbsencePickerProps) {
  const { lang, t } = useLanguage();
  const availableMonths = getAvailableLessonMonths(lessons);
  const initialMonth = availableMonths[0] || '2026-12';

  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
  const [pickerYear, setPickerYear] = useState<number>(() => Number(initialMonth.slice(0, 4)) || 2026);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top?: number; bottom?: number; left: number }>({
    top: 0,
    left: 0,
  });

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = 320;
    const estimatedHeight = 236;
    const maxLeft = Math.max(8, window.innerWidth - menuWidth - 12);
    const spaceBelow = window.innerHeight - rect.bottom - 10;
    const spaceAbove = rect.top - 10;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    setCoords({
      top: openUpward ? undefined : rect.bottom + 8,
      bottom: openUpward ? window.innerHeight - rect.top + 8 : undefined,
      left: Math.min(rect.left, maxLeft),
    });
  };

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || dialogRef.current?.contains(target)) {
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
  }, [open]);

  const absencesCount = getStudentMonthlyAbsences(studentId, lessons, selectedMonth);
  const monthLabel = formatYearMonthLabel(selectedMonth, lang);

  return (
    <>
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${
          compact ? '' : 'th-card p-4 sm:p-5'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={t('selectMonthLabel')}
            aria-expanded={open}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-bold text-[#1E4B75] transition-colors hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-950/70"
          >
            <Calendar className="h-4 w-4 shrink-0 text-[#265C8F] dark:text-sky-400" />
            <span>{monthLabel}</span>
          </button>

          <div className="min-w-0">
            {studentName && (
              <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
                {studentName}
              </p>
            )}
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {t('monthlyAbsencesLabel')}
            </p>
          </div>
        </div>

        <span
          className={`font-mono-num shrink-0 rounded-md px-3.5 py-1.5 text-base font-extrabold ${
            absencesCount > 0
              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
          }`}
        >
          {absencesCount}
        </span>
      </div>

      {open &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-label={t('selectMonthLabel')}
            style={{
              top: coords.top !== undefined ? `${coords.top}px` : undefined,
              bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
              left: `${coords.left}px`,
            }}
            className="animate-dropdown-in fixed z-[80] w-80 max-w-[calc(100vw-24px)] rounded-xl border border-slate-200/90 bg-white/95 p-3.5 shadow-xl ring-1 ring-slate-900/5 backdrop-blur-md dark:border-slate-700 dark:bg-[#1B202A]/95 dark:ring-white/10"
          >
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPickerYear((y) => y - 1)}
                aria-label="Əvvəlki il"
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-mono-num text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {pickerYear}
              </span>
              <button
                type="button"
                onClick={() => setPickerYear((y) => y + 1)}
                aria-label="Sonrakı il"
                className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {MONTH_NAMES[lang].map((name, idx) => {
                const ym = `${pickerYear}-${String(idx + 1).padStart(2, '0')}`;
                const isSelected = selectedMonth === ym;
                const hasLessons = availableMonths.includes(ym);
                return (
                  <button
                    key={ym}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(ym);
                      setOpen(false);
                    }}
                    className={`relative rounded-lg px-2 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'btn-primary'
                        : hasLessons
                          ? 'bg-sky-50/75 text-[#1E4B75] hover:bg-sky-100 dark:bg-sky-950/40 dark:text-sky-200 dark:hover:bg-sky-950/60'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {name}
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
