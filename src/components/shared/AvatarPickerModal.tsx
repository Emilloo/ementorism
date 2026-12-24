import React, { useRef, useState } from 'react';
import { Check, ImagePlus, Trash2 } from 'lucide-react';
import { useLanguage } from '../../i18n/translations';
import { Modal } from '../ui/Modal';
import { AVATAR_PRESETS, AvatarPortraitSvg, type AvatarGender } from '../ui/AvatarPresets';

interface AvatarPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  currentAvatarId?: string;
  currentPhotoDataUrl?: string;
  onSelect: (patch: { avatarId?: string; photoDataUrl?: string }) => void;
}

export function AvatarPickerModal({
  isOpen,
  onClose,
  userName: _userName,
  currentAvatarId,
  currentPhotoDataUrl,
  onSelect,
}: AvatarPickerModalProps) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<'all' | AvatarGender>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const visible = AVATAR_PRESETS.filter((p) => (filter === 'all' ? true : p.gender === filter));

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSelect({ avatarId: undefined, photoDataUrl: reader.result });
        onClose();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('chooseAvatar')}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-white/10 dark:bg-[#1E232E]">
            {(
              [
                { id: 'all', label: t('all') },
                { id: 'girl', label: t('avatarGirls') },
                { id: 'boy', label: t('avatarBoys') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`min-h-[36px] rounded-md px-3.5 py-1 text-xs font-bold transition-colors ${
                  filter === opt.id
                    ? 'btn-primary'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                currentPhotoDataUrl
                  ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-[#1E232E] dark:text-slate-200'
              }`}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>{t('uploadPhoto')}</span>
            </button>

            {(currentAvatarId || currentPhotoDataUrl) && (
              <button
                type="button"
                onClick={() => {
                  onSelect({ avatarId: undefined, photoDataUrl: undefined });
                  onClose();
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('deleteProfilePhoto')}</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {visible.map((preset) => {
            const active = !currentPhotoDataUrl && currentAvatarId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onSelect({ avatarId: preset.id, photoDataUrl: undefined });
                  onClose();
                }}
                aria-label={preset.label}
                aria-pressed={active}
                className={`group relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 p-3 transition-all hover:scale-[1.03] ${
                  active
                    ? 'border-[#265C8F] bg-sky-50/80 dark:border-sky-400 dark:bg-sky-950/40'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-[#1E232E] dark:hover:border-slate-600'
                }`}
              >
                <div className="h-16 w-16 overflow-hidden rounded-full border border-slate-200 dark:border-slate-600">
                  <AvatarPortraitSvg preset={preset} />
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {preset.label}
                </span>
                {active && (
                  <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#265C8F] text-white dark:bg-sky-500">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
