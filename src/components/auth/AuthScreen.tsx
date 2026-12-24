import React, { useState } from 'react';
import {
  GraduationCap,
  Users,
  UserCheck,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  Sun,
  Moon,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AppDatabase, Group, JoinRequest, UserAccount } from '../../types/domain';
import type { ThemeMode } from '../../utils/theme';
import { validateLoginForm, validateTeacherRegistration } from '../../utils/calculations';
import { useLanguage, type AppLang } from '../../i18n/translations';
import { BrandMark } from '../ui/BrandMark';
import { SelectMenu } from '../ui/SelectMenu';

type EntryRole = 'teacher' | 'student' | 'parent';

interface AuthScreenProps {
  db: AppDatabase;
  initialInviteCode?: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterTeacher: (fullName: string, email: string, password: string) => UserAccount;
  onRegisterParent: (
    fullName: string,
    email: string,
    password: string,
    phone: string,
    studentIds: string[],
  ) => UserAccount;
  onSubmitJoinRequest: (req: Omit<JoinRequest, 'id' | 'status' | 'createdAt'>) => void;
}

const ROLE_OPTIONS: {
  id: EntryRole;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'teacher', title: 'MENTOR', subtitle: 'Müəllim girişi', icon: GraduationCap },
  { id: 'student', title: 'ŞAGİRD', subtitle: 'Şagird girişi', icon: Users },
  { id: 'parent', title: 'VALİDEYN', subtitle: 'Valideyn girişi', icon: UserCheck },
];

