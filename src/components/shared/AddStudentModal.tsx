import React, { useState } from 'react';
import { Check, Copy, Link2, MessageCircle } from 'lucide-react';
import type { Group } from '../../types/domain';
import { buildGroupInviteUrl, buildWhatsAppShareUrl } from '../../utils/calculations';
import { useLanguage } from '../../i18n/translations';
import { Modal } from '../ui/Modal';
import { SelectMenu } from '../ui/SelectMenu';

interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  groups: Group[];
  fixedGroupId?: string;
  onAddStudent: (input: {
    groupId: string;
    fullName: string;
    email: string;
    phone: string;
    parentName: string;
    parentPhone: string;
  }) => void;
}

export function AddStudentModal({
  isOpen,
  onClose,
  groups,
  fixedGroupId,
  onAddStudent,
}: AddStudentModalProps) {
  const { t } = useLanguage();
  const [groupId, setGroupId] = useState(fixedGroupId || groups[0]?.id || '');
  const [noPhone, setNoPhone] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [parentName, setParentName] = useState('');
  const [formErr, setFormErr] = useState('');
  const [copied, setCopied] = useState(false);

  const activeGroupId = fixedGroupId || groupId || groups[0]?.id || '';
  const selectedGroup = groups.find((g) => g.id === activeGroupId) || groups[0];
  const inviteUrl = selectedGroup
    ? buildGroupInviteUrl(window.location.origin, selectedGroup.inviteCode)
    : '';
  const waUrl = selectedGroup ? buildWhatsAppShareUrl(selectedGroup.name, inviteUrl) : '#';

  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // Ignore clipboard failure
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noPhone) {
      handleCopy();
      return;
    }
    if (!activeGroupId || !fullName.trim()) {
      setFormErr(t('fullName'));
      return;
    }
    setFormErr('');
    const cleanName = fullName.trim();
    onAddStudent({
      groupId: activeGroupId,
      fullName: cleanName,
      email: email.trim() || `stu-${Date.now()}@mentorism.az`,
      phone: '',
      parentName: parentName.trim() || `${cleanName}`,
      parentPhone: '',
    });
    setFullName('');
    setEmail('');
    setParentName('');
    setNoPhone(false);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('addStudentTitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {!fixedGroupId && (
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-200">
              {t('statGroups')}
            </label>
            <SelectMenu
              ariaLabel={t('statGroups')}
              value={activeGroupId}
              onChange={setGroupId}
              className="w-full"
              options={groups.map((grp) => ({ value: grp.id, label: grp.name }))}
            />
          </div>
        )}

        {/* Checkbox: Şagirdin telefonu yoxdur */}
        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 dark:border-white/10 dark:bg-[#1E232E] dark:text-slate-100">
          <input
            type="checkbox"
            checked={noPhone}
            onChange={(e) => {
              setNoPhone(e.target.checked);
              setFormErr('');
            }}
            className="h-4 w-4 rounded accent-[#265C8F]"
          />
          <span>{t('noPhoneCheckbox')}</span>
        </label>

        {!noPhone ? (
          /* Student HAS a phone -> Link only (NO name/surname fields) */
          <div className="space-y-3 rounded-lg border border-sky-200/80 bg-sky-50/70 p-4 dark:border-sky-500/20 dark:bg-sky-950/25">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('inviteLinkLabel')}
            </p>
            <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-[#141820]">
              <Link2 className="h-4 w-4 shrink-0 text-[#265C8F] dark:text-sky-400" />
              <span className="font-mono-num min-w-0 flex-1 truncate text-xs font-medium text-slate-900 dark:text-slate-200">
                {inviteUrl}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {t('inviteLinkHint')}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopy}
                className="btn-primary inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-bold"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? t('linkCopied') : t('copyLink')}</span>
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{t('sendWhatsApp')}</span>
              </a>
            </div>
          </div>
        ) : (
          /* Student has NO phone -> Manual fields directly, no link required */
          <div className="space-y-4">
            {formErr && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
              >
                {formErr}
              </div>
            )}

            <div>
              <label
                htmlFor="add-stu-fullname"
                className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-200"
              >
                {t('fullName')}
              </label>
              <input
                id="add-stu-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="th-input w-full px-3.5 py-2.5 text-base"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="add-stu-email"
                  className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-200"
                >
                  {t('emailOptional')}
                </label>
                <input
                  id="add-stu-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="th-input w-full px-3.5 py-2.5 text-base"
                />
              </div>
              <div>
                <label
                  htmlFor="add-stu-parent"
                  className="mb-1 block text-sm font-semibold text-slate-900 dark:text-slate-200"
                >
                  {t('parentNameOptional')}
                </label>
                <input
                  id="add-stu-parent"
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="th-input w-full px-3.5 py-2.5 text-base"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="btn-primary min-h-[40px] rounded-lg px-5 py-2 text-sm font-bold"
              >
                {t('add')}
              </button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
