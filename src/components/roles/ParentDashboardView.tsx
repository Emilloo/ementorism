import React, { useState } from 'react';
import {
  Users,
  Award,
  Settings,
  Plus,
  Trophy,
} from 'lucide-react';
import type { AppDatabase, UserAccount, UserProfilePatch, UserRole } from '../../types/domain';
import type { ThemeMode } from '../../utils/theme';
import {
  calculateGroupRanking,
  formatAzDate,
  getAttendanceToneClass,
  getParentIsolatedData,
} from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';
import { AppShell, type NavItem } from '../layout/AppShell';
import { AttendanceText } from '../ui/StatusLabels';
import { Modal } from '../ui/Modal';
import { SettingsView } from '../teacher/SettingsView';
import { OfficialExamsView } from '../shared/OfficialExamsView';
import { PeopleSearchView } from '../shared/PeopleSearchView';
import { ProfileView } from '../shared/ProfileView';
import { SupportView } from '../shared/SupportView';
import { StudentActivityChart } from '../ui/Charts';
import { UserAvatar } from '../ui/BrandMark';
import { SmoothScrollStage } from '../ui/SmoothScrollStage';
import { MonthlyAbsencePicker } from '../shared/MonthlyAbsencePicker';

type ParentSidebarTab = 'children' | 'exams' | 'settings' | 'search' | 'profile' | 'support';
type ChildDetailTab = 'overview' | 'attendance' | 'results' | 'activity';

interface ParentDashboardViewProps {
  db: AppDatabase;
  currentUser: UserAccount;
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  onToggleTheme: () => void;
  onLogout: () => void;
  onSwitchDemoRole: (role: UserRole) => void;
  onUpdateProfile: (patch: UserProfilePatch) => void;
  onAddChildToParent: (studentCode: string) => { ok: boolean; error?: string; studentId?: string };
}

