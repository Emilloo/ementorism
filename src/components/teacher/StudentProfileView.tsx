import { useState } from 'react';
import { ArrowLeft, Copy, Check, Save } from 'lucide-react';
import type { AppDatabase, Student } from '../../types/domain';
import { calculateStudentStats, formatAzDate, getAttendanceToneClass } from '../../utils/calculations';
import { StudentActivityChart } from '../ui/Charts';
import { AttendanceText, PreparationText } from '../ui/StatusLabels';
import { UserAvatar } from '../ui/BrandMark';
import { MonthlyAbsencePicker } from '../shared/MonthlyAbsencePicker';

interface StudentProfileViewProps {
  db: AppDatabase;
  student: Student;
  onBack: () => void;
  onSaveNote: (studentId: string, note: string) => void;
}

export function StudentProfileView({
  db,
  student,
  onBack,
  onSaveNote,
}: StudentProfileViewProps) {
  const [noteDraft, setNoteDraft] = useState(student.teacherNotes);
  const [noteSaved, setNoteSaved] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const group = db.groups.find((g) => g.id === student.groupId);
  const stats = calculateStudentStats(
    student.id,
    student.groupId,
    db.lessons,
    db.homeworks,
    db.submissions,
  );

  const studentLessons = db.lessons
    .filter((l) => l.groupId === student.groupId && l.entries.some((e) => e.studentId === student.id))
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleSaveNote = () => {
    onSaveNote(student.id, noteDraft.trim());
    setNoteSaved(true);
    window.setTimeout(() => setNoteSaved(false), 2000);
  };

  const handleCopyParentCode = async () => {
    try {
      await navigator.clipboard.writeText(student.parentAccessCode);
    } catch {
      // Ignore
    }
    setCodeCopied(true);
    window.setTimeout(() => setCodeCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="th-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#265C8F] dark:text-slate-400 dark:hover:text-sky-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Şagirdlər</span>
          </button>
          <div className="flex items-center gap-3">
            <UserAvatar name={student.fullName} size="lg" />
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {student.fullName}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {group?.name}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyParentCode}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-[#1E4B75] transition-colors hover:bg-sky-100/80 dark:border-sky-500/30 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-900/60"
        >
          {codeCopied ? <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" /> : <Copy className="h-4 w-4" />}
          <span className="font-mono-num">{student.parentAccessCode}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="th-card p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Davamiyyət</p>
          <p className={`font-mono-num mt-1 text-2xl font-extrabold ${getAttendanceToneClass(stats.attendancePercentage)}`}>
            {stats.attendancePercentage}%
          </p>
        </div>
        <div className="th-card p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Hazırlıq</p>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {stats.preparationPercentage}%
          </p>
        </div>
        <div className="th-card p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Qayıb</p>
          <p
            className={`font-mono-num mt-1 text-2xl font-extrabold ${
              stats.absentCount > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {stats.absentCount}
          </p>
        </div>
        <div className="th-card p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tapşırıq</p>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {stats.homeworkCompletedCount}/{stats.homeworkTotal}
          </p>
        </div>
      </div>

      <MonthlyAbsencePicker studentId={student.id} lessons={studentLessons} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="th-card min-w-0 p-5 lg:col-span-7">
          <StudentActivityChart studentId={student.id} lessons={studentLessons} />
        </div>

        <div className="th-card flex min-w-0 flex-col justify-between p-5 lg:col-span-5">
          <div className="space-y-2">
            <label htmlFor="teacher-student-note" className="block text-base font-bold text-slate-900 dark:text-slate-100">
              Müəllim qeydi
            </label>
            <textarea
              id="teacher-student-note"
              rows={4}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Valideyn panelində görünəcək qeyd..."
              className="th-input w-full p-3 text-sm"
            />
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {noteSaved ? 'Saxlanıldı' : ''}
            </span>
            <button
              type="button"
              onClick={handleSaveNote}
              className="btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold"
            >
              <Save className="h-4 w-4" />
              <span>Saxla</span>
            </button>
          </div>
        </div>
      </div>

      <section className="th-card p-5">
        <h3 className="text-base font-bold text-[#0F172A] dark:text-white">Dərs tarixçəsi</h3>
        {studentLessons.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Hələ dərs tarixçəsi yoxdur.</p>
        ) : (
        <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {studentLessons.map((les) => {
            const entry = les.entries.find((e) => e.studentId === student.id)!;
            return (
              <div key={les.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-white">{les.topic}</p>
                  <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {formatAzDate(les.date)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <AttendanceText status={entry.attendance} />
                  <PreparationText status={entry.preparation} />
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>
    </div>
  );
}
