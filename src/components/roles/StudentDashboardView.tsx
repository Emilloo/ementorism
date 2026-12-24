import React, { useState } from 'react';
import {
  Layers,
  Award,
  Settings,
  Plus,
  Calendar,
  ArrowLeft,
  ArrowRight,
  Trophy,
  FileText,
  Download,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Lock,
} from 'lucide-react';
import type {
  AppDatabase,
  PlanTier,
  StudentAttendanceEntry,
  UploadedFileItem,
  UserAccount,
  UserProfilePatch,
  UserRole,
} from '../../types/domain';
import type { ThemeMode } from '../../utils/theme';
import {
  calculateGroupRanking,
  calculateStudentStats,
  canAddStudentUnderPlan,
  formatAzDate,
  getAttendanceToneClass,
  getPlanLimits,
  isLessonActiveNow,
  validateHomeworkForm,
} from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';
import { AppShell, type NavItem } from '../layout/AppShell';
import { StudentActivityChart } from '../ui/Charts';
import { FileUploader } from '../ui/FileUploader';
import { SmoothScrollStage } from '../ui/SmoothScrollStage';
import { MonthlyAbsencePicker } from '../shared/MonthlyAbsencePicker';
import { Modal } from '../ui/Modal';
import { AttendanceText } from '../ui/StatusLabels';
import { AttendanceView } from '../teacher/AttendanceView';
import { LessonArchiveView } from '../teacher/LessonArchiveView';
import { SettingsView } from '../teacher/SettingsView';
import { OfficialExamsView } from '../shared/OfficialExamsView';
import { PeopleSearchView } from '../shared/PeopleSearchView';
import { ProfileView } from '../shared/ProfileView';
import { SupportView } from '../shared/SupportView';
import { AddStudentModal } from '../shared/AddStudentModal';
import { UserAvatar } from '../ui/BrandMark';

type StudentSidebarTab = 'groups' | 'exams' | 'settings' | 'search' | 'profile' | 'support';
type StudentGroupTab = 'homework' | 'attendance' | 'archive' | 'results' | 'activity';

interface StudentDashboardViewProps {
  db: AppDatabase;
  currentUser: UserAccount;
  teacherPlan?: PlanTier;
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  onToggleTheme: () => void;
  onLogout: () => void;
  onSwitchDemoRole: (role: UserRole) => void;
  onUpdateProfile: (patch: UserProfilePatch) => void;
  onCreateHomework: (input: {
    groupId: string;
    title: string;
    description: string;
    deadline: string;
    attachments: UploadedFileItem[];
  }) => void;
  onCreateArchiveLesson: (input: {
    groupId: string;
    date: string;
    topic: string;
    notes: string;
    summary: string;
    homeworkText: string;
    files: UploadedFileItem[];
  }) => void;
  onAddFilesToLesson: (lessonId: string, files: UploadedFileItem[]) => void;
  onUpdateLessonNotes: (lessonId: string, notes: string, summary: string) => void;
  onSaveAttendanceLesson?: (input: {
    groupId: string;
    date: string;
    topic: string;
    notes: string;
    entries: StudentAttendanceEntry[];
  }) => void;
  onAddStudent?: (input: {
    groupId: string;
    fullName: string;
    email: string;
    phone: string;
    parentName: string;
    parentPhone: string;
  }) => void;
}

