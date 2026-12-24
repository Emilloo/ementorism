import { Crown, GraduationCap } from 'lucide-react';
import type { PlanTier } from '../../types/domain';
import { isPaidPlan } from '../../utils/calculations';
import { AVATAR_PRESETS, AvatarPortraitSvg } from './AvatarPresets';

export function BrandMark({
  size = 'md',
  dark = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  dark?: boolean;
}) {
  const iconBox =
    size === 'lg'
      ? 'h-11 w-11 rounded-lg'
      : size === 'sm'
        ? 'h-8 w-8 rounded-md'
        : 'h-9 w-9 rounded-lg';
  const iconSize = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const titleSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div
        className={`relative flex shrink-0 items-center justify-center border border-[#1E4B75] bg-[#265C8F] text-white dark:border-[#3B7CB8] dark:bg-[#2D6AA3] ${iconBox}`}
      >
        <GraduationCap className={iconSize} />
      </div>
      <span
        className={`font-display truncate font-extrabold tracking-tight ${titleSize} ${
          dark ? 'text-white' : 'text-[#0F172A] dark:text-slate-100'
        }`}
      >
        Mentor
        <span className="text-[#265C8F] dark:text-sky-400">ism</span>
      </span>
    </div>
  );
}

/* Crisp, lively non-peach circular profile colors */
const AVATAR_PALETTES = [
  'bg-[#DBEAFE] text-[#1E3A8A] border-[#BFDBFE] dark:bg-[#1E3A5F] dark:text-[#BAE6FD] dark:border-[#2E5077]',
  'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0] dark:bg-[#163B2D] dark:text-[#A7F3D0] dark:border-[#245945]',
  'bg-[#EDE9FE] text-[#4C1D95] border-[#DDD6FE] dark:bg-[#2F244D] dark:text-[#DDD6FE] dark:border-[#473775]',
  'bg-[#CCFBF1] text-[#115E59] border-[#99F6E4] dark:bg-[#153B39] dark:text-[#99F6E4] dark:border-[#235C59]',
  'bg-[#E0E7FF] text-[#312E81] border-[#C7D2FE] dark:bg-[#252A52] dark:text-[#C7D2FE] dark:border-[#3A417D]',
  'bg-[#FCE7F3] text-[#831843] border-[#FBCFE8] dark:bg-[#4A1D35] dark:text-[#FBCFE8] dark:border-[#6D2B4E]',
  'bg-[#ECFCCB] text-[#365314] border-[#D9F99D] dark:bg-[#293B17] dark:text-[#D9F99D] dark:border-[#3F5924]',
  'bg-[#E0F2FE] text-[#0C4A6E] border-[#BAE6FD] dark:bg-[#16364D] dark:text-[#BAE6FD] dark:border-[#255375]',
];

export function UserAvatar({
  name,
  size = 'md',
  avatarId,
  photoDataUrl,
  plan,
}: {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  avatarId?: string;
  photoDataUrl?: string;
  plan?: PlanTier;
}) {
  const hasProVisuals = isPaidPlan(plan);
  const parts = name.trim().split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_PALETTES.length;
  }
  const palette = AVATAR_PALETTES[Math.abs(hash)];

  const dims =
    size === 'xl'
      ? 'h-24 w-24 text-2xl'
      : size === 'lg'
        ? 'h-12 w-12 text-base'
        : size === 'sm'
          ? 'h-9 w-9 text-xs'
          : size === 'xs'
            ? 'h-7 w-7 text-[11px]'
            : 'h-10 w-10 text-sm';

  const crownClass =
    size === 'xl'
      ? '-top-3.5 h-6 w-6'
      : size === 'lg'
        ? '-top-2.5 h-4.5 w-4.5'
        : size === 'xs'
          ? '-top-1.5 h-3 w-3'
          : '-top-2 h-3.5 w-3.5';

  // Custom uploaded photo on paid plan: gold border/frame around photo
  if (photoDataUrl) {
    return (
      <img
        src={photoDataUrl}
        alt={name}
        className={`shrink-0 rounded-full object-cover ${dims} ${
          hasProVisuals
            ? 'border-[3px] border-amber-400 ring-2 ring-amber-400/55 shadow-[0_0_0_2px_rgba(245,158,11,0.2)] dark:border-amber-400 dark:ring-amber-400/45'
            : 'border border-slate-200 dark:border-slate-700'
        }`}
      />
    );
  }

  const preset = avatarId ? AVATAR_PRESETS.find((item) => item.id === avatarId) : undefined;
  const circle = preset ? (
    <div
      aria-hidden="true"
      className={`shrink-0 overflow-hidden rounded-full border border-slate-200 dark:border-slate-700 ${dims}`}
    >
      <AvatarPortraitSvg preset={preset} />
    </div>
  ) : (
    <div
      aria-hidden="true"
      className={`font-display flex shrink-0 items-center justify-center rounded-full border font-bold ${dims} ${palette}`}
    >
      {initials}
    </div>
  );

  // Avatar/initials on paid plan: golden crown seated above head
  if (hasProVisuals) {
    return (
      <div className="relative inline-flex shrink-0 items-center justify-center">
        <Crown
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 text-amber-500 drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)] dark:text-amber-400 ${crownClass}`}
          fill="currentColor"
        />
        {circle}
      </div>
    );
  }

  return circle;
}

export function getSubjectTheme(subject: string): {
  pill: string;
  bar: string;
} {
  void subject;
  return {
    pill: 'bg-[#E0E7FF] text-[#312E81] dark:bg-[#252A52] dark:text-[#C7D2FE]',
    bar: 'bg-[#6366F1]',
  };
}