export function ParentDashboardView({
  db,
  currentUser,
  theme,
  onSetTheme,
  onToggleTheme,
  onLogout,
  onSwitchDemoRole,
  onUpdateProfile,
  onAddChildToParent,
}: ParentDashboardViewProps) {
  const { t } = useLanguage();
  const [sidebarTab, setSidebarTab] = useState<ParentSidebarTab>('children');
  const [childTab, setChildTab] = useState<ChildDetailTab>('overview');
  const [peopleSearchQuery, setPeopleSearchQuery] = useState('');

  const childIds =
    currentUser.linkedStudentIds && currentUser.linkedStudentIds.length > 0
      ? currentUser.linkedStudentIds
      : currentUser.linkedStudentId
        ? [currentUser.linkedStudentId]
        : [db.students[0]?.id].filter(Boolean);

  const [selectedChildId, setSelectedChildId] = useState<string>(childIds[0] || '');
  const activeChildId = childIds.includes(selectedChildId) ? selectedChildId : childIds[0] || '';

  const [addChildOpen, setAddChildOpen] = useState(false);
  const [childCode, setChildCode] = useState('');
  const [childErr, setChildErr] = useState('');

  const isolated = getParentIsolatedData(db, activeChildId);

  const navItems: NavItem[] = [
    { id: 'children', label: t('navChildren'), icon: Users },
    { id: 'exams', label: t('navExams'), icon: Award },
    { id: 'settings', label: t('navSettings'), icon: Settings },
  ];

  const handleAddChildSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddChildToParent(childCode);
    if (!res.ok) {
      setChildErr(res.error || 'Kod tapılmadı.');
      return;
    }
    setChildErr('');
    setChildCode('');
    if (res.studentId) setSelectedChildId(res.studentId);
    setAddChildOpen(false);
  };

  if (!isolated) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-slate-600">
        Şagird məlumatı tapılmadı.
      </div>
    );
  }

  const { student, group, stats, lessons } = isolated;
  const ranking = calculateGroupRanking(
    student.groupId,
    db.students,
    db.lessons,
    db.homeworks,
    db.submissions,
    db.examResults || [],
  );
  const myRank = ranking.find((r) => r.student.id === student.id);
  const groupExamResults = (db.examResults || [])
    .filter((r) => r.groupId === student.groupId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const pageTitles: Record<ParentSidebarTab, string> = {
    children: student.fullName,
    exams: t('navExams'),
    settings: t('navSettings'),
    search: t('navSearch'),
    profile: t('navProfile'),
    support: t('navSupport'),
  };

  return (
    <AppShell
      user={currentUser}
      navItems={navItems}
      activeNavId={sidebarTab}
      isProfileActive={sidebarTab === 'profile'}
      isSupportActive={sidebarTab === 'support'}
      isSearchActive={sidebarTab === 'search'}
      searchQuery={peopleSearchQuery}
      onSelectNav={(id) => setSidebarTab(id as ParentSidebarTab)}
      onOpenProfile={() => setSidebarTab('profile')}
      onOpenSupport={() => setSidebarTab('support')}
      onOpenSearch={() => setSidebarTab('search')}
      onSearchQueryChange={setPeopleSearchQuery}
      theme={theme}
      onToggleTheme={onToggleTheme}
      pageTitle={pageTitles[sidebarTab]}
    >
      {sidebarTab === 'children' && (
        <div className="space-y-6">
          <div className="th-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {childIds.map((cid) => {
                const stu = db.students.find((s) => s.id === cid);
                if (!stu) return null;
                const active = stu.id === student.id;
                return (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => setSelectedChildId(stu.id)}
                    className={`inline-flex min-h-[44px] items-center rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                      active
                        ? 'btn-primary'
                        : 'bg-slate-100/90 text-slate-900 hover:bg-slate-200 dark:bg-[#1E232E] dark:text-slate-200 dark:hover:bg-[#252B38]'
                    }`}
                  >
                    {stu.fullName}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setChildErr('');
                setAddChildOpen(true);
              }}
              className="btn-accent inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold"
            >
              <Plus className="h-4 w-4" />
              <span>UŞAQ ƏLAVƏ ET</span>
            </button>
          </div>

          <div className="th-card flex items-center gap-3.5 p-5">
            <UserAvatar name={student.fullName} size="lg" />
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                {student.fullName}
              </h2>
              <p className="text-base font-bold text-indigo-600 dark:text-indigo-300">
                {group?.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'overview', label: 'Ümumi' },
              { id: 'attendance', label: 'Davamiyyət' },
              { id: 'results', label: 'Sınaq Nəticələri' },
              { id: 'activity', label: 'Aktivlik & Reytinq' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChildTab(tab.id as ChildDetailTab)}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                  childTab === tab.id
                    ? 'btn-primary'
                    : 'th-card text-slate-900 hover:border-[#265C8F]/40 hover:bg-white dark:text-slate-200 dark:hover:border-sky-400/40 dark:hover:bg-[#1F2530]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <SmoothScrollStage
            viewKey={childTab}
            index={Math.max(
              0,
              ['overview', 'attendance', 'results', 'activity'].indexOf(childTab),
            )}
            compact
          >
          {childTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="th-card p-5">
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Davamiyyət</p>
                  <p className={`font-mono-num mt-2 text-3xl font-extrabold ${getAttendanceToneClass(stats.attendancePercentage)}`}>
                    {stats.attendancePercentage}%
                  </p>
                </div>
                <div className="th-card p-5">
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Hazırlıq</p>
                  <p className="font-mono-num mt-2 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                    {stats.preparationPercentage}%
                  </p>
                </div>
                <div className="th-card col-span-2 p-5 sm:col-span-1">
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Reytinq</p>
                  <p className="font-mono-num mt-2 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                    #{myRank?.rank || '-'}
                  </p>
                </div>
              </div>

              <section className="th-card p-5 sm:p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Müəllimin qeydi
                </h3>
                <p className="mt-3 rounded-lg border border-slate-200/70 bg-slate-50 p-4 text-base leading-relaxed text-slate-900 dark:border-white/10 dark:bg-[#1E232E] dark:text-slate-200">
                  {student.teacherNotes || 'Hələ qeyd yoxdur.'}
                </p>
              </section>
            </div>
          )}

          {childTab === 'attendance' && (
            <div className="space-y-4">
              <MonthlyAbsencePicker studentId={student.id} lessons={lessons} />
              {lessons.length === 0 ? (
                <div className="th-card p-8 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
                  Hələ dərs tarixçəsi yoxdur.
                </div>
              ) : (
              <div className="th-card divide-y divide-slate-100 overflow-hidden dark:divide-slate-800">
                {lessons.map((les) => {
                  const entry = les.entries[0];
                  if (!entry) return null;
                  return (
                    <div
                      key={les.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
                    >
                      <div>
                        <p className="text-base font-bold text-[#0F172A] dark:text-white">
                          {les.topic}
                        </p>
                        <p className="font-mono-num text-sm text-slate-500 dark:text-slate-400">
                          {formatAzDate(les.date)}
                        </p>
                      </div>
                      <AttendanceText status={entry.attendance} />
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          )}

          {childTab === 'results' && (
            <section className="th-card p-5 space-y-3">
              <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">Sınaq Nəticələri</h3>
              {groupExamResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Award className="h-9 w-9 text-slate-300 dark:text-slate-600" />
                  <p className="mt-2.5 text-base font-medium text-slate-500 dark:text-slate-400">Hələ nəticə yoxdur.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {groupExamResults.map((res) => {
                    const entry = res.entries.find((e) => e.studentId === student.id);
                    if (!entry) return null;
                    return (
                      <div
                        key={res.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                      >
                        <div>
                          <p className="text-base font-bold text-[#0F172A] dark:text-white">
                            {res.examTitle}
                          </p>
                          <p className="font-mono-num text-sm text-slate-500 dark:text-slate-400">
                            {formatAzDate(res.date)}
                          </p>
                        </div>
                        <span className="font-mono-num rounded-md bg-sky-50 px-4 py-2 text-lg font-extrabold text-[#1E4B75] dark:bg-sky-950/50 dark:text-sky-200">
                          {entry.score} / {res.maxScore}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {childTab === 'activity' && (
            <div className="space-y-6">
              <div className="th-card p-5">
                <StudentActivityChart studentId={student.id} lessons={lessons} />
              </div>

              <section className="th-card p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Qrup Reytinqi
                  </h3>
                </div>
                <div className="divide-y divide-slate-200/70 dark:divide-white/10">
                  {ranking.map((item) => {
                    const isMine = item.student.id === student.id;
                    return (
                      <div
                        key={item.student.id}
                        className={`flex items-center justify-between gap-3 rounded-lg px-2 py-3 ${
                          isMine ? 'bg-sky-50/80 dark:bg-sky-950/35' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono-num text-base font-extrabold text-[#265C8F] dark:text-sky-300">
                            #{item.rank}
                          </span>
                          <UserAvatar name={item.student.fullName} size="sm" />
                          <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                            {isMine ? `${item.student.fullName} (Övladınız)` : `Şagird #${item.rank}`}
                          </span>
                        </div>
                        <span className="font-mono-num text-base font-extrabold text-teal-700 dark:text-teal-300">
                          {item.ratingScore} xal
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
          </SmoothScrollStage>
        </div>
      )}

      {sidebarTab === 'exams' && <OfficialExamsView db={db} currentUser={currentUser} />}

      {sidebarTab === 'settings' && (
        <SettingsView currentUser={currentUser} theme={theme} onSetTheme={onSetTheme} />
      )}

      {sidebarTab === 'profile' && (
        <ProfileView
          user={currentUser}
          onUpdateProfile={onUpdateProfile}
          onSwitchDemoRole={onSwitchDemoRole}
          onLogout={onLogout}
        />
      )}

      {sidebarTab === 'support' && <SupportView />}

      {sidebarTab === 'search' && (
        <PeopleSearchView
          db={db}
          query={peopleSearchQuery}
          onQueryChange={setPeopleSearchQuery}
        />
      )}

      <Modal
        isOpen={addChildOpen}
        onClose={() => setAddChildOpen(false)}
        title="Uşaq əlavə et"
        subtitle="Şagirdin valideyn kodunu daxil edin (məs: VAL-11A2, VAL-10B1)"
      >
        <form onSubmit={handleAddChildSubmit} className="space-y-4">
          {childErr && (
            <div role="alert" className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {childErr}
            </div>
          )}
          <input
            type="text"
            value={childCode}
            onChange={(e) => setChildCode(e.target.value)}
            placeholder="VAL-11A2"
            className="th-input font-mono-num w-full px-4 py-3 text-lg font-bold uppercase"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddChildOpen(false)}
              className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="btn-accent min-h-[40px] rounded-lg px-5 py-2 text-sm font-bold"
            >
              Əlavə et
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
