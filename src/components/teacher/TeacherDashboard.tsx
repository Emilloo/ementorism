import { Users, Layers, CalendarCheck, Clock } from 'lucide-react';
import type { AppDatabase } from '../../types/domain';
import { calculateTeacherOverview, formatAzDate } from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';

interface TeacherDashboardProps {
  db: AppDatabase;
  onNavigate: (tab: string) => void;
  onOpenGroup: (groupId: string) => void;
  onStartAttendanceForGroup: (groupId: string) => void;
}

export function TeacherDashboard({
  db,
  onNavigate,
  onOpenGroup,
  onStartAttendanceForGroup,
}: TeacherDashboardProps) {
  const { t } = useLanguage();
  const todayStr = '2026-12-09';
  const overview = calculateTeacherOverview(db, 2026, 12);
  const todayWeekday = 'Çərşənbə';
  const todaysGroups = db.groups.filter(
    (g) => g.isActive && g.lessonDays.includes(todayWeekday),
  );

  return (
    <div className="space-y-6">
      {/* 3 Simple Stat Cards */}
      <section aria-label="Statistika" className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('students')}
          className="th-card-interactive relative overflow-hidden p-6 text-left hover:border-sky-300 dark:hover:border-sky-500/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold text-slate-600 dark:text-slate-300">
              {t('statStudents')}
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="font-mono-num mt-3 text-4xl font-extrabold text-slate-900 dark:text-slate-100">
            {overview.totalStudents}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('groups')}
          className="th-card-interactive relative overflow-hidden p-6 text-left hover:border-indigo-300 dark:hover:border-indigo-500/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold text-slate-600 dark:text-slate-300">
              {t('statGroups')}
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Layers className="h-5 w-5" />
            </div>
          </div>
          <p className="font-mono-num mt-3 text-4xl font-extrabold text-slate-900 dark:text-slate-100">
            {overview.activeGroupsCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('archive')}
          className="th-card-interactive relative overflow-hidden p-6 text-left hover:border-teal-300 dark:hover:border-teal-500/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold text-slate-600 dark:text-slate-300">
              {t('statLessonsMonth')}
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <CalendarCheck className="h-5 w-5" />
            </div>
          </div>
          <p className="font-mono-num mt-3 text-4xl font-extrabold text-slate-900 dark:text-slate-100">
            {overview.lessonsThisMonthCount}
          </p>
        </button>
      </section>

      {/* Today's Lessons — Flat divided rows inside card */}
      <section className="th-card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-4 dark:border-white/10">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t('todaysLessons')}</h2>
          <span className="font-mono-num text-sm font-semibold text-slate-600 dark:text-slate-300">
            {formatAzDate(todayStr)}
          </span>
        </div>

        {todaysGroups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CalendarCheck className="h-9 w-9 text-slate-300 dark:text-slate-600" />
            <p className="mt-2.5 text-base font-semibold text-slate-600 dark:text-slate-400">
              {t('noLessonsToday')}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-white/10">
            {todaysGroups.map((group) => (
              <div
                key={group.id}
                className="flex flex-col justify-between gap-3 py-4 first:pt-4 last:pb-1 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <span className="font-mono-num shrink-0 rounded-md bg-sky-100/90 px-3 py-1.5 text-base font-bold text-[#1E4B75] dark:bg-sky-950/60 dark:text-sky-200">
                    {group.startTime}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenGroup(group.id)}
                    className="truncate text-left text-lg font-bold text-slate-900 hover:text-[#265C8F] dark:text-slate-100 dark:hover:text-sky-300"
                  >
                    {group.name}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onStartAttendanceForGroup(group.id)}
                  className="btn-primary inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-5 py-2 text-sm font-bold"
                >
                  <Clock className="h-4 w-4" />
                  <span>{t('attendanceBtn')}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
