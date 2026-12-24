import React, { useEffect, useState } from 'react';
import { Award, Camera, LogOut, Save, User } from 'lucide-react';
import type { UserAccount, UserProfilePatch, UserRole } from '../../types/domain';
import { useLanguage } from '../../i18n/translations';
import { UserAvatar } from '../ui/BrandMark';
import { SelectMenu } from '../ui/SelectMenu';
import { SmoothScrollStage } from '../ui/SmoothScrollStage';
import { AchievementsPanel } from './AchievementsPanel';
import { AvatarPickerModal } from './AvatarPickerModal';

interface ProfileViewProps {
  user: UserAccount;
  onUpdateProfile?: (patch: UserProfilePatch) => void;
  onSwitchDemoRole?: (role: UserRole) => void;
  onLogout: () => void;
}

type ProfileSectionTab = 'info' | 'achievements';

export function ProfileView({
  user,
  onUpdateProfile,
  onSwitchDemoRole,
  onLogout,
}: ProfileViewProps) {
  const { t } = useLanguage();
  const canHaveAchievements = user.role !== 'parent';
  const [sectionTab, setSectionTab] = useState<ProfileSectionTab>('info');
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  const ROLE_NAMES: Record<UserRole, string> = {
    teacher: t('roleTeacher'),
    student: t('roleStudent'),
    student_admin: t('roleStudentAdmin'),
    parent: t('roleParent'),
  };
  const [draftName, setDraftName] = useState(user.fullName);
  const [draftEmail, setDraftEmail] = useState(user.email);
  const [draftPhone, setDraftPhone] = useState(user.phone || '');
  const [draftGrade, setDraftGrade] = useState(user.grade || '');
  const [draftBio, setDraftBio] = useState(user.bio || '');
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setDraftName(user.fullName);
    setDraftEmail(user.email);
    setDraftPhone(user.phone || '');
    setDraftGrade(user.grade || '');
    setDraftBio(user.bio || '');
    if (user.role === 'parent') {
      setSectionTab('info');
    }
  }, [user]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile?.({
      fullName: draftName.trim() || user.fullName,
      email: draftEmail.trim() || user.email,
      phone: draftPhone.trim(),
      grade: draftGrade.trim(),
      bio: draftBio.trim(),
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2200);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header Summary Card */}
      <section className="th-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            onClick={() => setAvatarModalOpen(true)}
            aria-label={t('chooseAvatar')}
            className="group relative shrink-0 rounded-full transition-transform duration-150 hover:scale-105"
          >
            <UserAvatar
              name={user.fullName}
              size="lg"
              avatarId={user.avatarId}
              photoDataUrl={user.photoDataUrl}
              plan={user.plan}
            />
            <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#265C8F] text-white shadow-xs dark:border-[#141820] dark:bg-sky-500">
              <Camera className="h-3 w-3" />
            </span>
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-extrabold text-slate-900 dark:text-slate-100">
              {user.fullName}
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
              {ROLE_NAMES[user.role]}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/80 px-4 py-2 text-sm font-bold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60"
        >
          <LogOut className="h-4 w-4" />
          <span>{t('logout')}</span>
        </button>
      </section>

      {/* Profile Sub-tabs (Teacher, Student, Student Admin ONLY — not Parent) */}
      {canHaveAchievements && (
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#141820]">
          <button
            type="button"
            onClick={() => setSectionTab('info')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-1.5 text-sm font-bold transition-colors ${
              sectionTab === 'info'
                ? 'btn-primary'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <User className="h-4 w-4" />
            <span>{t('personalInfo')}</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('achievements')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-1.5 text-sm font-bold transition-colors ${
              sectionTab === 'achievements'
                ? 'btn-primary'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Award className={`h-4 w-4 ${sectionTab === 'achievements' ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}`} />
            <span>{t('achievementsTab')}</span>
          </button>
        </div>
      )}

      <SmoothScrollStage
        viewKey={sectionTab}
        index={sectionTab === 'info' ? 0 : 1}
        compact
      >
        {canHaveAchievements && sectionTab === 'achievements' ? (
          <AchievementsPanel user={user} onUpdateProfile={onUpdateProfile} />
        ) : (
          <div className="space-y-6">
            {/* Personal Information Form */}
            <form onSubmit={handleSaveProfile} className="th-card space-y-5 p-5 sm:p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('personalInfo')}
        </h3>

        <div>
          <label
            htmlFor="prof-tab-name"
            className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-200"
          >
            {t('fullName')}
          </label>
          <input
            id="prof-tab-name"
            type="text"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            className="th-input w-full px-3.5 py-2.5 text-base"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prof-tab-grade"
              className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-200"
            >
              {t('gradeField')}
            </label>
            <input
              id="prof-tab-grade"
              type="text"
              value={draftGrade}
              onChange={(e) => setDraftGrade(e.target.value)}
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label
              htmlFor="prof-tab-phone"
              className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-200"
            >
              {t('phone')}
            </label>
            <input
              id="prof-tab-phone"
              type="tel"
              value={draftPhone}
              onChange={(e) => setDraftPhone(e.target.value)}
              placeholder="+994 50 000 00 00"
              className="th-input w-full px-3.5 py-2.5 text-base"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="prof-tab-email"
            className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-200"
          >
            {t('email')}
          </label>
          <input
            id="prof-tab-email"
            type="email"
            value={draftEmail}
            onChange={(e) => setDraftEmail(e.target.value)}
            className="th-input w-full px-3.5 py-2.5 text-base"
          />
        </div>

        <div>
          <label
            htmlFor="prof-tab-bio"
            className="mb-1.5 block text-sm font-semibold text-slate-900 dark:text-slate-200"
          >
            {t('bioField')}
          </label>
          <textarea
            id="prof-tab-bio"
            rows={3}
            value={draftBio}
            onChange={(e) => setDraftBio(e.target.value)}
            className="th-input w-full px-3.5 py-2.5 text-base"
          />
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            {savedFlag ? t('saved') : ''}
          </span>
          <button
            type="submit"
            className="btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2 text-sm font-bold"
          >
            <Save className="h-4 w-4" />
            <span>{t('saveChanges')}</span>
          </button>
        </div>
      </form>

      {onSwitchDemoRole && (
        <section className="th-card space-y-3 p-5 sm:p-6">
          <p className="block text-sm font-bold text-slate-900 dark:text-slate-100">
            {t('demoRoleSwitch')}
          </p>
          <SelectMenu
            ariaLabel={t('demoRoleSwitch')}
            value={user.role}
            onChange={(val) => onSwitchDemoRole(val as UserRole)}
            className="w-full"
            options={[
              { value: 'teacher', label: t('roleTeacher') },
              { value: 'student', label: t('roleStudent') },
              { value: 'student_admin', label: t('roleStudentAdmin') },
              { value: 'parent', label: t('roleParent') },
            ]}
          />
        </section>
      )}
          </div>
        )}
      </SmoothScrollStage>

      <AvatarPickerModal
        isOpen={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        userName={user.fullName}
        currentAvatarId={user.avatarId}
        currentPhotoDataUrl={user.photoDataUrl}
        onSelect={(patch) => onUpdateProfile?.(patch)}
      />
    </div>
  );
}

