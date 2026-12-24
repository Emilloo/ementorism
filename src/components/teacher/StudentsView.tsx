import { useState } from 'react';
import { Search, UserPlus, Users } from 'lucide-react';
import type { AppDatabase, PlanTier } from '../../types/domain';
import {
  calculateGroupRanking,
  calculateStudentStats,
  canAddStudentUnderPlan,
} from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';
import { UserAvatar } from '../ui/BrandMark';
import { SelectMenu } from '../ui/SelectMenu';
import { AddStudentModal } from '../shared/AddStudentModal';
import { PlanLimitNotice } from '../shared/PlanLimitNotice';

type StudentSort = 'default' | 'att_desc' | 'att_asc' | 'act_desc' | 'subj_desc';

interface StudentsViewProps {
  db: AppDatabase;
  plan?: PlanTier;
  onOpenPlans?: () => void;
  onOpenStudent: (studentId: string) => void;
  onAddStudent: (input: {
    groupId: string;
    fullName: string;
    email: string;
    phone: string;
    parentName: string;
    parentPhone: string;
  }) => void;
}

export function StudentsView({
  db,
  plan,
  onOpenPlans,
  onOpenStudent,
  onAddStudent,
}: StudentsViewProps) {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [sortBy, setSortBy] = useState<StudentSort>('default');
  const [addOpen, setAddOpen] = useState(false);

  const studentLimit = canAddStudentUnderPlan(db, plan);

  const rankingByStudentId = new Map<string, { ratingScore: number; avgExam: number | null }>();
  for (const grp of db.groups) {
    const ranks = calculateGroupRanking(
      grp.id,
      db.students,
      db.lessons,
      db.homeworks,
      db.submissions,
      db.examResults || [],
    );
    for (const r of ranks) {
      rankingByStudentId.set(r.student.id, {
        ratingScore: r.ratingScore,
        avgExam: r.averageExamScore,
      });
    }
  }

  const enriched = db.students
    .filter((stu) => {
      if (groupFilter !== 'all' && stu.groupId !== groupFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      return stu.fullName.toLowerCase().includes(q);
    })
    .map((stu) => {
      const stats = calculateStudentStats(
        stu.id,
        stu.groupId,
        db.lessons,
        db.homeworks,
        db.submissions,
      );
      const rankInfo = rankingByStudentId.get(stu.id);
      return {
        stu,
        stats,
        activityScore: rankInfo?.ratingScore ?? stats.preparationPercentage,
        subjectScore: rankInfo?.avgExam ?? 0,
      };
    });

  enriched.sort((a, b) => {
    switch (sortBy) {
      case 'att_desc':
        return b.stats.attendancePercentage - a.stats.attendancePercentage;
      case 'att_asc':
        return a.stats.attendancePercentage - b.stats.attendancePercentage;
      case 'act_desc':
        return b.activityScore - a.activityScore;
      case 'subj_desc':
        return b.subjectScore - a.subjectScore;
      default:
        return a.stu.fullName.localeCompare(b.stu.fullName);
    }
  });

  const groupOptions = [
    { value: 'all', label: t('allGroups') },
    ...db.groups.map((grp) => ({ value: grp.id, label: grp.name })),
  ];

  const sortOptions = [
    { value: 'default', label: t('sortByDefault') },
    { value: 'att_desc', label: t('sortByAttendanceDesc') },
    { value: 'att_asc', label: t('sortByAttendanceAsc') },
    { value: 'act_desc', label: t('sortByActivityDesc') },
    { value: 'subj_desc', label: t('sortBySubjectScoreDesc') },
  ];

  return (
    <div className="space-y-6">
      <div className="th-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[180px] flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label={t('searchNamePlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchNamePlaceholder')}
              className="th-input w-full py-2.5 pl-10 pr-4 text-sm"
            />
          </div>

          <SelectMenu
            ariaLabel={t('statGroups')}
            value={groupFilter}
            onChange={setGroupFilter}
            options={groupOptions}
          />

          <SelectMenu
            ariaLabel={t('sortByDefault')}
            value={sortBy}
            onChange={(val) => setSortBy(val as StudentSort)}
            options={sortOptions}
          />
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono-num text-xs font-bold text-slate-600 dark:text-slate-300">
            {studentLimit.current} / {studentLimit.max ?? '∞'}
          </span>
          <button
            type="button"
            disabled={!studentLimit.allowed}
            onClick={() => setAddOpen(true)}
            className="btn-primary inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            <span>{t('newStudent')}</span>
          </button>
        </div>
      </div>

      {!studentLimit.allowed && (
        <PlanLimitNotice
          message={`Cari planda maksimum ${studentLimit.max} şagird əlavə etmək olar. Limiti artırmaq üçün planı yüksəldin.`}
          onOpenPlans={onOpenPlans}
        />
      )}

      {/* Large Circles Grid: big colorful circular profile badge + Full Name ONLY underneath */}
      {enriched.length === 0 ? (
        <div className="th-card flex flex-col items-center justify-center p-12 text-center">
          <Users className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
            {t('noStudentsFound')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {enriched.map(({ stu }) => (
            <button
              key={stu.id}
              type="button"
              onClick={() => onOpenStudent(stu.id)}
              className="group flex flex-col items-center rounded-lg p-3 text-center transition-transform duration-150 hover:scale-[1.04] active:scale-[1.07] focus-visible:outline-2"
            >
              <div className="transition-transform duration-200 group-hover:scale-105">
                <UserAvatar name={stu.fullName} size="xl" />
              </div>

              <span className="mt-3 line-clamp-2 text-base font-bold leading-snug text-slate-900 dark:text-slate-100">
                {stu.fullName}
              </span>
            </button>
          ))}
        </div>
      )}

      <AddStudentModal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        groups={db.groups}
        onAddStudent={onAddStudent}
      />
    </div>
  );
}
