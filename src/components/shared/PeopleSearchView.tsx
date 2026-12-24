import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Mail, Phone, Search, Users } from 'lucide-react';
import type { AppDatabase, UserAccount, UserRole } from '../../types/domain';
import { useLanguage } from '../../i18n/translations';
import { UserAvatar } from '../ui/BrandMark';
import { AchievementsPanel } from './AchievementsPanel';

interface PeopleSearchViewProps {
  db: AppDatabase;
  query: string;
  onQueryChange: (q: string) => void;
}

/**
 * Global people directory & public account viewer (accessible from the bottom-left
 * sidebar search). Distinct from the teacher's group-activity StudentProfileView:
 * displays a person's general Mentorism account, bio, avatar, and public achievements.
 */
export function PeopleSearchView({ db, query, onQueryChange }: PeopleSearchViewProps) {
  const { t } = useLanguage();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const ROLE_NAMES: Record<UserRole, string> = {
    teacher: t('roleTeacher'),
    student: t('roleStudent'),
    student_admin: t('roleStudentAdmin'),
    parent: t('roleParent'),
  };

  // Build unified directory of public accounts (teachers + students + student admins)
  const directoryUsers = useMemo<UserAccount[]>(() => {
    const accounts: UserAccount[] = db.users.filter((u) => u.role !== 'parent');
    const coveredStudentIds = new Set(
      accounts.map((u) => u.linkedStudentId).filter(Boolean) as string[],
    );

    for (const stu of db.students) {
      if (coveredStudentIds.has(stu.id)) continue;
      accounts.push({
        id: `public-${stu.id}`,
        fullName: stu.fullName,
        email: stu.email,
        passwordHash: '',
        role: 'student',
        phone: stu.phone || undefined,
        grade: 'Şagird',
        linkedStudentId: stu.id,
        linkedGroupId: stu.groupId,
        createdAt: stu.joinedAt,
      });
    }

    return accounts.sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [db.users, db.students]);

  const filtered = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return directoryUsers;
    return directoryUsers.filter((u) => u.fullName.toLowerCase().includes(clean));
  }, [directoryUsers, query]);

  const selectedAccount = selectedUserId
    ? directoryUsers.find((u) => u.id === selectedUserId) || null
    : null;

  if (selectedAccount) {
    const canHaveAchievements = selectedAccount.role !== 'parent';
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="th-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setSelectedUserId(null)}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#265C8F] hover:underline dark:text-sky-400"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t('navSearch')}</span>
            </button>

            <div className="flex min-w-0 items-center gap-4">
              <UserAvatar
                name={selectedAccount.fullName}
                size="lg"
                avatarId={selectedAccount.avatarId}
                photoDataUrl={selectedAccount.photoDataUrl}
                plan={selectedAccount.plan}
              />
              <div className="min-w-0">
                <h2 className="truncate text-xl font-extrabold text-slate-900 dark:text-slate-100">
                  {selectedAccount.fullName}
                </h2>
                <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                  {ROLE_NAMES[selectedAccount.role]}
                </p>
              </div>
            </div>
          </div>
        </section>

        {(selectedAccount.grade || selectedAccount.bio || selectedAccount.email || selectedAccount.phone) && (
          <section className="th-card space-y-4 p-5 sm:p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t('publicProfileAbout')}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              {selectedAccount.grade && (
                <div className="flex items-center gap-3 rounded-lg border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                  <BookOpen className="h-4 w-4 shrink-0 text-[#265C8F] dark:text-sky-400" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t('gradeField')}
                    </p>
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {selectedAccount.grade}
                    </p>
                  </div>
                </div>
              )}

              {selectedAccount.email && (
                <div className="flex items-center gap-3 rounded-lg border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                  <Mail className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t('email')}
                    </p>
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {selectedAccount.email}
                    </p>
                  </div>
                </div>
              )}

              {selectedAccount.phone && (
                <div className="flex items-center gap-3 rounded-lg border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                  <Phone className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t('phone')}
                    </p>
                    <p className="font-mono-num truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {selectedAccount.phone}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {selectedAccount.bio && (
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/90 p-4 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('bioField')}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {selectedAccount.bio}
                </p>
              </div>
            )}
          </section>
        )}

        {canHaveAchievements && <AchievementsPanel user={selectedAccount} readOnly />}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="th-card p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label={t('searchPeoplePlaceholder')}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t('searchPeoplePlaceholder')}
            className="th-input w-full py-3 pl-10 pr-4 text-base"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="th-card flex flex-col items-center justify-center p-12 text-center">
          <Users className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
            {t('noPeopleFound')}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setSelectedUserId(person.id)}
              className="th-card-interactive flex items-center gap-3.5 p-4 text-left"
            >
              <UserAvatar
                name={person.fullName}
                size="lg"
                avatarId={person.avatarId}
                photoDataUrl={person.photoDataUrl}
                plan={person.plan}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                  {person.fullName}
                </p>
                <p className="mt-0.5 truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                  {ROLE_NAMES[person.role]}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
