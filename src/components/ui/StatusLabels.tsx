import { CheckCircle2, Clock, XCircle, BookCheck, AlertTriangle, HelpCircle } from 'lucide-react';
import type { AttendanceStatus, HomeworkStatus, PreparationStatus } from '../../types/domain';
import { useLanguage } from '../../i18n/translations';

export function AttendanceText({ status }: { status: AttendanceStatus }) {
  const { t } = useLanguage();
  if (status === 'present') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        <span>{t('attPresentHistory')}</span>
      </span>
    );
  }
  if (status === 'late') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
        <Clock className="h-3 w-3 shrink-0" />
        <span>{t('attLate')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
      <XCircle className="h-3 w-3 shrink-0" />
      <span>{t('attAbsent')}</span>
    </span>
  );
}

export function PreparationText({ status }: { status: PreparationStatus }) {
  const { t } = useLanguage();
  if (status === 'prepared') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
        <BookCheck className="h-3 w-3 shrink-0" />
        <span>{t('prepPrepared')}</span>
      </span>
    );
  }
  if (status === 'partially_prepared') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
        <HelpCircle className="h-3 w-3 shrink-0" />
        <span>{t('prepPartial')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
      <AlertTriangle className="h-3 w-3 shrink-0" />
      <span>{t('prepNotPrepared')}</span>
    </span>
  );
}

export function HomeworkStatusText({ status }: { status: HomeworkStatus }) {
  switch (status) {
    case 'reviewed':
      return (
        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3 shrink-0" />
          <span>Yoxlanıldı</span>
        </span>
      );
    case 'submitted':
      return (
        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          <BookCheck className="h-3 w-3 shrink-0" />
          <span>Təhvil verilib</span>
        </span>
      );
    case 'late':
      return (
        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>Gecikmiş</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <Clock className="h-3 w-3 shrink-0" />
          <span>Gözləyir</span>
        </span>
      );
  }
}
