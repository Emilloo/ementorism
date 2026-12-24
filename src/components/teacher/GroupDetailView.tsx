import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  UserPlus,
  Trash2,
  Copy,
  Check,
  CalendarPlus,
  Award,
  Trophy,
  Plus,
  Pencil,
  Save,
} from 'lucide-react';
import type {
  AppDatabase,
  ExamScoreEntry,
  ExtraSession,
  Group,
  PlanTier,
  PreparationStatus,
  StudentAttendanceEntry,
  UploadedFileItem,
  UserAccount,
} from '../../types/domain';
import {
  buildGroupInviteUrl,
  calculateGroupRanking,
  calculateGroupStats,
  calculateStudentStats,
  canAddExtraSessionUnderPlan,
  canAddStudentUnderPlan,
  formatAzDate,
  getAttendanceToneClass,
} from '../../utils/calculations';
import { Modal } from '../ui/Modal';
import { UserAvatar } from '../ui/BrandMark';
import { SelectMenu } from '../ui/SelectMenu';
import { SmoothScrollStage } from '../ui/SmoothScrollStage';
import { AddStudentModal } from '../shared/AddStudentModal';
import { PlanLimitNotice } from '../shared/PlanLimitNotice';
import { useLanguage } from '../../i18n/translations';
import { AttendanceView } from './AttendanceView';
import { LessonArchiveView } from './LessonArchiveView';
import { HomeworkView } from './HomeworkView';

type GroupWorkspaceTab =
  | 'attendance'
  | 'archive'
  | 'homework'
  | 'extra'
  | 'activity'
  | 'students';

