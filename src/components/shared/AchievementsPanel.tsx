import React, { useRef, useState } from 'react';
import {
  Award,
  Image as ImageIcon,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type {
  AchievementCategory,
  ProfileAchievement,
  SharedExamResult,
  ShowcaseStudent,
  UserAccount,
  UserProfilePatch,
} from '../../types/domain';
import { formatAzDate } from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';
import { SelectMenu } from '../ui/SelectMenu';
import { SmoothScrollStage } from '../ui/SmoothScrollStage';
import { Modal } from '../ui/Modal';
import { UserAvatar } from '../ui/BrandMark';

type AchievementSubTab = 'successes' | 'results' | 'skills';
type ResultsAudienceTab = 'personal' | 'students';

const CATEGORY_OPTIONS: AchievementCategory[] = ['Olimpiada', 'DİM', 'İdman', 'Digər'];

const CATEGORY_BADGES: Record<AchievementCategory, string> = {
  Olimpiada: 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200',
  DİM: 'bg-sky-100 text-[#1E4B75] dark:bg-sky-950/60 dark:text-sky-200',
  İdman: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  Digər: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const SKILL_SUGGESTIONS = [
  'Python',
  'C++',
  'JavaScript',
  'Riyaziyyat',
  'Fizika',
  'Analitik düşüncə',
  'Məntiq',
  'İngilis dili',
  'Alqoritmlər',
];

const SKILL_PILL_COLORS = [
  'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-200',
  'border-sky-200 bg-sky-50 text-[#1E4B75] dark:border-sky-500/30 dark:bg-sky-950/50 dark:text-sky-200',
  'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-950/50 dark:text-indigo-200',
  'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200',
];

function readImageAsDataUrl(file: File, onDone: (dataUrl: string) => void) {
  if (!file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      onDone(reader.result);
    }
  };
  reader.readAsDataURL(file);
}

interface AchievementsPanelProps {
  user: UserAccount;
  onUpdateProfile?: (patch: UserProfilePatch) => void;
  readOnly?: boolean;
}

/**
 * Portfolio sub-sections inside Profile ("Uğurlar", "Nəticələr", "Bacarıqlar")
 * for teachers, students, and student administrators.
 */
export function AchievementsPanel({
  user,
  onUpdateProfile,
  readOnly = false,
}: AchievementsPanelProps) {
  const { t } = useLanguage();
  const canEdit = !readOnly && Boolean(onUpdateProfile);
  const isTeacher = user.role === 'teacher';
  const [subTab, setSubTab] = useState<AchievementSubTab>('successes');
  const [resultsTab, setResultsTab] = useState<ResultsAudienceTab>('personal');
  const [selectedResultModal, setSelectedResultModal] = useState<SharedExamResult | null>(null);

  // Uğurlar form states
  const [achCategory, setAchCategory] = useState<AchievementCategory>('Olimpiada');
  const [achTitle, setAchTitle] = useState('');
  const [achYear, setAchYear] = useState('2026');

  // Nəticələr form states
  const [examName, setExamName] = useState('');
  const [examScore, setExamScore] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examImageUrl, setExamImageUrl] = useState('');
  const resultImgInputRef = useRef<HTMLInputElement | null>(null);

  // Müəllim -> Tələbələr form states
  const [stuName, setStuName] = useState('');
  const [stuScore, setStuScore] = useState('');
  const [stuNote, setStuNote] = useState('');
  const [stuPhotoUrl, setStuPhotoUrl] = useState('');
  const stuPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Bacarıqlar form state
  const [skillInput, setSkillInput] = useState('');

  const achievements = user.achievements || [];
  const sharedResults = user.sharedExamResults || [];
  const showcaseStudents = user.showcaseStudents || [];
  const skills = user.skills || [];

  const handleAddAchievement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!achTitle.trim() || !onUpdateProfile) return;
    const nextItem: ProfileAchievement = {
      id: `ach-${Date.now()}`,
      category: achCategory,
      title: achTitle.trim(),
      year: achYear.trim() || undefined,
    };
    onUpdateProfile({ achievements: [nextItem, ...achievements] });
    setAchTitle('');
  };

  const handleRemoveAchievement = (id: string) => {
    onUpdateProfile?.({ achievements: achievements.filter((a) => a.id !== id) });
  };

  const handleAddResult = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim() || !examScore.trim() || !onUpdateProfile) return;
    const nextItem: SharedExamResult = {
      id: `shr-${Date.now()}`,
      examName: examName.trim(),
      score: examScore.trim(),
      date: examDate.trim() || undefined,
      imageDataUrl: examImageUrl || undefined,
    };
    onUpdateProfile({ sharedExamResults: [nextItem, ...sharedResults] });
    setExamName('');
    setExamScore('');
    setExamDate('');
    setExamImageUrl('');
  };

  const handleRemoveResult = (id: string) => {
    onUpdateProfile?.({ sharedExamResults: sharedResults.filter((r) => r.id !== id) });
  };

  const handleAddShowcaseStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stuName.trim() || !stuScore.trim() || !onUpdateProfile) return;
    const nextStudent: ShowcaseStudent = {
      id: `top-${Date.now()}`,
      fullName: stuName.trim(),
      score: stuScore.trim(),
      note: stuNote.trim(),
      photoDataUrl: stuPhotoUrl || undefined,
    };
    onUpdateProfile({ showcaseStudents: [nextStudent, ...showcaseStudents] });
    setStuName('');
    setStuScore('');
    setStuNote('');
    setStuPhotoUrl('');
  };

  const handleRemoveShowcaseStudent = (id: string) => {
    onUpdateProfile?.({ showcaseStudents: showcaseStudents.filter((s) => s.id !== id) });
  };

  const addSkillValue = (raw: string) => {
    const clean = raw.trim();
    if (!clean || !onUpdateProfile) return;
    if (skills.some((s) => s.toLowerCase() === clean.toLowerCase())) return;
    onUpdateProfile({ skills: [...skills, clean] });
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    addSkillValue(skillInput);
    setSkillInput('');
  };

  const handleRemoveSkill = (skill: string) => {
    onUpdateProfile?.({ skills: skills.filter((s) => s !== skill) });
  };

  const subTabs: {
    id: AchievementSubTab;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
    iconColor: string;
  }[] = [
    {
      id: 'successes',
      label: t('achSuccesses'),
      count: achievements.length,
      icon: Trophy,
      iconColor: 'text-violet-600 dark:text-violet-400',
    },
    {
      id: 'results',
      label: t('achExamResults'),
      count: isTeacher ? sharedResults.length + showcaseStudents.length : sharedResults.length,
      icon: Award,
      iconColor: 'text-indigo-600 dark:text-indigo-400',
    },
    {
      id: 'skills',
      label: t('achSkills'),
      count: skills.length,
      icon: Sparkles,
      iconColor: 'text-teal-600 dark:text-teal-400',
    },
  ];

  const availableSuggestions = SKILL_SUGGESTIONS.filter(
    (s) => !skills.some((existing) => existing.toLowerCase() === s.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      {/* 3 Sub-sections inside Nailiyyətlər: Uğurlar · Nəticələr · Bacarıqlar */}
      <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-white p-1.5 dark:border-white/10 dark:bg-[#141820]">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-bold transition-colors ${
                active
                  ? 'btn-primary'
                  : 'text-slate-700 hover:bg-slate-100/80 dark:text-slate-200 dark:hover:bg-white/5'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : tab.iconColor}`} />
              <span className="truncate">{tab.label}</span>
              <span
                className={`font-mono-num rounded px-1.5 py-0.5 text-xs ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <SmoothScrollStage
        viewKey={subTab}
        index={subTabs.findIndex((item) => item.id === subTab)}
        compact
      >
        {/* 1. UĞURLAR (Olimpiada, DİM, İdman və digər) */}
        {subTab === 'successes' && (
          <div className="space-y-4">
            {canEdit && (
            <form onSubmit={handleAddAchievement} className="th-card space-y-3 p-5">
              <div className="grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-3">
                  <SelectMenu
                    ariaLabel={t('achCategoryLabel')}
                    value={achCategory}
                    onChange={(val) => setAchCategory(val as AchievementCategory)}
                    className="w-full"
                    options={CATEGORY_OPTIONS.map((cat) => ({ value: cat, label: cat }))}
                  />
                </div>
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    value={achTitle}
                    onChange={(e) => setAchTitle(e.target.value)}
                    placeholder={t('achTitlePlaceholder')}
                    className="th-input min-h-[42px] w-full px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={achYear}
                    onChange={(e) => setAchYear(e.target.value)}
                    placeholder={t('achYearPlaceholder')}
                    className="th-input font-mono-num min-h-[42px] w-full px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('add')}</span>
                </button>
              </div>
            </form>
            )}

            {achievements.length === 0 ? (
              <div className="th-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('achEmptySuccesses')}
              </div>
            ) : (
              <div className="space-y-3">
                {achievements.map((item) => (
                  <div
                    key={item.id}
                    className="th-card flex items-center justify-between gap-3 p-4 sm:p-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-extrabold ${
                          CATEGORY_BADGES[item.category] || CATEGORY_BADGES['Digər']
                        }`}
                      >
                        {item.category}
                      </span>
                      <p className="min-w-0 text-base font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {item.year && (
                        <span className="font-mono-num rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {item.year}
                        </span>
                      )}
                      {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAchievement(item.id)}
                        aria-label={`${item.title} sil`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. NƏTİCƏLƏR (Şəxsi nəticələr + Müəllim üçün Tələbələr bölməsi) */}
        {subTab === 'results' && (
          <div className="space-y-4">
            {isTeacher && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#141820]">
                <button
                  type="button"
                  onClick={() => setResultsTab('personal')}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 py-1.5 text-sm font-bold transition-colors ${
                    resultsTab === 'personal'
                      ? 'btn-primary'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Award className="h-4 w-4" />
                  <span>{t('personalResultsTab')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResultsTab('students')}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 py-1.5 text-sm font-bold transition-colors ${
                    resultsTab === 'students'
                      ? 'btn-primary'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span>{t('topStudentsTab')}</span>
                </button>
              </div>
            )}

            {(!isTeacher || resultsTab === 'personal') ? (
              <div className="space-y-4">
                {canEdit && (
                <form onSubmit={handleAddResult} className="th-card space-y-3 p-5">
                  <div className="grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={examName}
                        onChange={(e) => setExamName(e.target.value)}
                        placeholder={t('achExamPlaceholder')}
                        className="th-input min-h-[42px] w-full px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        value={examScore}
                        onChange={(e) => setExamScore(e.target.value)}
                        placeholder={t('achScorePlaceholder')}
                        className="th-input font-mono-num min-h-[42px] w-full px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="date"
                        value={examDate}
                        onChange={(e) => setExamDate(e.target.value)}
                        className="th-input font-mono-num min-h-[42px] w-full px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        ref={resultImgInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) readImageAsDataUrl(file, setExamImageUrl);
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => resultImgInputRef.current?.click()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-[#1E232E] dark:text-slate-200"
                      >
                        <ImageIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        <span>{examImageUrl ? t('photoAttached') : t('uploadPhoto')}</span>
                      </button>
                      {examImageUrl && (
                        <button
                          type="button"
                          onClick={() => setExamImageUrl('')}
                          aria-label="Şəkli sil"
                          className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{t('add')}</span>
                    </button>
                  </div>
                </form>
                )}

                {sharedResults.length === 0 ? (
                  <div className="th-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t('achEmptyResults')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {sharedResults.map((res) => (
                      <div
                        key={res.id}
                        className="th-card flex items-center justify-between gap-3 p-4 transition-colors hover:border-indigo-300 sm:p-5 dark:hover:border-indigo-500/40"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedResultModal(res)}
                          className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                        >
                          {res.imageDataUrl ? (
                            <img
                              src={res.imageDataUrl}
                              alt={res.examName}
                              className="h-14 w-20 shrink-0 rounded-md border border-slate-200 object-cover dark:border-slate-700"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-950/50 dark:text-indigo-300">
                              <ImageIcon className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                              {res.examName}
                            </p>
                            {res.date && (
                              <p className="font-mono-num mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {formatAzDate(res.date)}
                              </p>
                            )}
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setSelectedResultModal(res)}
                            className="font-mono-num rounded-md bg-indigo-50 px-3 py-1.5 text-base font-extrabold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-200"
                          >
                            {res.score}
                          </button>
                          {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleRemoveResult(res.id)}
                            aria-label={`${res.examName} sil`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Müəllimin yüksək nailiyyətli tələbələri (hər biri öz containerində, böyük dairəvi şəkil ilə) */
              <div className="space-y-4">
                {canEdit && (
                <form onSubmit={handleAddShowcaseStudent} className="th-card space-y-3 p-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={stuName}
                      onChange={(e) => setStuName(e.target.value)}
                      placeholder={t('studentNamePlaceholder')}
                      className="th-input min-h-[42px] w-full px-3.5 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={stuScore}
                      onChange={(e) => setStuScore(e.target.value)}
                      placeholder={t('studentScorePlaceholder')}
                      className="th-input font-mono-num min-h-[42px] w-full px-3.5 py-2 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    value={stuNote}
                    onChange={(e) => setStuNote(e.target.value)}
                    placeholder={t('studentNotePlaceholder')}
                    className="th-input min-h-[42px] w-full px-3.5 py-2 text-sm"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        ref={stuPhotoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) readImageAsDataUrl(file, setStuPhotoUrl);
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => stuPhotoInputRef.current?.click()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-[#1E4B75] dark:border-slate-700 dark:bg-[#1E232E] dark:text-slate-200"
                      >
                        <ImageIcon className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                        <span>{stuPhotoUrl ? t('photoAttached') : t('uploadPhoto')}</span>
                      </button>
                      {stuPhotoUrl && (
                        <button
                          type="button"
                          onClick={() => setStuPhotoUrl('')}
                          aria-label="Şəkli sil"
                          className="text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="btn-primary inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{t('add')}</span>
                    </button>
                  </div>
                </form>
                )}

                {showcaseStudents.length === 0 ? (
                  <div className="th-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t('noTopStudents')}
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {showcaseStudents.map((stu) => (
                      <article
                        key={stu.id}
                        className="th-card relative flex flex-col items-center p-5 text-center"
                      >
                        {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleRemoveShowcaseStudent(stu.id)}
                          aria-label={`${stu.fullName} sil`}
                          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        )}

                        <UserAvatar
                          name={stu.fullName}
                          size="xl"
                          avatarId={stu.avatarId}
                          photoDataUrl={stu.photoDataUrl}
                        />

                        <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-slate-100">
                          {stu.fullName}
                        </h3>

                        <span className="font-mono-num mt-1.5 inline-block rounded-md bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {stu.score}
                        </span>

                        {stu.note && (
                          <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {stu.note}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. BACARIQLAR */}
        {subTab === 'skills' && (
          <div className="space-y-4">
            {canEdit && (
            <form onSubmit={handleAddSkill} className="th-card space-y-3 p-5">
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder={t('achSkillPlaceholder')}
                  className="th-input min-h-[42px] min-w-[200px] flex-1 px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="btn-accent inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('add')}</span>
                </button>
              </div>

              {availableSuggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t('achQuickPick')}:
                  </span>
                  {availableSuggestions.slice(0, 6).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => addSkillValue(item)}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500/40 dark:hover:bg-teal-950/50"
                    >
                      + {item}
                    </button>
                  ))}
                </div>
              )}
            </form>
            )}

            {skills.length === 0 ? (
              <div className="th-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('achEmptySkills')}
              </div>
            ) : (
              <div className="th-card flex flex-wrap gap-2.5 p-5">
                {skills.map((skill, idx) => (
                  <span
                    key={skill}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-bold ${
                      SKILL_PILL_COLORS[idx % SKILL_PILL_COLORS.length]
                    }`}
                  >
                    <span>{skill}</span>
                    {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`${skill} sil`}
                      className="rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </SmoothScrollStage>

      {/* Result Photo & Score Details Modal */}
      <Modal
        isOpen={Boolean(selectedResultModal)}
        onClose={() => setSelectedResultModal(null)}
        title={selectedResultModal?.examName || ''}
      >
        {selectedResultModal && (
          <div className="space-y-4">
            {selectedResultModal.imageDataUrl && (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-[#1E232E]">
                <img
                  src={selectedResultModal.imageDataUrl}
                  alt={selectedResultModal.examName}
                  className="max-h-72 w-full object-contain"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200/80 bg-sky-50/70 p-4 dark:border-sky-500/30 dark:bg-sky-950/40">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {selectedResultModal.date ? formatAzDate(selectedResultModal.date) : t('yourScore')}
                </p>
                <p className="mt-0.5 text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {selectedResultModal.examName}
                </p>
              </div>
              <span className="font-mono-num text-2xl font-extrabold text-[#1E4B75] dark:text-sky-200">
                {selectedResultModal.score}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
