import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, XCircle, Save, CheckCheck, ChevronDown, ChevronUp, Lock } from 'lucide-react';
import type {
  AppDatabase,
  AttendanceStatus,
  StudentAttendanceEntry,
} from '../../types/domain';
import { formatAzDate, isLessonActiveNow, validateLessonForm } from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';
import { AttendanceText } from '../ui/StatusLabels';
import { UserAvatar } from '../ui/BrandMark';
import { SelectMenu } from '../ui/SelectMenu';
import { SmoothScrollStage } from '../ui/SmoothScrollStage';

interface AttendanceViewProps {
  db: AppDatabase;
  initialGroupId?: string;
  fixedGroupId?: string;
  onSaveAttendanceLesson: (input: {
    groupId: string;
    date: string;
    topic: string;
    notes: string;
    entries: StudentAttendanceEntry[];
  }) => void;
}

export function AttendanceView({
  db,
  initialGroupId,
  fixedGroupId,
  onSaveAttendanceLesson,
}: AttendanceViewProps) {
  const { t } = useLanguage();
  const [selectedGroupId, setSelectedGroupId] = useState(
    fixedGroupId || initialGroupId || db.groups[0]?.id || '',
  );
  const effectiveGroupId = fixedGroupId || selectedGroupId;
  const selectedGroup = db.groups.find((g) => g.id === effectiveGroupId);
  const isLessonLive = selectedGroup ? isLessonActiveNow(selectedGroup, db.extraSessions) : false;

  const [activeTab, setActiveTab] = useState<'record' | 'history'>(
    isLessonLive ? 'record' : 'history',
  );
  const [lessonDate, setLessonDate] = useState('2026-12-09');
  const [topic, setTopic] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedBanner, setSavedBanner] = useState('');
  const [historyGroupFilter, setHistoryGroupFilter] = useState('all');
  const [expandedLessonId, setExpandedLessonId] = useState<string | null>(null);

  const groupStudents = db.students.filter((s) => s.groupId === effectiveGroupId);
  const [entriesMap, setEntriesMap] = useState<Record<string, StudentAttendanceEntry>>({});

  useEffect(() => {
    if (!isLessonLive && activeTab === 'record') {
      setActiveTab('history');
    }
  }, [isLessonLive, activeTab]);

  // Default all students in the group to 'present' ("İştirak edir")
  useEffect(() => {
    const next: Record<string, StudentAttendanceEntry> = {};
    for (const stu of db.students.filter((s) => s.groupId === effectiveGroupId)) {
      next[stu.id] = entriesMap[stu.id] || {
        studentId: stu.id,
        attendance: 'present',
        preparation: 'prepared',
      };
    }
    setEntriesMap(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveGroupId, db.students.length]);

  const setAttendance = (studentId: string, status: AttendanceStatus) => {
    setEntriesMap((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || { studentId, attendance: 'present', preparation: 'prepared' }),
        attendance: status,
      },
    }));
  };

  const handleMarkAllPresent = () => {
    const next: Record<string, StudentAttendanceEntry> = {};
    for (const stu of groupStudents) {
      next[stu.id] = {
        studentId: stu.id,
        attendance: 'present',
        preparation: entriesMap[stu.id]?.preparation || 'prepared',
      };
    }
    setEntriesMap(next);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateLessonForm({ date: lessonDate, topic });
    if (!effectiveGroupId) errs.group = t('statGroups');
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    const entries = groupStudents.map(
      (stu) =>
        entriesMap[stu.id] || {
          studentId: stu.id,
          attendance: 'present',
          preparation: 'prepared',
        },
    );

    onSaveAttendanceLesson({
      groupId: effectiveGroupId,
      date: lessonDate,
      topic: topic.trim(),
      notes: '',
      entries,
    });

    setSavedBanner(t('saved'));
    setTopic('');
  };

  const filteredHistory = db.lessons
    .filter((l) =>
      fixedGroupId
        ? l.groupId === fixedGroupId
        : historyGroupFilter === 'all'
          ? true
          : l.groupId === historyGroupFilter,
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#141820]">
          <button
            type="button"
            disabled={!isLessonLive}
            title={!isLessonLive ? t('noActiveLessonLock') : undefined}
            onClick={() => {
              if (isLessonLive) setActiveTab('record');
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-4 py-1.5 text-sm font-bold transition-colors ${
              !isLessonLive
                ? 'cursor-not-allowed text-slate-400 opacity-60 dark:text-slate-500'
                : activeTab === 'record'
                  ? 'btn-primary'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {!isLessonLive && <Lock className="h-3.5 w-3.5" />}
            <span>{t('attRecordTab')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-bold transition-colors ${
              activeTab === 'history'
                ? 'btn-primary'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {t('attHistoryTab')} ({filteredHistory.length})
          </button>
        </div>

        {!isLessonLive && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100/90 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
            <Lock className="h-3.5 w-3.5" />
            <span>{t('noActiveLessonLock')}</span>
          </span>
        )}
      </div>

      <SmoothScrollStage
        viewKey={activeTab}
        index={activeTab === 'record' ? 0 : 1}
        compact
      >
      {activeTab === 'record' && (
        <form onSubmit={handleSave} noValidate className="space-y-5">
          {savedBanner && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <span>{savedBanner}</span>
              <button type="button" onClick={() => setActiveTab('history')} className="underline">
                {t('viewHistory')}
              </button>
            </div>
          )}

          <div className="th-card grid gap-4 p-5 md:grid-cols-12">
            {!fixedGroupId && (
              <div className="md:col-span-4">
                <label className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-200">
                  {t('statGroups')}
                </label>
                <SelectMenu
                  ariaLabel={t('statGroups')}
                  value={selectedGroupId}
                  onChange={(val) => {
                    setSelectedGroupId(val);
                    setSavedBanner('');
                  }}
                  className="w-full"
                  options={db.groups.map((grp) => ({ value: grp.id, label: grp.name }))}
                />
              </div>
            )}

            <div className={fixedGroupId ? 'md:col-span-4' : 'md:col-span-3'}>
              <label htmlFor="att-date" className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-200">
                {t('attDate')}
              </label>
              <input
                id="att-date"
                type="date"
                value={lessonDate}
                onChange={(e) => setLessonDate(e.target.value)}
                className="th-input font-mono-num w-full px-3.5 py-2.5 text-base"
              />
              {errors.date && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.date}</p>}
            </div>

            <div className={fixedGroupId ? 'md:col-span-8' : 'md:col-span-5'}>
              <label htmlFor="att-topic" className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-200">
                {t('attTopic')}
              </label>
              <input
                id="att-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t('attTopicPlaceholder')}
                className="th-input w-full px-3.5 py-2.5 text-base"
              />
              {errors.topic && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.topic}</p>}
            </div>
          </div>

          <div className="th-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 px-5 py-4 dark:border-white/10">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t('navStudents')} ({groupStudents.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100/80 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                >
                  <CheckCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{t('attMarkAllPresent')}</span>
                </button>
                <button
                  type="submit"
                  className="btn-primary inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold"
                >
                  <Save className="h-4 w-4" />
                  <span>{t('saveChanges')}</span>
                </button>
              </div>
            </div>

            {groupStudents.length === 0 ? (
              <div className="p-8 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
                {t('noStudentsFound')}
              </div>
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-white/10">
                {groupStudents.map((stu) => {
                  const entry = entriesMap[stu.id] || {
                    studentId: stu.id,
                    attendance: 'present',
                    preparation: 'prepared',
                  };

                  return (
                    <div
                      key={stu.id}
                      className="flex flex-col justify-between gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar name={stu.fullName} size="sm" />
                        <p className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                          {stu.fullName}
                        </p>
                      </div>

                      {/* Fixed uniform-width compact segmented toggles so every row aligns straight */}
                      <div className="grid w-full shrink-0 grid-cols-[1fr_0.82fr_1.22fr] gap-1 rounded-md bg-slate-100 p-0.5 sm:w-[336px] dark:bg-[#1E232E]">
                        <button
                          type="button"
                          onClick={() => setAttendance(stu.id, 'present')}
                          className={`inline-flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded px-2 text-[11px] font-semibold transition-colors ${
                            entry.attendance === 'present'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>{t('attPresentLive')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAttendance(stu.id, 'late')}
                          className={`inline-flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded px-2 text-[11px] font-semibold transition-colors ${
                            entry.attendance === 'late'
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span>{t('attLate')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAttendance(stu.id, 'absent')}
                          className={`inline-flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded px-2 text-[11px] font-semibold transition-colors ${
                            entry.attendance === 'absent'
                              ? 'bg-rose-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                          }`}
                        >
                          <XCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{t('attAbsent')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </form>
      )}

      {/* Tarixçə — ONLY Date & Lesson Name shown by default; click to reveal attendance */}
      {activeTab === 'history' && (
        <div className="space-y-3">
          {!fixedGroupId && (
            <div className="th-card flex items-center gap-3 p-4">
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {t('statGroups')}:
              </span>
              <SelectMenu
                ariaLabel={t('statGroups')}
                value={historyGroupFilter}
                onChange={setHistoryGroupFilter}
                options={[
                  { value: 'all', label: t('all') },
                  ...db.groups.map((grp) => ({ value: grp.id, label: grp.name })),
                ]}
              />
            </div>
          )}

          {filteredHistory.length === 0 ? (
            <div className="th-card p-10 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
              {t('noHistoryYet')}
            </div>
          ) : (
          <div className="space-y-3">
            {filteredHistory.map((lesson) => {
              const isOpen = expandedLessonId === lesson.id;
              return (
                <article key={lesson.id} className="th-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedLessonId(isOpen ? null : lesson.id)}
                    className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-slate-50/70 sm:p-5 dark:hover:bg-white/5"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-3 sm:gap-4">
                      <span className="font-mono-num shrink-0 text-sm font-bold text-slate-600 dark:text-slate-300">
                        {formatAzDate(lesson.date)}
                      </span>
                      <h3 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                        {lesson.topic}
                      </h3>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-5 w-5 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-200/70 px-4 py-3 sm:px-5 dark:border-white/10">
                      <div className="divide-y divide-slate-200/50 dark:divide-white/5">
                        {lesson.entries.map((entry) => {
                          const stu = db.students.find((s) => s.id === entry.studentId);
                          if (!stu) return null;
                          return (
                            <div
                              key={entry.studentId}
                              className="flex items-center justify-between gap-3 py-2 text-sm"
                            >
                              <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                                {stu.fullName}
                              </span>
                              <AttendanceText status={entry.attendance} />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          )}
        </div>
      )}
      </SmoothScrollStage>
    </div>
  );
}
