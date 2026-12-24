import React, { useState } from 'react';
import { Calendar, FileText, Plus, Download, Upload } from 'lucide-react';
import type {
  AppDatabase,
  LessonRecord,
  MaterialCategory,
  UploadedFileItem,
  UserAccount,
} from '../../types/domain';
import { formatAzDate, getRolePermissions, validateLessonForm } from '../../utils/calculations';
import { CATEGORY_LABELS, FileUploader } from '../ui/FileUploader';
import { Modal } from '../ui/Modal';
import { SelectMenu } from '../ui/SelectMenu';

interface LessonArchiveViewProps {
  db: AppDatabase;
  currentUser: UserAccount;
  fixedGroupId?: string;
  onCreateArchiveLesson?: (input: {
    groupId: string;
    date: string;
    topic: string;
    notes: string;
    summary: string;
    homeworkText: string;
    files: UploadedFileItem[];
  }) => void;
  onAddFilesToLesson?: (lessonId: string, files: UploadedFileItem[]) => void;
  onUpdateLessonNotes?: (lessonId: string, notes: string, summary: string) => void;
}

export function LessonArchiveView({
  db,
  currentUser,
  fixedGroupId,
  onCreateArchiveLesson,
  onAddFilesToLesson,
  onUpdateLessonNotes,
}: LessonArchiveViewProps) {
  const perms = getRolePermissions(currentUser.role);
  const canManageContent = perms.canManageLessonNotesAndFiles;

  const [selectedGroupId, setSelectedGroupId] = useState(
    fixedGroupId || currentUser.linkedGroupId || db.groups[0]?.id || '',
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | MaterialCategory>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [uploadLessonId, setUploadLessonId] = useState<string | null>(null);
  const [editingLesson, setEditingLesson] = useState<LessonRecord | null>(null);

  const [date, setDate] = useState('2026-12-09');
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [summary, setSummary] = useState('');
  const [homeworkText, setHomeworkText] = useState('');
  const [newFiles, setNewFiles] = useState<UploadedFileItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [editNotes, setEditNotes] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [extraFiles, setExtraFiles] = useState<UploadedFileItem[]>([]);

  const activeGroupId = fixedGroupId || selectedGroupId;
  const lessons = db.lessons
    .filter((l) => l.groupId === activeGroupId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateLessonForm({ date, topic });
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    onCreateArchiveLesson?.({
      groupId: activeGroupId,
      date,
      topic: topic.trim(),
      notes: notes.trim(),
      summary: summary.trim(),
      homeworkText: homeworkText.trim(),
      files: newFiles,
    });
    setTopic('');
    setNotes('');
    setSummary('');
    setHomeworkText('');
    setNewFiles([]);
    setCreateOpen(false);
  };

  const handleSaveEditNotes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLesson) return;
    onUpdateLessonNotes?.(editingLesson.id, editNotes.trim(), editSummary.trim());
    setEditingLesson(null);
  };

  const handleUploadExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadLessonId || extraFiles.length === 0) return;
    onAddFilesToLesson?.(uploadLessonId, extraFiles);
    setExtraFiles([]);
    setUploadLessonId(null);
  };

  return (
    <div className="space-y-6">
      <div className="th-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          {!fixedGroupId && (
            <SelectMenu
              ariaLabel="Qrup"
              value={activeGroupId}
              onChange={setSelectedGroupId}
              options={db.groups.map((grp) => ({ value: grp.id, label: grp.name }))}
            />
          )}

          <SelectMenu
            ariaLabel="Kateqoriya"
            value={categoryFilter}
            onChange={(val) => setCategoryFilter(val as 'all' | MaterialCategory)}
            options={[
              { value: 'all', label: 'Bütün fayllar' },
              ...Object.entries(CATEGORY_LABELS).map(([k, v]) => ({ value: k, label: v })),
            ]}
          />
        </div>

        {canManageContent && onCreateArchiveLesson && (
          <button
            type="button"
            onClick={() => {
              setErrors({});
              setCreateOpen(true);
            }}
            className="btn-primary inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>Dərs əlavə et</span>
          </button>
        )}
      </div>

      {lessons.length === 0 ? (
        <div className="th-card flex flex-col items-center justify-center p-10 text-center">
          <FileText className="h-9 w-9 text-slate-300 dark:text-slate-600" />
          <p className="mt-2.5 text-sm font-semibold text-slate-500 dark:text-slate-400">
            Arxiv boşdur.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {lessons.map((lesson) => {
            const visibleFiles =
              categoryFilter === 'all'
                ? lesson.files
                : lesson.files.filter((f) => f.category === categoryFilter);

            return (
              <article key={lesson.id} className="th-card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="font-mono-num inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatAzDate(lesson.date)}
                    </span>
                    <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                      {lesson.topic}
                    </h3>
                  </div>

                  {canManageContent && (
                    <div className="flex flex-wrap gap-2">
                      {onUpdateLessonNotes && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLesson(lesson);
                            setEditNotes(lesson.notes);
                            setEditSummary(lesson.summary);
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          Düzəlt
                        </button>
                      )}
                      {onAddFilesToLesson && (
                        <button
                          type="button"
                          onClick={() => {
                            setUploadLessonId(lesson.id);
                            setExtraFiles([]);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-[#1E4B75] transition-colors hover:bg-sky-100/80 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-900/60"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>Fayl yüklə</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {lesson.notes && (
                  <p className="text-sm text-slate-600 dark:text-slate-300">{lesson.notes}</p>
                )}

                {visibleFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {visibleFiles.map((file) => (
                      <div
                        key={file.id}
                        className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#1E232E]"
                      >
                        <FileText className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {file.name}
                        </span>
                        {file.dataUrl && (
                          <a
                            href={file.dataUrl}
                            download={file.name}
                            className="text-[#265C8F] hover:underline dark:text-sky-400"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Dərs əlavə et">
        <form onSubmit={handleCreateSubmit} noValidate className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="arc-date" className="mb-1 block text-sm font-medium text-[#0F172A] dark:text-slate-200">
                Tarix
              </label>
              <input
                id="arc-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="th-input font-mono-num w-full px-3.5 py-2 text-base"
              />
            </div>
            <div>
              <label htmlFor="arc-topic" className="mb-1 block text-sm font-medium text-[#0F172A] dark:text-slate-200">
                Mövzu
              </label>
              <input
                id="arc-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="th-input w-full px-3.5 py-2 text-base"
              />
              {errors.topic && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.topic}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="arc-notes" className="mb-1 block text-sm font-medium text-[#0F172A] dark:text-slate-200">
              Qeyd
            </label>
            <textarea
              id="arc-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="th-input w-full px-3.5 py-2 text-base"
            />
          </div>

          <FileUploader
            files={newFiles}
            onAddFiles={(files) => setNewFiles((prev) => [...prev, ...files])}
            onRemoveFile={(id) => setNewFiles((prev) => prev.filter((f) => f.id !== id))}
            allowCategorySelect
            uploadedBy={currentUser.fullName}
            uploadedByRole={currentUser.role}
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="btn-primary rounded-lg px-5 py-2 text-sm font-semibold"
            >
              Əlavə et
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editingLesson)}
        onClose={() => setEditingLesson(null)}
        title="Qeydi düzəlt"
      >
        <form onSubmit={handleSaveEditNotes} className="space-y-4">
          <textarea
            rows={3}
            value={editNotes}
            onChange={(e) => setEditNotes(e.target.value)}
            className="th-input w-full px-3.5 py-2 text-base"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingLesson(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="btn-primary rounded-lg px-4 py-2 text-sm font-semibold"
            >
              Saxla
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(uploadLessonId)}
        onClose={() => setUploadLessonId(null)}
        title="Fayl yüklə"
      >
        <form onSubmit={handleUploadExtra} className="space-y-4">
          <FileUploader
            files={extraFiles}
            onAddFiles={(files) => setExtraFiles((prev) => [...prev, ...files])}
            onRemoveFile={(id) => setExtraFiles((prev) => prev.filter((f) => f.id !== id))}
            allowCategorySelect
            uploadedBy={currentUser.fullName}
            uploadedByRole={currentUser.role}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUploadLessonId(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              disabled={extraFiles.length === 0}
              className="btn-primary rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Əlavə et
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