export function AuthScreen({
  db,
  initialInviteCode = '',
  theme,
  onToggleTheme,
  onLoginSuccess,
  onRegisterTeacher,
  onRegisterParent,
  onSubmitJoinRequest,
}: AuthScreenProps) {
  const { lang, setLang, t } = useLanguage();
  const [selectedRole, setSelectedRole] = useState<EntryRole>(
    initialInviteCode ? 'student' : 'teacher',
  );
  const [subMode, setSubMode] = useState<'login' | 'register' | 'code'>(
    initialInviteCode ? 'code' : 'login',
  );

  // Shared form state
  const [email, setEmail] = useState('elvin@tutorhub.az');
  const [password, setPassword] = useState('demo123');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState('');

  // Parent code / multi-child registration
  const [parentCode, setParentCode] = useState('VAL-11A1');
  const [childCodeInput, setChildCodeInput] = useState('');
  const [addedChildIds, setAddedChildIds] = useState<string[]>(['stu-1']);

  // Student invite request
  const [inviteCode, setInviteCode] = useState(initialInviteCode || 'RIY-CUT2');
  const [joinSuccess, setJoinSuccess] = useState('');

  const matchedGroup: Group | undefined = db.groups.find(
    (g) => g.inviteCode.toUpperCase() === inviteCode.trim().toUpperCase(),
  );

  const handleSelectRole = (role: EntryRole) => {
    setSelectedRole(role);
    setErrors({});
    setAuthError('');
    setJoinSuccess('');
    if (role === 'teacher') {
      setSubMode('login');
      setEmail('elvin@tutorhub.az');
      setPassword('demo123');
    } else if (role === 'student') {
      setSubMode('login');
      setEmail('murad@tutorhub.az');
      setPassword('demo123');
    } else {
      setSubMode('code');
      setEmail('kamran.valideyn@tutorhub.az');
      setPassword('demo123');
    }
  };

  const handleDemoQuickEnter = () => {
    const targetRole = selectedRole === 'teacher' ? 'teacher' : selectedRole === 'student' ? 'student' : 'parent';
    const user = db.users.find((u) => u.role === targetRole);
    if (user) onLoginSuccess(user);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const errs = validateLoginForm(email, password);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.passwordHash === password,
    );
    if (!user) {
      setAuthError('E-poçt və ya şifrə yanlışdır.');
      return;
    }
    onLoginSuccess(user);
  };

  const handleRegisterMentor = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateTeacherRegistration(fullName, email, password);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      setErrors({ email: 'Bu e-poçt artıq mövcuddur.' });
      return;
    }
    const created = onRegisterTeacher(fullName.trim(), email.trim(), password);
    onLoginSuccess(created);
  };

  const handleAddChildByCode = () => {
    setAuthError('');
    const clean = childCodeInput.trim().toUpperCase();
    const found = db.students.find((s) => s.parentAccessCode.toUpperCase() === clean);
    if (!found) {
      setAuthError('Bu şagird kodu tapılmadı. Nümunə: VAL-11A1, VAL-11A2');
      return;
    }
    if (!addedChildIds.includes(found.id)) {
      setAddedChildIds((prev) => [...prev, found.id]);
    }
    setChildCodeInput('');
  };

  const handleRegisterParent = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateTeacherRegistration(fullName, email, password);
    if (addedChildIds.length === 0) {
      errs.children = 'Ən azı bir uşaq kodu əlavə edin.';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      setErrors({ email: 'Bu e-poçt artıq mövcuddur.' });
      return;
    }
    const created = onRegisterParent(
      fullName.trim(),
      email.trim(),
      password,
      phone.trim(),
      addedChildIds,
    );
    onLoginSuccess(created);
  };

  const handleParentCodeLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = parentCode.trim().toUpperCase();
    const student = db.students.find((s) => s.parentAccessCode.toUpperCase() === clean);
    if (!student) {
      setErrors({ parentCode: 'Kod tapılmadı. Nümunə: VAL-11A1' });
      return;
    }
    const existingParent = db.users.find(
      (u) => u.role === 'parent' && (u.linkedStudentId === student.id || u.linkedStudentIds?.includes(student.id)),
    );
    if (existingParent) {
      onLoginSuccess(existingParent);
      return;
    }
    onLoginSuccess({
      id: `user-parent-${student.id}`,
      fullName: student.parentName,
      email: `${student.parentAccessCode.toLowerCase()}@mentorism.az`,
      passwordHash: '',
      role: 'parent',
      phone: student.parentPhone,
      linkedStudentId: student.id,
      linkedStudentIds: [student.id],
      linkedGroupId: student.groupId,
      createdAt: new Date().toISOString(),
    });
  };

  const handleJoinGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!matchedGroup) errs.inviteCode = 'Dəvət kodu tapılmadı.';
    if (!fullName.trim()) errs.fullName = 'Ad və soyad daxil edin.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Düzgün e-poçt daxil edin.';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    onSubmitJoinRequest({
      groupId: matchedGroup!.id,
      studentName: fullName.trim(),
      studentEmail: email.trim(),
      parentPhone: phone.trim() || undefined,
    });
    setJoinSuccess(`Sorğunuz "${matchedGroup!.name}" üçün göndərildi.`);
    setFullName('');
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden px-4 py-6 sm:px-6">
      <div className="th-backdrop" aria-hidden="true" />

      <header className="relative z-10 mx-auto mb-8 flex max-w-3xl items-center justify-between gap-3">
        <BrandMark size="lg" />
        <div className="flex items-center gap-2">
          <SelectMenu
            ariaLabel={t('languageTitle')}
            value={lang}
            onChange={(val) => setLang(val as AppLang)}
            compact
            options={[
              { value: 'az', label: 'AZ' },
              { value: 'ru', label: 'RU' },
              { value: 'en', label: 'EN' },
            ]}
          />
          <button
            type="button"
            onClick={onToggleTheme}
            className="th-card inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-slate-900 transition-transform duration-150 hover:scale-[1.03] active:scale-[1.06] dark:text-slate-100"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span>{t('lightShort')}</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-indigo-600" />
                <span>{t('darkShort')}</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl space-y-6">
        {/* Step 1: Choose Role (Mentor, Student, Parent) */}
        <section aria-label="Rol seçimi" className="grid gap-3 sm:grid-cols-3">
          {ROLE_OPTIONS.map((item) => {
            const Icon = item.icon;
            const active = selectedRole === item.id;
            const roleTitle =
              item.id === 'teacher'
                ? t('mentorTitle')
                : item.id === 'student'
                  ? t('studentTitle')
                  : t('parentTitle');
            const roleSub =
              item.id === 'teacher'
                ? t('mentorSub')
                : item.id === 'student'
                  ? t('studentSub')
                  : t('parentSub');
            const activeClasses =
              item.id === 'teacher'
                ? 'border-[#265C8F]/60 bg-sky-50/95 shadow-[0_4px_14px_-4px_rgba(38,92,143,0.18)] dark:border-sky-500/50 dark:bg-sky-950/55 dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.5)]'
                : item.id === 'student'
                  ? 'border-teal-600/60 bg-teal-50/95 shadow-[0_4px_14px_-4px_rgba(15,118,110,0.18)] dark:border-teal-500/50 dark:bg-teal-950/55 dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.5)]'
                  : 'border-indigo-600/60 bg-indigo-50/95 shadow-[0_4px_14px_-4px_rgba(79,70,229,0.18)] dark:border-indigo-500/50 dark:bg-indigo-950/55 dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.5)]';
            const activeIconBox =
              item.id === 'teacher'
                ? 'bg-[#265C8F] text-white dark:bg-[#2D6AA3]'
                : item.id === 'student'
                  ? 'bg-teal-700 text-white dark:bg-teal-600'
                  : 'bg-indigo-700 text-white dark:bg-indigo-600';
            const activeSub =
              item.id === 'teacher'
                ? 'text-[#1E4B75] dark:text-sky-200'
                : item.id === 'student'
                  ? 'text-teal-800 dark:text-teal-200'
                  : 'text-indigo-800 dark:text-indigo-200';
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectRole(item.id)}
                className={`flex min-h-[88px] items-center gap-4 rounded-xl border p-4 text-left backdrop-blur-xl transition-all duration-150 hover:scale-[1.02] active:scale-[1.04] ${
                  active
                    ? activeClasses
                    : 'border-slate-200/90 bg-white/90 shadow-xs hover:border-slate-300 hover:bg-white dark:border-slate-700/90 dark:bg-[#181C24]/90 dark:hover:border-slate-600 dark:hover:bg-[#1F2530]'
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    active
                      ? activeIconBox
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-base font-extrabold tracking-wide text-[#0F172A] dark:text-slate-100">
                    {roleTitle}
                  </p>
                  <p
                    className={`text-sm font-medium ${
                      active ? activeSub : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {roleSub}
                  </p>
                </div>
              </button>
            );
          })}
        </section>

        {/* Step 2: Simple Form + 1-Click Demo Entry */}
        <section className="th-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
            <div className="flex flex-wrap gap-2">
              {selectedRole === 'parent' && (
                <button
                  type="button"
                  onClick={() => setSubMode('code')}
                  className={`min-h-[42px] rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                    subMode === 'code'
                      ? 'btn-accent'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t('codeLoginTab')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSubMode('login')}
                className={`min-h-[42px] rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                  subMode === 'login'
                    ? 'btn-primary'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {t('loginTab')}
              </button>
              {selectedRole !== 'student' ? (
                <button
                  type="button"
                  onClick={() => setSubMode('register')}
                  className={`min-h-[42px] rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                    subMode === 'register'
                      ? 'btn-primary'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t('registerTab')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSubMode('code')}
                  className={`min-h-[42px] rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                    subMode === 'code'
                      ? 'btn-primary'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t('joinByCodeTab')}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleDemoQuickEnter}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#265C8F]/50 bg-sky-50 px-4 py-2 text-sm font-bold text-[#1E4B75] transition-all hover:scale-[1.03] hover:bg-sky-100 active:scale-[1.05] dark:border-sky-500/40 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-900/60"
            >
              <span>{t('demoQuick')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {authError && (
            <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {authError}
            </div>
          )}

          {/* LOGIN FORM */}
          {subMode === 'login' && (
            <form onSubmit={handleLogin} noValidate className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                  {t('email')}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="th-input w-full px-4 py-3 text-base"
                />
                {errors.email && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="auth-pass" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                  {t('password')}
                </label>
                <div className="relative">
                  <input
                    id="auth-pass"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="th-input w-full px-4 py-3 pr-12 text-base"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={t('password')}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.password}</p>}
              </div>

              <button
                type="submit"
                className="btn-primary flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-bold"
              >
                <span>{t('loginTab')}</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </form>
          )}

          {/* MENTOR REGISTER */}
          {subMode === 'register' && selectedRole === 'teacher' && (
            <form onSubmit={handleRegisterMentor} noValidate className="space-y-4">
              <div>
                <label htmlFor="reg-m-name" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                  {t('fullName')}
                </label>
                <input
                  id="reg-m-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Elvin Məmmədov"
                  className="th-input w-full px-4 py-3 text-base"
                />
                {errors.fullName && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.fullName}</p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-m-email" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                    {t('email')}
                  </label>
                  <input
                    id="reg-m-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="th-input w-full px-4 py-3 text-base"
                  />
                  {errors.email && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.email}</p>}
                </div>
                <div>
                  <label htmlFor="reg-m-pass" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                    {t('password')}
                  </label>
                  <input
                    id="reg-m-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="th-input w-full px-4 py-3 text-base"
                  />
                  {errors.password && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.password}</p>}
                </div>
              </div>
              <button
                type="submit"
                className="btn-primary flex min-h-[50px] w-full items-center justify-center rounded-xl px-4 py-3 text-base font-bold"
              >
                {t('registerSubmit')}
              </button>
            </form>
          )}

          {/* PARENT REGISTER (WITH ADD CHILDREN BY CODE) */}
          {subMode === 'register' && selectedRole === 'parent' && (
            <form onSubmit={handleRegisterParent} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-p-name" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                    {t('fullName')}
                  </label>
                  <input
                    id="reg-p-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Kamran Əliyev"
                    className="th-input w-full px-4 py-3 text-base"
                  />
                  {errors.fullName && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.fullName}</p>}
                </div>
                <div>
                  <label htmlFor="reg-p-phone" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                    {t('phone')}
                  </label>
                  <input
                    id="reg-p-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+994 50 000 00 00"
                    className="th-input w-full px-4 py-3 text-base"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-p-email" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                    {t('email')}
                  </label>
                  <input
                    id="reg-p-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="th-input w-full px-4 py-3 text-base"
                  />
                  {errors.email && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.email}</p>}
                </div>
                <div>
                  <label htmlFor="reg-p-pass" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                    {t('password')}
                  </label>
                  <input
                    id="reg-p-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="th-input w-full px-4 py-3 text-base"
                  />
                  {errors.password && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.password}</p>}
                </div>
              </div>

              {/* Add Children Section */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-white/10 dark:bg-[#1E232E]">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('addChildCodeTitle')}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={childCodeInput}
                    onChange={(e) => setChildCodeInput(e.target.value)}
                    placeholder="VAL-11A1, VAL-11A2"
                    className="th-input font-mono-num flex-1 px-4 py-2.5 text-base uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleAddChildByCode}
                    className="btn-accent inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{t('add')}</span>
                  </button>
                </div>

                {addedChildIds.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {addedChildIds.map((id) => {
                      const stu = db.students.find((s) => s.id === id);
                      if (!stu) return null;
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-[#0F172A] shadow-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <span>{stu.fullName}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setAddedChildIds((prev) => prev.filter((x) => x !== id))
                            }
                            aria-label={t('delete')}
                            className="text-slate-400 transition-colors hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
                {errors.children && <p className="text-sm font-medium text-rose-600 dark:text-rose-400">{errors.children}</p>}
              </div>

              <button
                type="submit"
                className="btn-primary flex min-h-[50px] w-full items-center justify-center rounded-xl px-4 py-3 text-base font-bold"
              >
                {t('createParentAccount')}
              </button>
            </form>
          )}

          {/* PARENT CODE LOGIN */}
          {subMode === 'code' && selectedRole === 'parent' && (
            <form onSubmit={handleParentCodeLogin} noValidate className="space-y-4">
              <div>
                <label htmlFor="p-code" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                  {t('parentCodeLabel')}
                </label>
                <input
                  id="p-code"
                  type="text"
                  value={parentCode}
                  onChange={(e) => setParentCode(e.target.value)}
                  placeholder="VAL-11A1"
                  className="th-input font-mono-num w-full px-4 py-3 text-lg font-bold uppercase"
                />
                {errors.parentCode && (
                  <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.parentCode}</p>
                )}
              </div>
              <button
                type="submit"
                className="btn-accent flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-bold"
              >
                <span>{t('viewChild')}</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </form>
          )}

          {/* STUDENT JOIN GROUP */}
          {subMode === 'code' && selectedRole === 'student' && (
            <form onSubmit={handleJoinGroup} noValidate className="space-y-4">
              {joinSuccess && (
                <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>{joinSuccess}</span>
                </div>
              )}
              <div>
                <label htmlFor="inv-code" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                  {t('groupCodeLabel')}
                </label>
                <input
                  id="inv-code"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="th-input font-mono-num w-full px-4 py-3 text-lg font-bold uppercase"
                />
                {matchedGroup && (
                  <p className="mt-1.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {matchedGroup.name}
                  </p>
                )}
                {errors.inviteCode && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.inviteCode}</p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="inv-name" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                    {t('fullName')}
                  </label>
                  <input
                    id="inv-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="th-input w-full px-4 py-3 text-base"
                  />
                  {errors.fullName && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.fullName}</p>}
                </div>
                <div>
                  <label htmlFor="inv-email" className="mb-1.5 block text-sm font-semibold text-[#0F172A] dark:text-slate-100">
                    {t('email')}
                  </label>
                  <input
                    id="inv-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="th-input w-full px-4 py-3 text-base"
                  />
                  {errors.email && <p className="mt-1.5 text-sm font-medium text-rose-600 dark:text-rose-400">{errors.email}</p>}
                </div>
              </div>
              <button
                type="submit"
                className="btn-primary flex min-h-[50px] w-full items-center justify-center rounded-xl px-4 py-3 text-base font-bold"
              >
                {t('sendRequest')}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
