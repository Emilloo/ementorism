import { Crown } from 'lucide-react';

interface PlanLimitNoticeProps {
  message: string;
  onOpenPlans?: () => void;
}

export function PlanLimitNotice({ message, onOpenPlans }: PlanLimitNoticeProps) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm font-semibold text-slate-900 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-slate-100"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Crown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" fill="currentColor" />
        <span>{message}</span>
      </div>
      {onOpenPlans && (
        <button
          type="button"
          onClick={onOpenPlans}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
        >
          <Crown className="h-3.5 w-3.5" fill="currentColor" />
          <span>Plans</span>
        </button>
      )}
    </div>
  );
}
