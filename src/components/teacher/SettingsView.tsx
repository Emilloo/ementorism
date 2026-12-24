import { useEffect, useState } from 'react';
import { Sun, Moon, RotateCcw, Save, Globe } from 'lucide-react';
import type { AppDatabase, UserAccount } from '../../types/domain';
import type { ThemeMode } from '../../utils/theme';
import { useLanguage, type AppLang } from '../../i18n/translations';
import { SelectMenu } from '../ui/SelectMenu';

interface SettingsViewProps {
  db?: AppDatabase;
  currentUser: UserAccount;
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  onUpdateProfile?: (fullName: string, phone: string) => void;
  onSetStudentAdmin?: (groupId: string, studentId: string | null) => void;
  onResetDemoData?: () => void;
}

const LANGUAGE_OPTIONS: { id: AppLang; label: string; native: string }[] = [
  { id: 'az', label: 'AZ', native: 'Azərbaycan' },
  { id: 'ru', label: 'RU', native: 'Русский' },
  { id: 'en', label: 'EN', native: 'English' },
];

export function SettingsView({
  db,
  currentUser,
  theme,
  onSetTheme,
  onUpdateProfile,
  onSetStudentAdmin,
  onResetDemoData,
}: SettingsViewProps) {
  const { lang, setLang, t } = useLanguage();
  const [fullName, setFullName] = useState(currentUser.fullName);
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [savedMsg, setSavedMsg] = useState('');
  const [adminDrafts, setAdminDrafts] = useState<Record<string, string>>({});
  const [adminSavedMsg, setAdminSavedMsg] = useState('');

  useEffect(() => {
    if (!db) return;
    const next: Record<string, string> = {};
    for (const grp of db.groups) {
      next[grp.id] = grp.studentAdminId || '';
    }
    setAdminDrafts(next);
  }, [db]);

  const isTeacher = currentUser.role === 'teacher';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !onUpdateProfile) return;
    onUpdateProfile(fullName.trim(), phone.trim());
    setSavedMsg(t('saved'));
    window.setTimeout(() => setSavedMsg(''), 2500);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Language Selector */}
      <section className="th-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t('languageTitle')}
          </h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {LANGUAGE_OPTIONS.map((item) => {
            const active = lang === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLang(item.id)}
                className={`flex min-h-[56px] items-center justify-between rounded-lg border-2 px-4 py-3 text-left transition-colors ${
                  active
                    ? 'border-[#265C8F] bg-sky-50 text-[#1E4B75] dark:border-sky-400 dark:bg-sky-950/50 dark:text-sky-100'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                }`}
              >
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {item.native}
                </span>
                <span className="font-mono-num text-xs font-extrabold text-[#265C8F] dark:text-sky-300">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Appearance / Light & Dark Mode */}
      <section className="th-card p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('appearanceTitle')}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSetTheme('light')}
            className={`flex min-h-[64px] items-center gap-3.5 rounded-lg border-2 p-4 text-left transition-colors ${
              theme === 'light'
                ? 'border-[#265C8F] bg-sky-50/90 dark:border-sky-400 dark:bg-sky-950/50'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sky-100 text-[#265C8F] dark:bg-sky-900/60 dark:text-sky-300">
              <Sun className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('lightMode')}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSetTheme('dark')}
            className={`flex min-h-[64px] items-center gap-3.5 rounded-lg border-2 p-4 text-left transition-colors ${
              theme === 'dark'
                ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/50'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-indigo-950 text-indigo-300">
              <Moon className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('darkMode')}
            </p>
          </button>
        </div>
      </section>

      {/* Profile Settings */}
      <form onSubmit={handleSave} className="th-card p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('accountInfo')}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-name" className="mb-1.5 block text-sm font-medium text-slate-900 dark:text-slate-200">
              {t('fullName')}
            </label>
            <input
              id="set-name"
              type="text"
              value={fullName}
              disabled={!isTeacher}
              onChange={(e) => setFullName(e.target.value)}
              className="th-input w-full px-3.5 py-2.5 text-base disabled:opacity-70"
            />
          </div>
          <div>
            <label htmlFor="set-phone" className="mb-1.5 block text-sm font-medium text-slate-900 dark:text-slate-200">
              {t('phone')}
            </label>
            <input
              id="set-phone"
              type="text"
              value={phone}
              disabled={!isTeacher}
              onChange={(e) => setPhone(e.target.value)}
              className="th-input w-full px-3.5 py-2.5 text-base disabled:opacity-70"
            />
          </div>
        </div>
        {isTeacher && onUpdateProfile && (
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {savedMsg}
            </span>
            <button
              type="submit"
              className="btn-primary inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
            >
              <Save className="h-4 w-4" />
              <span>{t('save')}</span>
            </button>
          </div>
        )}
      </form>

      {/* Teacher-only: Student Admin assignment */}
      {isTeacher && db && onSetStudentAdmin && (
        <section className="th-card p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t('studentAdminTitle')}
          </h2>
          <div className="mt-4 divide-y divide-slate-200/70 dark:divide-white/10">
            {db.groups.map((grp) => {
              const grpStudents = db.students.filter((s) => s.groupId === grp.id);
              const val = adminDrafts[grp.id] ?? grp.studentAdminId ?? '';
              return (
                <div
                  key={grp.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {grp.name}
                  </span>
                  <SelectMenu
                    ariaLabel={`${grp.name} ${t('studentAdminTitle')}`}
                    value={val}
                    onChange={(nextVal) =>
                      setAdminDrafts((prev) => ({ ...prev, [grp.id]: nextVal }))
                    }
                    options={[
                      { value: '', label: t('none') },
                      ...grpStudents.map((stu) => ({ value: stu.id, label: stu.fullName })),
                    ]}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-white/10">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {adminSavedMsg}
            </span>
            <button
              type="button"
              onClick={() => {
                for (const grp of db.groups) {
                  const chosen = adminDrafts[grp.id] ?? grp.studentAdminId ?? '';
                  if ((chosen || null) !== (grp.studentAdminId || null)) {
                    onSetStudentAdmin(grp.id, chosen || null);
                  }
                }
                setAdminSavedMsg(t('saved'));
                window.setTimeout(() => setAdminSavedMsg(''), 2500);
              }}
              className="btn-primary inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
            >
              <Save className="h-4 w-4" />
              <span>{t('save')}</span>
            </button>
          </div>
        </section>
      )}

      {/* Teacher-only: Reset Demo */}
      {isTeacher && onResetDemoData && (
        <section className="th-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t('resetDemo')}
          </h2>
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t('resetDemo')}</span>
          </button>
        </section>
      )}
    </div>
  );
}