interface GroupDetailViewProps {
  db: AppDatabase;
  currentUser: UserAccount;
  group: Group;
  initialTab?: GroupWorkspaceTab;
  plan?: PlanTier;
  onOpenPlans?: () => void;
  onBack: () => void;
  onOpenStudent: (studentId: string) => void;
  onAddStudent: (input: {
    groupId: string;
    fullName: string;
    email: string;
    phone: string;
    parentName: string;
    parentPhone: string;
  }) => void;
  onRemoveStudent: (studentId: string) => void;
  onSetStudentAdmin: (groupId: string, studentId: string | null) => void;
  onSaveAttendanceLesson: (input: {
    groupId: string;
    date: string;
    topic: string;
    notes: string;
    entries: StudentAttendanceEntry[];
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
  onCreateHomework: (input: {
    groupId: string;
    title: string;
    description: string;
    deadline: string;
    attachments: UploadedFileItem[];
  }) => void;
  onAddExtraSession: (input: Omit<ExtraSession, 'id' | 'createdAt'>) => void;
  onUpdateExtraSession?: (
    id: string,
    patch: { title: string; date: string; time: string; note?: string },
  ) => void;
  onDeleteExtraSession?: (id: string) => void;
  onSaveExamResult: (input: {
    groupId: string;
    examTitle: string;
    date: string;
    maxScore: number;
    entries: ExamScoreEntry[];
  }) => void;
  onUpdateStudentPreparation?: (
    lessonId: string,
    studentId: string,
    preparation: PreparationStatus,
  ) => void;
}

const WORKSPACE_TABS: { id: GroupWorkspaceTab; label: string }[] = [
  { id: 'attendance', label: 'Davamiyyət' },
  { id: 'archive', label: 'Dərs Arxivi' },
  { id: 'homework', label: 'Ev Tapşırıqları' },
  { id: 'extra', label: 'Əlavə Dərs & Sınaq' },
  { id: 'activity', label: 'Aktivlik & Reytinq' },
  { id: 'students', label: 'Şagirdlər' },
];

export function GroupDetailView({
  db,
  currentUser,
  group,
  initialTab = 'attendance',
  plan,
  onOpenPlans,
  onBack,
  onOpenStudent,
  onAddStudent,
  onRemoveStudent,
  onSetStudentAdmin,
  onSaveAttendanceLesson,
  onCreateArchiveLesson,
  onAddFilesToLesson,
  onUpdateLessonNotes,
  onCreateHomework,
  onAddExtraSession,
  onUpdateExtraSession,
  onDeleteExtraSession,
  onSaveExamResult,
  onUpdateStudentPreparation,
}: GroupDetailViewProps) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<GroupWorkspaceTab>(initialTab);
  const [copied, setCopied] = useState(false);
  const [selectedFinishedExamId, setSelectedFinishedExamId] = useState<string | null>(null);
  const [pendingAdminId, setPendingAdminId] = useState(group.studentAdminId || '');
  const [adminSavedMsg, setAdminSavedMsg] = useState(false);

  useEffect(() => {
    setPendingAdminId(group.studentAdminId || '');
    setAdminSavedMsg(false);
  }, [group.id, group.studentAdminId]);

  // Add Student Modal
  const [addModalOpen, setAddModalOpen] = useState(false);

  const WORKSPACE_TAB_LABELS: Record<GroupWorkspaceTab, string> = {
    attendance: t('tabAttendance'),
    archive: t('tabArchive'),
    homework: t('tabHomework'),
    extra: t('tabExtra'),
    activity: t('tabActivity'),
    students: t('tabStudents'),
  };

  // Extra Session Modal (Create / Edit)
  const [extraModalOpen, setExtraModalOpen] = useState(false);
  const [editingExtraId, setEditingExtraId] = useState<string | null>(null);
  const [extraType, setExtraType] = useState<'extra_lesson' | 'exam'>('extra_lesson');
  const [extraTitle, setExtraTitle] = useState('');
  const [extraDate, setExtraDate] = useState('2026-12-15');
  const [extraTime, setExtraTime] = useState('16:00');
  const [extraNote, setExtraNote] = useState('');

  // Exam Score Modal
  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState('2026-12-09');
  const [maxScore, setMaxScore] = useState(100);
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({});

  const groupStudents = db.students.filter((s) => s.groupId === group.id);
  const extraLessonLimit = canAddExtraSessionUnderPlan(db, group.id, 'extra_lesson', plan);
  const examLimit = canAddExtraSessionUnderPlan(db, group.id, 'exam', plan);
  const studentLimit = canAddStudentUnderPlan(db, plan);
  const stats = calculateGroupStats(group, db.students, db.lessons, db.homeworks);
  const ranking = calculateGroupRanking(
    group.id,
    db.students,
    db.lessons,
    db.homeworks,
    db.submissions,
    db.examResults || [],
  );
  const groupExtraSessions = (db.extraSessions || [])
    .filter((s) => s.groupId === group.id)
    .sort((a, b) => a.date.localeCompare(b.date));
  const groupExamResults = (db.examResults || []).filter((r) => r.groupId === group.id);

  const now = new Date();
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const todayIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const nowHm = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  const isFinishedGroupExam = (s: ExtraSession) =>
    s.type === 'exam' && (s.date < todayIso || (s.date === todayIso && nowHm > s.time));

  const upcomingSessions = groupExtraSessions.filter((s) => !isFinishedGroupExam(s));
  const finishedExams = groupExtraSessions
    .filter(isFinishedGroupExam)
    .sort((a, b) => b.date.localeCompare(a.date));

  const openScoreModalForExam = (exam: ExtraSession) => {
    setExamTitle(exam.title);
    setExamDate(exam.date);
    const existing = groupExamResults.find(
      (r) => r.examTitle === exam.title && r.date === exam.date,
    );
    if (existing) {
      setMaxScore(existing.maxScore);
      const drafts: Record<string, string> = {};
      for (const e of existing.entries) {
        drafts[e.studentId] = String(e.score);
      }
      setScoreDrafts(drafts);
    } else {
      setMaxScore(100);
      setScoreDrafts({});
    }
    setScoreModalOpen(true);
  };

  const inviteUrl = buildGroupInviteUrl(window.location.origin, group.inviteCode);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // Ignore
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extraTitle.trim()) return;
    if (editingExtraId && onUpdateExtraSession) {
      onUpdateExtraSession(editingExtraId, {
        title: extraTitle.trim(),
        date: extraDate,
        time: extraTime,
        note: extraNote.trim() || undefined,
      });
    } else {
      onAddExtraSession({
        groupId: group.id,
        type: extraType,
        title: extraTitle.trim(),
        date: extraDate,
        time: extraTime,
        note: extraNote.trim() || undefined,
      });
    }
    setEditingExtraId(null);
    setExtraTitle('');
    setExtraNote('');
    setExtraModalOpen(false);
  };

  const openEditExtraModal = (item: ExtraSession) => {
    setEditingExtraId(item.id);
    setExtraType(item.type);
    setExtraTitle(item.title);
    setExtraDate(item.date);
    setExtraTime(item.time);
    setExtraNote(item.note || '');
    setExtraModalOpen(true);
  };

  const handleCreateScores = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim()) return;
    const entries: ExamScoreEntry[] = groupStudents.map((stu) => ({
      studentId: stu.id,
      score: Math.max(0, Math.min(maxScore, Number(scoreDrafts[stu.id] || 0))),
    }));
    onSaveExamResult({
      groupId: group.id,
      examTitle: examTitle.trim(),
      date: examDate,
      maxScore,
      entries,
    });
    setExamTitle('');
    setScoreDrafts({});
    setScoreModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Group Header — NO small text clutter */}
      <div className="th-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#265C8F] hover:underline dark:text-sky-400"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('allGroups')}</span>
          </button>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {group.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-900 transition-colors hover:border-[#265C8F]/40 hover:bg-sky-50/70 dark:border-white/10 dark:bg-[#1E232E] dark:text-slate-100 dark:hover:border-sky-400/40 dark:hover:bg-[#252B38]"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" /> : <Copy className="h-4 w-4" />}
          <span className="font-mono-num">{copied ? t('copied') : group.inviteCode}</span>
        </button>
      </div>

      {/* Group Workspace Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {WORKSPACE_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                active
                  ? 'btn-primary'
                  : 'th-card text-slate-900 hover:border-[#265C8F]/40 hover:bg-white dark:text-slate-200 dark:hover:border-sky-400/40 dark:hover:bg-[#1F2530]'
              }`}
            >
              {WORKSPACE_TAB_LABELS[tab.id]}
            </button>
          );
        })}
      </div>

      <SmoothScrollStage
        viewKey={activeTab}
        index={Math.max(0, WORKSPACE_TABS.findIndex((t) => t.id === activeTab))}
        compact
      >
        {/* Tab 1: Davamiyyət */}
      {activeTab === 'attendance' && (
        <AttendanceView
          db={db}
          fixedGroupId={group.id}
          onSaveAttendanceLesson={onSaveAttendanceLesson}
        />
      )}

      {/* Tab 2: Dərs Arxivi */}
      {activeTab === 'archive' && (
        <LessonArchiveView
          db={db}
          currentUser={currentUser}
          fixedGroupId={group.id}
          onCreateArchiveLesson={onCreateArchiveLesson}
          onAddFilesToLesson={onAddFilesToLesson}
          onUpdateLessonNotes={onUpdateLessonNotes}
        />
      )}

      {/* Tab 3: Ev Tapşırıqları */}
      {activeTab === 'homework' && (
        <HomeworkView
          db={db}
          currentUser={currentUser}
          fixedGroupId={group.id}
          plan={plan}
          onOpenPlans={onOpenPlans}
          onCreateHomework={onCreateHomework}
        />
      )}

      {/* Tab 4: Əlavə Dərs & Sınaq Günü */}
      {activeTab === 'extra' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!extraLessonLimit.allowed}
              onClick={() => {
                setEditingExtraId(null);
                setExtraType('extra_lesson');
                setExtraTitle('');
                setExtraNote('');
                setExtraModalOpen(true);
              }}
              className="btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>
                ƏLAVƏ DƏRS SAL ({extraLessonLimit.current}/{extraLessonLimit.max ?? '∞'})
              </span>
            </button>
            <button
              type="button"
              disabled={!examLimit.allowed}
              onClick={() => {
                setEditingExtraId(null);
                setExtraType('exam');
                setExtraTitle('');
                setExtraNote('');
                setExtraModalOpen(true);
              }}
              className="btn-accent inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>
                SINAQ GÜNÜ SAL ({examLimit.current}/{examLimit.max ?? '∞'})
              </span>
            </button>
          </div>

          {(!extraLessonLimit.allowed || !examLimit.allowed) && (
            <PlanLimitNotice
              message={
                extraLessonLimit.max === 0 && examLimit.max === 0
                  ? 'Adi (pulsuz) planda əlavə dərs və sınaq günü salmaq olmur. Planı yüksəldin.'
                  : 'Bu qrup üzrə əlavə dərs və ya sınaq limitinə çatmısınız. Limiti artırmaq üçün planı yüksəldin.'
              }
              onOpenPlans={onOpenPlans}
            />
          )}

          {/* Upcoming Extra Lessons & Group Exams — NO small subtitle clutter, Edit/Cancel supported */}
          <section className="th-card space-y-3 p-5">
            <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
              Əlavə dərslər və sınaq günləri
            </h3>
            {upcomingSessions.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Hələ təyin edilməyib.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingSessions.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0 space-y-1">
                      <span
                        className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-bold ${
                          item.type === 'exam'
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                            : 'bg-sky-50 text-[#1E4B75] dark:bg-sky-950/50 dark:text-sky-200'
                        }`}
                      >
                        {item.type === 'exam' ? 'Sınaq günü' : 'Əlavə dərs'}
                      </span>
                      <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <div className="font-mono-num text-right text-sm font-bold text-slate-900 dark:text-slate-100">
                        <p>{formatAzDate(item.date)}</p>
                        <p className="text-[#265C8F] dark:text-sky-300">{item.time}</p>
                      </div>
                      {onUpdateExtraSession && (
                        <button
                          type="button"
                          onClick={() => openEditExtraModal(item)}
                          aria-label={`${item.title} düzəlt`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-[#265C8F]/50 hover:bg-sky-50 hover:text-[#1E4B75] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-sky-950/40"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {onDeleteExtraSession && (
                        <button
                          type="button"
                          onClick={() => onDeleteExtraSession(item.id)}
                          aria-label={`${item.title} ləğv et`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Son sınaqlar (Bitmiş sınaqlar -> üzərinə kliklədikdə Sınaq nəticələrini yaz açılır) */}
          <section className="th-card space-y-3 p-5">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Son sınaqlar
            </h3>
            {finishedExams.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Hələ bitmiş sınaq yoxdur.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {finishedExams.map((item) => {
                  const selected = selectedFinishedExamId === item.id;
                  const hasRecorded = groupExamResults.some(
                    (r) => r.examTitle === item.title && r.date === item.date,
                  );
                  return (
                    <div key={item.id} className="py-3 first:pt-1 last:pb-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFinishedExamId((prev) => (prev === item.id ? null : item.id))
                        }
                        className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg p-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-white/5"
                      >
                        <div className="space-y-1">
                          <span className="inline-block rounded-md bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-200">
                            Bitmiş sınaq
                          </span>
                          <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                            {item.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          {hasRecorded && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                              <Check className="h-3.5 w-3.5" />
                              Yazılıb
                            </span>
                          )}
                          <div className="font-mono-num text-right text-sm font-bold text-slate-900 dark:text-slate-100">
                            <p>{formatAzDate(item.date)}</p>
                            <p className="text-[#265C8F] dark:text-sky-300">{item.time}</p>
                          </div>
                        </div>
                      </button>

                      {selected && (
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 dark:border-indigo-500/30 dark:bg-indigo-950/35">
                          <span className="text-sm font-semibold text-indigo-900 dark:text-indigo-200">
                            {item.title} — {formatAzDate(item.date)}
                          </span>
                          <button
                            type="button"
                            onClick={() => openScoreModalForExam(item)}
                            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                          >
                            <Award className="h-4 w-4" />
                            <span>SINAQ NƏTİCƏLƏRİ YAZ</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 5: Aktivlik & Reytinq (Leaderboard + Hazırlıq) */}
      {activeTab === 'activity' && (() => {
        const latestLesson = db.lessons
          .filter((l) => l.groupId === group.id)
          .sort((a, b) => b.date.localeCompare(a.date))[0];

        return (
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
                  {stats.preparedPercentage}%
                </p>
              </div>
              <div className="th-card col-span-2 p-5 sm:col-span-1">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Keçilən dərs</p>
                <p className="font-mono-num mt-1 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                  {stats.lessonCount}
                </p>
              </div>
            </div>

            {latestLesson && onUpdateStudentPreparation && (
              <section className="th-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                    Dərs hazırlığı ({latestLesson.topic})
                  </h3>
                  <span className="font-mono-num text-sm text-slate-500">
                    {formatAzDate(latestLesson.date)}
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {groupStudents.map((stu) => {
                    const entry = latestLesson.entries.find((e) => e.studentId === stu.id);
                    const prep = entry?.preparation || 'prepared';
                    return (
                      <div
                        key={stu.id}
                        className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          <UserAvatar name={stu.fullName} size="sm" />
                          <span className="text-base font-bold text-[#0F172A] dark:text-white">
                            {stu.fullName}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#1E232E]">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStudentPreparation(latestLesson.id, stu.id, 'prepared')
                            }
                            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                              prep === 'prepared'
                                ? 'bg-white text-emerald-700 shadow-xs dark:bg-[#141820] dark:text-emerald-300'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                            }`}
                          >
                            Hazırdır
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStudentPreparation(
                                latestLesson.id,
                                stu.id,
                                'partially_prepared',
                              )
                            }
                            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                              prep === 'partially_prepared'
                                ? 'bg-white text-sky-700 shadow-xs dark:bg-[#141820] dark:text-sky-300'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                            }`}
                          >
                            Qismən
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStudentPreparation(latestLesson.id, stu.id, 'not_prepared')
                            }
                            className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                              prep === 'not_prepared'
                                ? 'bg-white text-rose-700 shadow-xs dark:bg-[#141820] dark:text-rose-400'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                            }`}
                          >
                            Hazır deyil
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="th-card p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <Trophy className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  Qrup Reytinqi
                </h3>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {ranking.map((item) => (
                  <div
                    key={item.student.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`font-mono-num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                          item.rank === 1
                            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : item.rank === 2
                              ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                              : item.rank === 3
                                ? 'bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        #{item.rank}
                      </span>
                      <UserAvatar name={item.student.fullName} size="sm" />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenStudent(item.student.id)}
                          className="truncate text-base font-bold text-slate-900 hover:text-[#265C8F] dark:text-slate-100 dark:hover:text-sky-300"
                        >
                          {item.student.fullName}
                        </button>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Davamiyyət:{' '}
                          <span className={`font-semibold ${getAttendanceToneClass(item.attendancePercentage)}`}>
                            {item.attendancePercentage}%
                          </span>
                          {item.averageExamScore !== null ? ` · Sınaq: ${item.averageExamScore}%` : ''}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono-num rounded-md bg-sky-50 px-3 py-1.5 text-base font-extrabold text-[#1E4B75] dark:bg-sky-950/50 dark:text-sky-200">
                      {item.ratingScore} xal
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        );
      })()}

      {/* Tab 6: Şagirdlər & İnzibatçı */}
      {activeTab === 'students' && (
        <div className="space-y-5">
          <div className="th-card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Şagird İnzibatçısı:
              </span>
              <SelectMenu
                ariaLabel={t('studentAdminTitle')}
                value={pendingAdminId}
                onChange={(val) => {
                  setPendingAdminId(val);
                  setAdminSavedMsg(false);
                }}
                options={[
                  { value: '', label: t('none') },
                  ...groupStudents.map((stu) => ({ value: stu.id, label: stu.fullName })),
                ]}
              />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {adminSavedMsg ? t('saved') : ''}
              </span>
              <button
                type="button"
                onClick={() => {
                  onSetStudentAdmin(group.id, pendingAdminId || null);
                  setAdminSavedMsg(true);
                  window.setTimeout(() => setAdminSavedMsg(false), 2200);
                }}
                className="btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold"
              >
                <Save className="h-4 w-4" />
                <span>{t('save')}</span>
              </button>
            </div>
          </div>

          <section className="th-card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                Şagirdlər ({groupStudents.length})
              </h3>
              <button
                type="button"
                disabled={!studentLimit.allowed}
                onClick={() => setAddModalOpen(true)}
                className="btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                <span>{t('add')}</span>
              </button>
            </div>
            {!studentLimit.allowed && (
              <div className="border-b border-slate-100 p-4 dark:border-slate-800">
                <PlanLimitNotice
                  message={`Cari planda maksimum ${studentLimit.max} şagird əlavə etmək olar.`}
                  onOpenPlans={onOpenPlans}
                />
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {groupStudents.map((stu) => {
                const st = calculateStudentStats(
                  stu.id,
                  group.id,
                  db.lessons,
                  db.homeworks,
                  db.submissions,
                );
                const isAdmin = group.studentAdminId === stu.id;
                return (
                  <div
                    key={stu.id}
                    className="flex items-center justify-between gap-3 p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar name={stu.fullName} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenStudent(stu.id)}
                            className="truncate text-base font-bold text-slate-900 hover:text-[#265C8F] dark:text-slate-100 dark:hover:text-sky-300"
                          >
                            {stu.fullName}
                          </button>
                          {isAdmin && (
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              · İnzibatçı
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {group.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className={`font-mono-num text-sm font-bold ${getAttendanceToneClass(st.attendancePercentage)}`}
                      >
                        {st.attendancePercentage}%
                      </span>
                        <button
                          type="button"
                          onClick={() => onRemoveStudent(stu.id)}
                          aria-label={`${stu.fullName} sil`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
      </SmoothScrollStage>

      {/* Modal: Add Student (Link OR Phone-less manual add) */}
      <AddStudentModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        groups={db.groups}
        fixedGroupId={group.id}
        onAddStudent={onAddStudent}
      />

      {/* Modal: Extra Lesson or Exam Day (Create / Edit) */}
      <Modal
        isOpen={extraModalOpen}
        onClose={() => {
          setExtraModalOpen(false);
          setEditingExtraId(null);
        }}
        title={
          editingExtraId
            ? 'Düzəliş et'
            : extraType === 'exam'
              ? 'Sınaq günü sal'
              : 'Əlavə dərs sal'
        }
      >
        <form onSubmit={handleCreateExtra} className="space-y-4">
          <div>
            <label htmlFor="ext-title" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
              Başlıq
            </label>
            <input
              id="ext-title"
              type="text"
              required
              value={extraTitle}
              onChange={(e) => setExtraTitle(e.target.value)}
              placeholder={extraType === 'exam' ? 'Qrup Sınağı №3' : 'Məsələ həlli dərsi'}
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ext-date" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
                Tarix
              </label>
              <input
                id="ext-date"
                type="date"
                value={extraDate}
                onChange={(e) => setExtraDate(e.target.value)}
                className="th-input font-mono-num w-full px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label htmlFor="ext-time" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
                Saat
              </label>
              <input
                id="ext-time"
                type="time"
                value={extraTime}
                onChange={(e) => setExtraTime(e.target.value)}
                className="th-input font-mono-num w-full px-3.5 py-2.5 text-base"
              />
            </div>
          </div>
          <div>
            <label htmlFor="ext-note" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
              Qeyd
            </label>
            <input
              id="ext-note"
              type="text"
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setExtraModalOpen(false)}
              className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="btn-primary min-h-[40px] rounded-lg px-4 py-2 text-sm font-bold"
            >
              Saxla
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Enter Student Exam Scores */}
      <Modal
        isOpen={scoreModalOpen}
        onClose={() => setScoreModalOpen(false)}
        title="Sınaq nəticələri yaz"
      >
        <form onSubmit={handleCreateScores} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="sc-title" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
                Sınağın adı
              </label>
              <input
                id="sc-title"
                type="text"
                required
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Sınaq №2"
                className="th-input w-full px-3.5 py-2 text-base"
              />
            </div>
            <div>
              <label htmlFor="sc-max" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
                Maks bal
              </label>
              <input
                id="sc-max"
                type="number"
                value={maxScore}
                onChange={(e) => setMaxScore(Number(e.target.value) || 100)}
                className="th-input font-mono-num w-full px-3.5 py-2 text-base"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sc-date" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-white">
              Tarix
            </label>
            <input
              id="sc-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="th-input font-mono-num w-full px-3.5 py-2 text-base"
            />
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
            {groupStudents.map((stu) => (
              <div key={stu.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
                  {stu.fullName}
                </span>
                <input
                  type="number"
                  min={0}
                  max={maxScore}
                  aria-label={`${stu.fullName} balı`}
                  value={scoreDrafts[stu.id] || ''}
                  onChange={(e) =>
                    setScoreDrafts((prev) => ({ ...prev, [stu.id]: e.target.value }))
                  }
                  placeholder="0"
                  className="th-input font-mono-num w-24 px-3 py-1.5 text-center text-base font-bold"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setScoreModalOpen(false)}
              className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="btn-primary min-h-[40px] rounded-lg px-4 py-2 text-sm font-bold"
            >
              Nəticələri saxla
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
