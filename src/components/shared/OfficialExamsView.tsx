import React, { useState } from 'react';
import { Calendar, Clock, Award, Plus, ChevronRight, Layers } from 'lucide-react';
import type {
  AppDatabase,
  ExamResult,
  ExtraSession,
  OfficialExam,
  UserAccount,
} from '../../types/domain';
import { calculateGroupRanking, formatAzDate } from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';
import { Modal } from '../ui/Modal';
import { SelectMenu } from '../ui/SelectMenu';
import { SmoothScrollStage } from '../ui/SmoothScrollStage';

interface OfficialExamsViewProps {
  db: AppDatabase;
  currentUser: UserAccount;
  onAddOfficialExam?: (input: Omit<OfficialExam, 'id'>) => void;
}

type SelectedExamDetail =
  | { kind: 'official'; exam: OfficialExam }
  | { kind: 'group_exam'; session: ExtraSession; groupName: string }
  | { kind: 'result'; result: ExamResult; groupName: string };

type ExamsSubTab = 'exams' | 'results';

export function OfficialExamsView({
  db,
  currentUser,
  onAddOfficialExam,
}: OfficialExamsViewProps) {
  const { t } = useLanguage();
  const [activeSubTab, setActiveSubTab] = useState<ExamsSubTab>('exams');
  const [providerFilter, setProviderFilter] = useState<'all' | OfficialExam['provider']>('all');
  const [resultGroupFilter, setResultGroupFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<SelectedExamDetail | null>(null);
  const [resultSort, setResultSort] = useState<'score_desc' | 'score_asc' | 'att_desc' | 'act_desc' | 'subj_desc'>('score_desc');

  const [provider, setProvider] = useState<OfficialExam['provider']>('OTK');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-28');
  const [time, setTime] = useState('10:00');
  const [gradeScope, setGradeScope] = useState('11-ci siniflər');
  const [description, setDescription] = useState('');

  const officialExams = (db.officialExams || []).filter((ex) =>
    providerFilter === 'all' ? true : ex.provider === providerFilter,
  );

  // Filter group exam days & results relevant to the current user
  const relevantGroupIds = (() => {
    if (currentUser.role === 'teacher') return db.groups.map((g) => g.id);
    if (currentUser.role === 'parent') {
      const childIds =
        currentUser.linkedStudentIds && currentUser.linkedStudentIds.length > 0
          ? currentUser.linkedStudentIds
          : currentUser.linkedStudentId
            ? [currentUser.linkedStudentId]
            : [];
      return db.students
        .filter((s) => childIds.includes(s.id))
        .map((s) => s.groupId);
    }
    return currentUser.linkedGroupId ? [currentUser.linkedGroupId] : [];
  })();

  const upcomingGroupExams = (db.extraSessions || [])
    .filter((s) => s.type === 'exam' && relevantGroupIds.includes(s.groupId))
    .sort((a, b) => a.date.localeCompare(b.date));

  const groupExamResults = (db.examResults || []).filter(
    (r) =>
      relevantGroupIds.includes(r.groupId) &&
      (resultGroupFilter === 'all' || r.groupId === resultGroupFilter),
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !onAddOfficialExam) return;
    onAddOfficialExam({
      provider,
      title: title.trim(),
      date,
      time,
      gradeScope: gradeScope.trim() || 'Bütün siniflər',
      description: description.trim(),
    });
    setTitle('');
    setDescription('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation: Sınaqlar | Nəticələr */}
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#141820]">
        <button
          type="button"
          onClick={() => setActiveSubTab('exams')}
          className={`min-h-[40px] rounded-md px-5 py-1.5 text-sm font-bold transition-colors ${
            activeSubTab === 'exams'
              ? 'btn-primary'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          {t('examsTab')}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('results')}
          className={`min-h-[40px] rounded-md px-5 py-1.5 text-sm font-bold transition-colors ${
            activeSubTab === 'results'
              ? 'btn-primary'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          {t('resultsTab')}
        </button>
      </div>

      <SmoothScrollStage
        viewKey={activeSubTab}
        index={activeSubTab === 'exams' ? 0 : 1}
        compact
      >
        {activeSubTab === 'exams' ? (
          <div className="space-y-7">
            {/* Provider Filter & Add Button */}
            <div className="th-card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <div className="flex flex-wrap gap-2">
                {(['all', 'OTK', 'Güvən', 'DİM'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setProviderFilter(p)}
                    className={`min-h-[42px] rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                      providerFilter === p
                        ? 'btn-primary'
                        : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200 dark:bg-[#1E232E] dark:text-slate-300 dark:hover:bg-[#252B38]'
                    }`}
                  >
                    {p === 'all' ? t('all') : p}
                  </button>
                ))}
              </div>

              {currentUser.role === 'teacher' && onAddOfficialExam && (
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('addOfficialExam')}</span>
                </button>
              )}
            </div>

            {/* Official OTK / Güvən / DİM Exams — Short title ONLY on card, click for details */}
            <section className="space-y-4">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                {t('officialExamsTitle')}
              </h2>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {officialExams.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedDetail({ kind: 'official', exam: ex })}
                    className="th-card-interactive flex min-h-[84px] items-center justify-between gap-4 p-5 text-left hover:border-violet-300 sm:p-6 dark:hover:border-violet-500/40"
                  >
                    <h3 className="text-lg font-bold leading-snug text-slate-900 dark:text-slate-100">
                      {ex.title}
                    </h3>
                    <ChevronRight className="h-5 w-5 shrink-0 text-violet-500" />
                  </button>
                ))}
              </div>
            </section>

            {/* Group Mock Exams — Title ONLY on card, click for details */}
            {providerFilter === 'all' && (
              <section className="space-y-4">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                  {t('groupExamsTitle')}
                </h2>

                {upcomingGroupExams.length === 0 ? (
                  <div className="th-card p-6 text-base text-slate-500 dark:text-slate-400">
                    {t('noGroupExams')}
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {upcomingGroupExams.map((ex) => {
                      const grp = db.groups.find((g) => g.id === ex.groupId);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() =>
                            setSelectedDetail({
                              kind: 'group_exam',
                              session: ex,
                              groupName: grp?.name || 'Cüt 2',
                            })
                          }
                          className="th-card-interactive flex min-h-[80px] items-center justify-between gap-4 p-5 text-left hover:border-indigo-300 dark:hover:border-indigo-500/40"
                        >
                          <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {ex.title}
                          </p>
                          <ChevronRight className="h-5 w-5 shrink-0 text-indigo-500" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        ) : (
          /* Nəticələr — ONLY teacher's group exam results */
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                {t('latestResultsTitle')}
              </h2>
              {currentUser.role === 'teacher' && db.groups.length > 1 && (
                <SelectMenu
                  ariaLabel={t('statGroups')}
                  value={resultGroupFilter}
                  onChange={setResultGroupFilter}
                  options={[
                    { value: 'all', label: t('all') },
                    ...db.groups.map((grp) => ({ value: grp.id, label: grp.name })),
                  ]}
                />
              )}
            </div>

            {groupExamResults.length === 0 ? (
              <div className="th-card flex flex-col items-center justify-center p-10 text-center">
                <Award className="h-9 w-9 text-slate-300 dark:text-slate-600" />
                <p className="mt-2.5 text-base font-semibold text-slate-600 dark:text-slate-400">
                  {t('noExamResults')}
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {groupExamResults.map((res) => {
                  const grp = db.groups.find((g) => g.id === res.groupId);
                  return (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() =>
                        setSelectedDetail({
                          kind: 'result',
                          result: res,
                          groupName: grp?.name || 'Cüt 2',
                        })
                      }
                      className="th-card-interactive flex min-h-[84px] items-center justify-between gap-4 p-5 text-left hover:border-emerald-300 sm:p-6 dark:hover:border-emerald-500/40"
                    >
                      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {res.examTitle}
                      </h3>
                      <ChevronRight className="h-5 w-5 shrink-0 text-emerald-500" />
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </SmoothScrollStage>

      {/* Exam Details Modal (shows all details when clicking an exam card) */}
      <Modal
        isOpen={Boolean(selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        title={
          selectedDetail?.kind === 'official'
            ? selectedDetail.exam.title
            : selectedDetail?.kind === 'group_exam'
              ? selectedDetail.session.title
              : selectedDetail?.kind === 'result'
                ? selectedDetail.result.examTitle
                : ''
        }
      >
        {selectedDetail?.kind === 'official' && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Qurum</p>
                <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {selectedDetail.exam.provider}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Sinif</p>
                <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {selectedDetail.exam.gradeScope}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tarix</p>
                <p className="font-mono-num mt-1 inline-flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                  <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  {formatAzDate(selectedDetail.exam.date)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Saat</p>
                <p className="font-mono-num mt-1 inline-flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                  <Clock className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  {selectedDetail.exam.time}
                </p>
              </div>
            </div>

            {selectedDetail.exam.description && (
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Məlumat</p>
                <p className="mt-1.5 text-base leading-relaxed text-slate-900 dark:text-slate-200">
                  {selectedDetail.exam.description}
                </p>
              </div>
            )}
          </div>
        )}

        {selectedDetail?.kind === 'group_exam' && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Qrup</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                  <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  {selectedDetail.groupName}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tarix</p>
                <p className="font-mono-num mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                  {formatAzDate(selectedDetail.session.date)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Saat</p>
                <p className="font-mono-num mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                  {selectedDetail.session.time}
                </p>
              </div>
            </div>
            {selectedDetail.session.note && (
              <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Qeyd</p>
                <p className="mt-1.5 text-base text-slate-900 dark:text-slate-200">
                  {selectedDetail.session.note}
                </p>
              </div>
            )}
          </div>
        )}

        {selectedDetail?.kind === 'result' && (() => {
          const res = selectedDetail.result;
          const targetStuId =
            currentUser.role === 'parent'
              ? currentUser.linkedStudentIds?.[0] || currentUser.linkedStudentId
              : currentUser.linkedStudentId;
          const myEntry = targetStuId
            ? res.entries.find((e) => e.studentId === targetStuId)
            : null;
          const avg =
            res.entries.length > 0
              ? Math.round(
                  res.entries.reduce((a, b) => a + b.score, 0) / res.entries.length,
                )
              : 0;
          return (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Qrup</p>
                  <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                    {selectedDetail.groupName}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#1E232E]">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tarix</p>
                  <p className="font-mono-num mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                    {formatAzDate(res.date)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-indigo-200/80 bg-indigo-50/70 p-4 dark:border-indigo-500/25 dark:bg-indigo-950/30">
                <span className="inline-flex items-center gap-2 text-base font-bold text-indigo-900 dark:text-indigo-200">
                  <Award className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  {myEntry ? 'Nəticə' : 'Qrup ortalaması'}
                </span>
                <span className="font-mono-num text-xl font-extrabold text-slate-900 dark:text-white">
                  {myEntry ? myEntry.score : avg} / {res.maxScore}
                </span>
              </div>

              {currentUser.role === 'teacher' && res.entries.length > 0 && (() => {
                const ranking = calculateGroupRanking(
                  res.groupId,
                  db.students,
                  db.lessons,
                  db.homeworks,
                  db.submissions,
                  db.examResults || [],
                );
                const sortedEntries = [...res.entries].sort((a, b) => {
                  const ra = ranking.find((r) => r.student.id === a.studentId);
                  const rb = ranking.find((r) => r.student.id === b.studentId);
                  if (resultSort === 'score_asc') return a.score - b.score;
                  if (resultSort === 'att_desc') {
                    return (rb?.attendancePercentage ?? 0) - (ra?.attendancePercentage ?? 0);
                  }
                  if (resultSort === 'act_desc') {
                    return (rb?.ratingScore ?? 0) - (ra?.ratingScore ?? 0);
                  }
                  if (resultSort === 'subj_desc') {
                    return (rb?.averageExamScore ?? b.score) - (ra?.averageExamScore ?? a.score);
                  }
                  return b.score - a.score;
                });
                return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t('navStudents')}
                      </p>
                      <SelectMenu
                        ariaLabel={t('sortByScoreDesc')}
                        value={resultSort}
                        onChange={(val) => setResultSort(val as typeof resultSort)}
                        options={[
                          { value: 'score_desc', label: t('sortByScoreDesc') },
                          { value: 'score_asc', label: t('sortByScoreAsc') },
                          { value: 'subj_desc', label: t('sortBySubjectScoreDesc') },
                          { value: 'att_desc', label: t('sortByAttendanceDesc') },
                          { value: 'act_desc', label: t('sortByActivityDesc') },
                        ]}
                      />
                    </div>
                    <div className="divide-y divide-slate-200/70 rounded-lg border border-slate-200/80 dark:divide-white/10 dark:border-white/10">
                      {sortedEntries.map((entry) => {
                        const stu = db.students.find((s) => s.id === entry.studentId);
                        if (!stu) return null;
                        const rk = ranking.find((r) => r.student.id === entry.studentId);
                        return (
                          <div
                            key={entry.studentId}
                            className="flex items-center justify-between px-4 py-2.5 text-sm"
                          >
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {stu.fullName}
                            </span>
                            <div className="flex items-center gap-2.5">
                              {(resultSort === 'att_desc' || resultSort === 'act_desc') && rk && (
                                <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                                  {resultSort === 'att_desc'
                                    ? `${rk.attendancePercentage}%`
                                    : `${rk.ratingScore} ${t('pointsUnit')}`}
                                </span>
                              )}
                              <span className="font-mono-num font-bold text-[#265C8F] dark:text-sky-300">
                                {entry.score} / {res.maxScore}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          );
        })()}
      </Modal>

      {/* Teacher Add Official Exam Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Rəsmi sınaq əlavə et"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-100">
                Qurum
              </label>
              <SelectMenu
                ariaLabel="Qurum"
                value={provider}
                onChange={(val) => setProvider(val as OfficialExam['provider'])}
                className="w-full"
                options={[
                  { value: 'OTK', label: 'OTK' },
                  { value: 'Güvən', label: 'Güvən' },
                  { value: 'DİM', label: 'DİM' },
                ]}
              />
            </div>
            <div>
              <label htmlFor="off-scope" className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sinif
              </label>
              <input
                id="off-scope"
                type="text"
                value={gradeScope}
                onChange={(e) => setGradeScope(e.target.value)}
                className="th-input w-full px-3.5 py-2.5 text-base"
              />
            </div>
          </div>

          <div>
            <label htmlFor="off-title" className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-100">
              Sınağın adı
            </label>
            <input
              id="off-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="OTK Blok - III qrup"
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="off-date" className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tarix
              </label>
              <input
                id="off-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="th-input font-mono-num w-full px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label htmlFor="off-time" className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-100">
                Saat
              </label>
              <input
                id="off-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="th-input font-mono-num w-full px-3.5 py-2.5 text-base"
              />
            </div>
          </div>

          <div>
            <label htmlFor="off-desc" className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-100">
              Qeyd
            </label>
            <input
              id="off-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="btn-primary min-h-[40px] rounded-lg px-5 py-2 text-sm font-bold"
            >
              Əlavə et
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
