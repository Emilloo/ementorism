import { UserCheck, UserX, Users } from 'lucide-react';
import type { AppDatabase, JoinRequest, PlanTier } from '../../types/domain';
import { canAddStudentUnderPlan } from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';
import { UserAvatar } from '../ui/BrandMark';
import { PlanLimitNotice } from '../shared/PlanLimitNotice';

interface JoinRequestsViewProps {
  db: AppDatabase;
  plan?: PlanTier;
  onOpenPlans?: () => void;
  onHandleJoinRequest: (requestId: string, action: 'approve' | 'reject') => void;
}

export function JoinRequestsView({
  db,
  plan,
  onOpenPlans,
  onHandleJoinRequest,
}: JoinRequestsViewProps) {
  const { t } = useLanguage();
  const pending = db.joinRequests.filter((r) => r.status === 'pending');
  const studentLimit = canAddStudentUnderPlan(db, plan);

  return (
    <div className="space-y-5">
      {!studentLimit.allowed && pending.length > 0 && (
        <PlanLimitNotice
          message={`Cari planda maksimum ${studentLimit.max} şagird qəbul etmək olar. Yeni şagird təsdiqləmək üçün planı yüksəldin.`}
          onOpenPlans={onOpenPlans}
        />
      )}
      {pending.length === 0 ? (
        <div className="th-card flex flex-col items-center justify-center p-12 text-center">
          <Users className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
            {t('noRequests')}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {pending.map((req: JoinRequest) => (
            <div
              key={req.id}
              className="th-card flex flex-col justify-between gap-4 p-5"
            >
              <div className="flex items-center gap-3.5">
                <UserAvatar name={req.studentName} size="md" />
                <p className="truncate text-lg font-bold text-slate-900 dark:text-slate-100">
                  {req.studentName}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!studentLimit.allowed}
                  onClick={() => onHandleJoinRequest(req.id, 'approve')}
                  className="btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <UserCheck className="h-4 w-4" />
                  <span>{t('approve')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onHandleJoinRequest(req.id, 'reject')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-rose-800/60 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                >
                  <UserX className="h-4 w-4" />
                  <span>{t('reject')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
