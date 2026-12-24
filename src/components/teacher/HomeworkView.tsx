import React, { useState } from 'react';
import { Plus, Calendar, FileText, Download, ChevronDown, ChevronUp } from 'lucide-react';
import type {
  AppDatabase,
  PlanTier,
  UploadedFileItem,
  UserAccount,
} from '../../types/domain';
import {
  formatAzDate,
  getPlanLimits,
  validateHomeworkForm,
} from '../../utils/calculations';
import { Modal } from '../ui/Modal';
import { FileUploader } from '../ui/FileUploader';
import { SelectMenu } from '../ui/SelectMenu';
import { PlanLimitNotice } from '../shared/PlanLimitNotice';

interface HomeworkViewProps {
  db: AppDatabase;
  currentUser: UserAccount;
  fixedGroupId?: string;
  plan?: PlanTier;
  onOpenPlans?: () => void;
  onCreateHomework: (input: {
    groupId: string;
    title: string;
    description: string;
    deadline: string;
    attachments: UploadedFileItem[];
  }) => void;
}

export function HomeworkView({
  db,
  currentUser,
  fixedGroupId,
  plan,
  onOpenPlans,
  onCreateHomework,
}: HomeworkViewProps) {
  const canAddHomework = getPlanLimits(plan).canAddHomework;
  const [groupFilter, setGroupFilter] = useState(fixedGroupId || 'all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [groupId, setGroupId] = useState(fixedGroupId || db.groups[0]?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('2026-12-15');
  const [attachments, setAttachments] = useState<UploadedFileItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const activeGroupFilter = fixedGroupId || groupFilter;
  const filteredHomeworks = db.homeworks
    .filter((hw) => (activeGroupFilter === 'all' ? true : hw.groupId === activeGroupFilter))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAddHomework) return;
    const targetGroupId = fixedGroupId || groupId;
    const errs = validateHomeworkForm({ title, description, deadline, groupId: targetGroupId });
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    onCreateHomework({
      groupId: targetGroupId,
      title: title.trim(),
      description: description.trim(),
      deadline,
      attachments,
    });
    setTitle('');
    setDescription('');
    setAttachments([]);
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="th-card flex flex-wrap items-center justify-between gap-3 p-4">
        {!fixedGroupId ? (
          <SelectMenu
            ariaLabel="Qrup"
            value={groupFilter}
            onChange={setGroupFilter}
            options={[
              { value: 'all', label: 'Hamısı' },
              ...db.groups.map((g) => ({ value: g.id, label: g.name })),
            ]}
          />
        ) : (
          <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">Ev Tapşırıqları</h3>
        )}

        <button
          type="button"
          disabled={!canAddHomework}
          onClick={() => {
            setErrors({});
            setCreateOpen(true);
          }}
          className="btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Yeni tapşırıq</span>
        </button>
      </div>

      {!canAddHomework && (
        <PlanLimitNotice
          message="Adi (pulsuz) planda ev tapşırığı yazmaq olmur. Limitsiz ev tapşırığı üçün Plus, Pro və ya Ultra plana keçin."
          onOpenPlans={onOpenPlans}
        />
      )}

      {filteredHomeworks.length === 0 ? (
        <div className="th-card flex flex-col items-center justify-center p-10 text-center">
          <FileText className="h-9 w-9 text-slate-300 dark:text-slate-600" />
          <p className="mt-2.5 text-base font-semibold text-slate-600 dark:text-slate-400">
            Ev tapşırığı yoxdur.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredHomeworks.map((hw) => {
            const isOpen = expandedId === hw.id;
            return (
              <article key={hw.id} className="th-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : hw.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 p-5 text-left transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">{hw.title}</h3>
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
                    <p className="text-base text-slate-700 dark:text-slate-300">{hw.description}</p>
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
                              <a href={f.dataUrl} download={f.name} aria-label={`${f.name} yüklə`}>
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
          })}
        </div>
      )}

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Yeni ev tapşırığı">
        <form onSubmit={handleCreateSubmit} noValidate className="space-y-4">
          {!fixedGroupId && (
            <div>
              <label className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-slate-200">
                Qrup
              </label>
              <SelectMenu
                ariaLabel="Qrup"
                value={groupId}
                onChange={setGroupId}
                className="w-full"
                options={db.groups.map((grp) => ({ value: grp.id, label: grp.name }))}
              />
            </div>
          )}

          <div>
            <label htmlFor="hw-deadline" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-slate-200">
              Son tarix
            </label>
            <input
              id="hw-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="th-input font-mono-num w-full px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label htmlFor="hw-title" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-slate-200">
              Başlıq
            </label>
            <input
              id="hw-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
            {errors.title && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="hw-desc" className="mb-1 block text-sm font-semibold text-[#0F172A] dark:text-slate-200">
              Tapşırıq
            </label>
            <textarea
              id="hw-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
            {errors.description && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.description}</p>}
          </div>

          <FileUploader
            files={attachments}
            onAddFiles={(files) => setAttachments((prev) => [...prev, ...files])}
            onRemoveFile={(id) => setAttachments((prev) => prev.filter((f) => f.id !== id))}
            defaultCategory="homework"
            uploadedBy={currentUser.fullName}
            uploadedByRole={currentUser.role}
          />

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
              Paylaş
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