export function StudentDashboardView({
  db,
  currentUser,
  teacherPlan,
  theme,
  onSetTheme,
  onToggleTheme,
  onLogout,
  onSwitchDemoRole,
  onUpdateProfile,
  onCreateHomework,
  onCreateArchiveLesson,
  onAddFilesToLesson,
  onUpdateLessonNotes,
  onSaveAttendanceLesson,
  onAddStudent,
}: StudentDashboardViewProps) {
  const { t } = useLanguage();
  const isAdmin = currentUser.role === 'student_admin';
  const adminCanAddHomework = getPlanLimits(teacherPlan).canAddHomework;
  const adminStudentLimit = canAddStudentUnderPlan(db, teacherPlan);
  const [sidebarTab, setSidebarTab] = useState<StudentSidebarTab>('groups');
  const [openedGroupId, setOpenedGroupId] = useState<string | null>(null);
  const [peopleSearchQuery, setPeopleSearchQuery] = useState('');
  const [groupTab, setGroupTab] = useState<StudentGroupTab>('homework');
  const [expandedHwId, setExpandedHwId] = useState<string | null>(null);
  const [adminAddStuOpen, setAdminAddStuOpen] = useState(false);
  const [adminAttMode, setAdminAttMode] = useState<'mine' | 'record'>('mine');

  const [createHwOpen, setCreateHwOpen] = useState(false);
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwDeadline, setHwDeadline] = useState('2026-12-15');
  const [hwFiles, setHwFiles] = useState<UploadedFileItem[]>([]);
  const [hwErrors, setHwErrors] = useState<Record<string, string>>({});

  const student =
    db.students.find((s) => s.id === currentUser.linkedStudentId) || db.students[0];
  const myGroup = db.groups.find((g) => g.id === student.groupId)!;

  const stats = calculateStudentStats(
    student.id,
    myGroup.id,
    db.lessons,
    db.homeworks,
    db.submissions,
  );
  const ranking = calculateGroupRanking(
    myGroup.id,
    db.students,
    db.lessons,
    db.homeworks,
    db.submissions,
    db.examResults || [],
  );

  const groupHomeworks = db.homeworks
    .filter((h) => h.groupId === myGroup.id)
    .sort((a, b) => b.deadline.localeCompare(a.deadline));

  const groupLessons = db.lessons
    .filter((l) => l.groupId === myGroup.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const groupExamResults = (db.examResults || [])
    .filter((r) => r.groupId === myGroup.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const navItems: NavItem[] = [
    { id: 'groups', label: t('navGroups'), icon: Layers },
    { id: 'exams', label: t('navExams'), icon: Award },
    { id: 'settings', label: t('navSettings'), icon: Settings },
  ];

  const handleAdminCreateHw = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateHomeworkForm({
      title: hwTitle,
      description: hwDesc,
      deadline: hwDeadline,
      groupId: myGroup.id,
    });
    if (Object.keys(errs).length > 0) {
      setHwErrors(errs);
      return;
    }
    setHwErrors({});
    onCreateHomework({
      groupId: myGroup.id,
      title: hwTitle.trim(),
      description: hwDesc.trim(),
      deadline: hwDeadline,
      attachments: hwFiles,
    });
    setHwTitle('');
    setHwDesc('');
    setHwFiles([]);
    setCreateHwOpen(false);
  };

  const pageTitles: Record<StudentSidebarTab, string> = {
    groups: openedGroupId ? myGroup.name : t('navGroups'),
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
      onSelectNav={(id) => {
        setSidebarTab(id as StudentSidebarTab);
        if (id !== 'groups') setOpenedGroupId(null);
      }}
      onOpenProfile={() => {
        setSidebarTab('profile');
        setOpenedGroupId(null);
      }}
      onOpenSupport={() => {
        setSidebarTab('support');
        setOpenedGroupId(null);
      }}
      onOpenSearch={() => {
        setSidebarTab('search');
        setOpenedGroupId(null);
      }}
      onSearchQueryChange={setPeopleSearchQuery}
      theme={theme}
      onToggleTheme={onToggleTheme}
      pageTitle={pageTitles[sidebarTab]}
    >
      {/* 1. QRUPLARIM */}
      {sidebarTab === 'groups' && !openedGroupId && (
        <div className="grid gap-5 md:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setOpenedGroupId(myGroup.id);
              setGroupTab('homework');
            }}
            className="th-card-interactive flex min-h-[128px] flex-col justify-between p-6 text-left hover:border-indigo-300 dark:hover:border-indigo-500/40"
          >
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {myGroup.name}
            </h2>

            <div className="mt-6 flex items-center justify-between text-base font-bold text-indigo-600 dark:text-indigo-300">
              <span>{t('enterGroup')}</span>
              <ArrowRight className="h-5 w-5" />
            </div>
          </button>
        </div>
      )}

      {/* 1B. INSIDE STUDENT'S GROUP */}
      {sidebarTab === 'groups' && openedGroupId && (
        <div className="space-y-6">
          <div className="th-card flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setOpenedGroupId(null)}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#265C8F] hover:underline dark:text-sky-400"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{t('navGroups')}</span>
              </button>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                {myGroup.name}
              </h2>
            </div>

            {isAdmin && (
              <div className="flex flex-wrap gap-2">
                {onAddStudent && (
                  <button
                    type="button"
                    disabled={!adminStudentLimit.allowed}
                    onClick={() => setAdminAddStuOpen(true)}
                    className="btn-primary inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>{t('newStudent')}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!adminCanAddHomework}
                  title={!adminCanAddHomework ? 'Müəllimin planında ev tapşırığı əlavə etmək bağlıdır' : undefined}
                  onClick={() => {
                    setHwErrors({});
                    setCreateHwOpen(true);
                  }}
                  className="btn-accent inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('addTaskBtn')}</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'homework', label: t('tabHomework') },
              { id: 'attendance', label: t('tabAttendance') },
              { id: 'archive', label: t('tabArchive') },
              { id: 'results', label: t('tabResults') },
              { id: 'activity', label: t('tabActivity') },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGroupTab(tab.id as StudentGroupTab)}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                  groupTab === tab.id
                    ? 'btn-primary'
                    : 'th-card text-slate-900 hover:border-[#265C8F]/40 hover:bg-white dark:text-slate-200 dark:hover:border-sky-400/40 dark:hover:bg-[#1F2530]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <SmoothScrollStage
            viewKey={groupTab}
            index={Math.max(
              0,
              ['homework', 'attendance', 'archive', 'results', 'activity'].indexOf(groupTab),
            )}
            compact
          >
          {/* Ev Tapşırıqları — Title + Deadline by default, click to reveal details */}
          {groupTab === 'homework' && (
            <div className="space-y-3">
              {groupHomeworks.length === 0 ? (
                <div className="th-card flex flex-col items-center justify-center p-10 text-center">
                  <FileText className="h-9 w-9 text-slate-300 dark:text-slate-600" />
                  <p className="mt-2.5 text-base font-medium text-slate-500 dark:text-slate-400">
                    Ev tapşırığı yoxdur.
                  </p>
                </div>
              ) : (
                groupHomeworks.map((hw) => {
                  const isOpen = expandedHwId === hw.id;
                  return (
                    <article key={hw.id} className="th-card overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setExpandedHwId(isOpen ? null : hw.id)}
                        className="flex w-full flex-wrap items-center justify-between gap-3 p-5 text-left transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                          {hw.title}
                        </h3>
                        <div className="flex items-center gap-3">
                          <span className="font-mono-num inline-flex items-center gap-1.5 rounded-md bg-sky-50 px-3 py-1.5 text-sm font-bold text-[#1E4B75] dark:bg-sky-950/50 dark:text-sky-200">
                            <Calendar className="h-4 w-4" />
                            {formatAzDate(hw.deadline)}
                          </span>
                          {isOpen ? (
                            <ChevronUp className="h-5 w-5 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-slate-400" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="space-y-3 border-t border-slate-100 px-5 py-4 dark:border-slate-800">
                          <p className="text-base text-slate-700 dark:text-slate-300">
                            {hw.description}
                          </p>
                          {hw.attachments.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {hw.attachments.map((f) => (
                                <span
                                  key={f.id}
                                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-50 px-3 py-1.5 text-sm font-medium text-[#1E4B75] dark:bg-sky-950/40 dark:text-sky-200"
                                >
                                  <FileText className="h-4 w-4" />
                                  <span>{f.name}</span>
                                  {f.dataUrl && (
                                    <a
                                      href={f.dataUrl}
                                      download={f.name}
                                      aria-label={`${f.name} yüklə`}
                                    >
                                      <Download className="h-4 w-4" />
                                    </a>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* Davamiyyət — Student sees ONLY their own; Student Admin can also mark attendance when lesson is live */}
          {groupTab === 'attendance' && (() => {
            const isLessonLive = isLessonActiveNow(myGroup, db.extraSessions);
            const effectiveMode = isLessonLive ? adminAttMode : 'mine';
            return (
              <div className="space-y-4">
                {isAdmin && onSaveAttendanceLesson && (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#141820]">
                      <button
                        type="button"
                        onClick={() => setAdminAttMode('mine')}
                        className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-bold ${
                          effectiveMode === 'mine' ? 'btn-primary' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {t('tabAttendance')}
                      </button>
                      <button
                        type="button"
                        disabled={!isLessonLive}
                        title={!isLessonLive ? t('noActiveLessonLock') : undefined}
                        onClick={() => {
                          if (isLessonLive) setAdminAttMode('record');
                        }}
                        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-4 py-1.5 text-sm font-bold ${
                          !isLessonLive
                            ? 'cursor-not-allowed text-slate-400 opacity-60 dark:text-slate-500'
                            : effectiveMode === 'record'
                              ? 'btn-primary'
                              : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {!isLessonLive && <Lock className="h-3.5 w-3.5" />}
                        <span>{t('attRecordTab')}</span>
                      </button>
                    </div>
                    {!isLessonLive && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100/90 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                        <Lock className="h-3.5 w-3.5" />
                        <span>{t('noActiveLessonLock')}</span>
                      </span>
                    )}
                  </div>
                )}

                {isAdmin && effectiveMode === 'record' && onSaveAttendanceLesson ? (
                  <AttendanceView
                    db={db}
                    fixedGroupId={myGroup.id}
                    onSaveAttendanceLesson={onSaveAttendanceLesson}
                  />
                ) : (
                  <div className="space-y-4">
                    <MonthlyAbsencePicker studentId={student.id} lessons={groupLessons} />
                    <div className="th-card divide-y divide-slate-200/70 overflow-hidden dark:divide-white/10">
                      {groupLessons.map((les) => {
                        const entry = les.entries.find((e) => e.studentId === student.id);
                        if (!entry) return null;
                        return (
                          <div
                            key={les.id}
                            className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
                          >
                            <div>
                              <p className="text-base font-bold text-slate-900 dark:text-slate-100">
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
                  </div>
                )}
              </div>
            );
          })()}

          {groupTab === 'archive' && (
            <LessonArchiveView
              db={db}
              currentUser={currentUser}
              fixedGroupId={myGroup.id}
              onCreateArchiveLesson={isAdmin ? onCreateArchiveLesson : undefined}
              onAddFilesToLesson={isAdmin ? onAddFilesToLesson : undefined}
              onUpdateLessonNotes={isAdmin ? onUpdateLessonNotes : undefined}
            />
          )}

          {/* Sınaq Nəticələri — Clean ONLY exam results */}
          {groupTab === 'results' && (
            <section className="th-card p-5 sm:p-6 space-y-4">
              <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                Sınaq Nəticələrim
              </h3>
              {groupExamResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Award className="h-9 w-9 text-slate-300 dark:text-slate-600" />
                  <p className="mt-2.5 text-base font-medium text-slate-500 dark:text-slate-400">
                    Hələ nəticə yoxdur.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {groupExamResults.map((res) => {
                    const myEntry = res.entries.find((e) => e.studentId === student.id);
                    if (!myEntry) return null;
                    return (
                      <div
                        key={res.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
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
                          {myEntry.score} / {res.maxScore}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Aktivlik & Reytinq */}
          {groupTab === 'activity' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="th-card p-5">
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Davamiyyət</p>
                  <p className={`font-mono-num mt-1 text-3xl font-extrabold ${getAttendanceToneClass(stats.attendancePercentage)}`}>
                    {stats.attendancePercentage}%
                  </p>
                </div>
                <div className="th-card p-5">
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Hazırlıq</p>
                  <p className="font-mono-num mt-1 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                    {stats.preparationPercentage}%
                  </p>
                </div>
                <div className="th-card col-span-2 p-5 sm:col-span-1">
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Qrupda yerin</p>
                  <p className="font-mono-num mt-1 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                    #{ranking.find((r) => r.student.id === student.id)?.rank || '-'}
                  </p>
                </div>
              </div>

              <div className="th-card p-5">
                <StudentActivityChart studentId={student.id} lessons={groupLessons} />
              </div>

              <section className="th-card p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Qrup Reytinqi</h3>
                </div>
                <div className="divide-y divide-slate-200/70 dark:divide-white/10">
                  {ranking.map((item) => {
                    const isMe = item.student.id === student.id;
                    return (
                      <div
                        key={item.student.id}
                        className={`flex items-center justify-between gap-3 rounded-lg px-2 py-3 ${
                          isMe ? 'bg-sky-50/80 dark:bg-sky-950/35' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono-num text-base font-extrabold text-[#265C8F] dark:text-sky-300">
                            #{item.rank}
                          </span>
                          <UserAvatar name={item.student.fullName} size="sm" />
                          <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                            {item.student.fullName} {isMe ? '(Siz)' : ''}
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

      <Modal isOpen={createHwOpen} onClose={() => setCreateHwOpen(false)} title="Yeni tapşırıq">
        <form onSubmit={handleAdminCreateHw} noValidate className="space-y-4">
          <div>
            <label htmlFor="adm-hw-title" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
              Başlıq
            </label>
            <input
              id="adm-hw-title"
              type="text"
              value={hwTitle}
              onChange={(e) => setHwTitle(e.target.value)}
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
            {hwErrors.title && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{hwErrors.title}</p>}
          </div>
          <div>
            <label htmlFor="adm-hw-deadline" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
              Son tarix
            </label>
            <input
              id="adm-hw-deadline"
              type="date"
              value={hwDeadline}
              onChange={(e) => setHwDeadline(e.target.value)}
              className="th-input font-mono-num w-full px-3.5 py-2.5 text-base"
            />
          </div>
          <div>
            <label htmlFor="adm-hw-desc" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
              Təsvir
            </label>
            <textarea
              id="adm-hw-desc"
              rows={3}
              value={hwDesc}
              onChange={(e) => setHwDesc(e.target.value)}
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
            {hwErrors.description && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{hwErrors.description}</p>}
          </div>
          <FileUploader
            files={hwFiles}
            onAddFiles={(files) => setHwFiles((prev) => [...prev, ...files])}
            onRemoveFile={(id) => setHwFiles((prev) => prev.filter((f) => f.id !== id))}
            defaultCategory="homework"
            uploadedBy={currentUser.fullName}
            uploadedByRole={currentUser.role}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateHwOpen(false)}
              className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="btn-accent min-h-[40px] rounded-lg px-4 py-2 text-sm font-bold"
            >
              Əlavə et
            </button>
          </div>
        </form>
      </Modal>

      {isAdmin && onAddStudent && (
        <AddStudentModal
          isOpen={adminAddStuOpen}
          onClose={() => setAdminAddStuOpen(false)}
          groups={db.groups}
          fixedGroupId={myGroup.id}
          onAddStudent={onAddStudent}
        />
      )}
    </AppShell>
  );
}
