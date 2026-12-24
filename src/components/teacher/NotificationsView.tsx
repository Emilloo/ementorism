import { Bell, BookOpen, CalendarCheck, FileText, Users, CheckCheck } from 'lucide-react';
import type { PlatformNotification, UserAccount } from '../../types/domain';
import { formatAzDateTime, getVisibleNotifications } from '../../utils/calculations';

interface NotificationsViewProps {
  notifications: PlatformNotification[];
  currentUser: UserAccount;
  onMarkRead: (notificationId: string) => void;
  onMarkAllRead: () => void;
}

const TYPE_ICONS = {
  homework: BookOpen,
  material: FileText,
  attendance: CalendarCheck,
  note: Bell,
  group: Users,
};

export function NotificationsView({
  notifications,
  currentUser,
  onMarkRead,
  onMarkAllRead,
}: NotificationsViewProps) {
  const visible = getVisibleNotifications(notifications, currentUser);
  const unreadCount = visible.filter((n) => !n.readByUserIds.includes(currentUser.id)).length;

  return (
    <div className="space-y-5">
      {unreadCount > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Hamısını oxunmuş et</span>
          </button>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="th-card p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Bildiriş yoxdur.
        </div>
      ) : (
        <div className="th-card divide-y divide-slate-100 overflow-hidden dark:divide-slate-800">
          {visible.map((item) => {
            const Icon = TYPE_ICONS[item.type] || Bell;
            const isUnread = !item.readByUserIds.includes(currentUser.id);
            return (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 ${
                  isUnread ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isUnread
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] dark:text-white">{item.title}</p>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                      {item.message}
                    </p>
                    <p className="font-mono-num mt-1 text-xs text-slate-400">
                      {formatAzDateTime(item.createdAt)}
                    </p>
                  </div>
                </div>

                {isUnread && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(item.id)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#2563EB] dark:border-slate-700 dark:text-blue-400"
                  >
                    Oxundu
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
