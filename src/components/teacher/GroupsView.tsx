import React, { useState } from 'react';
import { Plus, ArrowRight } from 'lucide-react';
import type { AppDatabase, PlanTier } from '../../types/domain';
import {
  AZ_WEEKDAYS,
  canCreateGroupUnderPlan,
  validateGroupForm,
} from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';
import { Modal } from '../ui/Modal';
import { PlanLimitNotice } from '../shared/PlanLimitNotice';

interface GroupsViewProps {
  db: AppDatabase;
  plan?: PlanTier;
  onOpenPlans?: () => void;
  onOpenGroup: (groupId: string) => void;
  onCreateGroup: (input: {
    name: string;
    subject: string;
    lessonDays: string[];
    startTime: string;
    description: string;
  }) => void;
}

export function GroupsView({
  db,
  plan,
  onOpenPlans,
  onOpenGroup,
  onCreateGroup,
}: GroupsViewProps) {
  const { t } = useLanguage();
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [lessonDays, setLessonDays] = useState<string[]>(['Bazar ertəsi', 'Çərşənbə']);
  const [startTime, setStartTime] = useState('16:00');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const tutorSubject = db.groups[0]?.subject || 'Riyaziyyat';
  const groupLimit = canCreateGroupUnderPlan(db, plan);

  const toggleDay = (day: string) => {
    setLessonDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupLimit.allowed) return;
    const errs = validateGroupForm({ name, subject: tutorSubject, lessonDays, startTime });
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    onCreateGroup({
      name: name.trim(),
      subject: tutorSubject,
      lessonDays,
      startTime,
      description: '',
    });
    setName('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono-num inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 dark:border-white/10 dark:bg-[#181C24] dark:text-slate-200">
          {t('statGroups')}: {groupLimit.current} / {groupLimit.max ?? '∞'}
        </span>

        <button
          type="button"
          disabled={!groupLimit.allowed}
          onClick={() => {
            setErrors({});
            setCreateOpen(true);
          }}
          className="btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-lg px-5 py-2.5 text-base font-bold disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-5 w-5" />
          <span>{t('newGroup')}</span>
        </button>
      </div>

      {!groupLimit.allowed && (
        <PlanLimitNotice
          message={`Cari planda maksimum ${groupLimit.max} qrup açmaq olar. Daha çox qrup üçün planı yüksəldin.`}
          onOpenPlans={onOpenPlans}
        />
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {db.groups.map((group) => (
          <button
            key={group.id}
            type="button"
            onClick={() => onOpenGroup(group.id)}
            className="th-card-interactive flex min-h-[120px] flex-col justify-between p-6 text-left hover:border-indigo-300 dark:hover:border-indigo-500/40"
          >
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {group.name}
            </h3>

            <div className="mt-5 flex items-center justify-between text-base font-bold text-indigo-600 dark:text-indigo-300">
              <span>{t('enterGroup')}</span>
              <ArrowRight className="h-5 w-5" />
            </div>
          </button>
        ))}
      </div>

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title={`${t('newGroup')} ${t('statGroups').toLowerCase()}`}>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="grp-name"
              className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-200"
            >
              {t('statGroups')}
            </label>
            <input
              id="grp-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Cüt 6"
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
            {errors.name && <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.name}</p>}
          </div>

          <div>
            <label
              htmlFor="grp-time"
              className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-200"
            >
              Saat
            </label>
            <input
              id="grp-time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="th-input font-mono-num w-full px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-200">
              Günlər
            </span>
            <div className="flex flex-wrap gap-2">
              {AZ_WEEKDAYS.map((day) => {
                const selected = lessonDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-400/60 dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="btn-primary min-h-[40px] rounded-lg px-5 py-2 text-sm font-bold"
            >
              {t('create')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
