import { Bell, BellOff, Check, Clock, X } from 'lucide-react';
import type { AppNotification } from '../types/studeo.ts';
import { formatRelativeTime } from '../lib/formatters.ts';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  notificationsEnabled: boolean;
  onMarkAllRead: () => void;
  onDismiss: (id: string) => void;
  onTriggerTest: () => void;
  onOpenSettings: () => void;
}

export function NotificationDrawer({
  open,
  onClose,
  notifications,
  notificationsEnabled,
  onMarkAllRead,
  onDismiss,
  onTriggerTest,
  onOpenSettings,
}: NotificationDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/30 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        aria-label="Deadline Notifications"
        className="w-full max-w-md h-full studeo-surface border-l studeo-border flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b studeo-border">
          <div className="flex items-center gap-2.5">
            {notificationsEnabled ? (
              <Bell className="h-4 w-4 accent-text" />
            ) : (
              <BellOff className="h-4 w-4 text-slate-400" />
            )}
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Deadline Alerts
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md transition-colors whitespace-nowrap"
              >
                Mark read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!notificationsEnabled && (
          <div className="mx-5 mt-4 p-3.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
                  Notifications are muted
                </p>
                <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                  Calendar reminders and pop-up alerts are currently disabled in Settings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="px-2.5 py-1 text-xs font-medium rounded-md studeo-surface border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 whitespace-nowrap shrink-0"
              >
                Open Settings
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y studeo-border px-5">
          {notifications.length === 0 ? (
            <div className="py-16 text-center">
              <Clock className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No pending reminders
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
                Upcoming calendar deadlines and study blocks will surface here ahead of their scheduled time.
              </p>
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`py-4 flex items-start justify-between gap-3 ${
                  item.read ? 'opacity-70' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="capitalize font-medium text-slate-700 dark:text-slate-300">
                      {item.kind}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                    {!item.read && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="accent-text font-medium">Unread</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-1">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {item.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors shrink-0"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-4 border-t studeo-border studeo-surface-muted flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {notificationsEnabled ? 'Alerts active' : 'Alerts paused'}
          </span>
          <button
            type="button"
            disabled={!notificationsEnabled}
            onClick={onTriggerTest}
            className="px-3.5 py-2 text-xs font-medium rounded-lg text-white accent-bg disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            Test Alert Now
          </button>
        </div>
      </aside>
    </div>
  );
}

interface ToastBannerStackProps {
  toasts: AppNotification[];
  onDismiss: (id: string) => void;
}

export function ToastBannerStack({ toasts, onDismiss }: ToastBannerStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto studeo-surface border studeo-border shadow-lg rounded-xl p-4 flex items-start justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Bell className="h-3.5 w-3.5 accent-text shrink-0" />
              <span className="capitalize font-medium">{toast.kind} Reminder</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {toast.title}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {toast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Close reminder"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
