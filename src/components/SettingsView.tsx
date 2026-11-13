import { useState } from 'react';
import { Bell, BellOff, Check, Moon, Sun, Trash2, Volume2 } from 'lucide-react';
import type {
  AccentPalette,
  AppSettings,
  LayoutDensity,
  ThemeMode,
} from '../types/studeo.ts';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  onTriggerTestNotification: () => void;
  onClearWorkspaceData: () => Promise<void>;
}

const BACKGROUND_THEMES: {
  id: ThemeMode;
  title: string;
  desc: string;
  swatchBg: string;
  swatchBorder: string;
  isDark: boolean;
}[] = [
  {
    id: 'light-lavender',
    title: 'Light - Lavender',
    desc: 'Soft lavender backdrop with bright violet-tinted surfaces',
    swatchBg: '#f3efff',
    swatchBorder: '#c4b5fd',
    isDark: false,
  },
  {
    id: 'dark-violet',
    title: 'Dark - Violet',
    desc: 'Deep midnight violet background for calm night study',
    swatchBg: '#120b24',
    swatchBorder: '#5b21b6',
    isDark: true,
  },
  {
    id: 'light',
    title: 'Light - Classic',
    desc: 'Crisp off-white canvas with high-contrast slate ink',
    swatchBg: '#f8fafc',
    swatchBorder: '#cbd5e1',
    isDark: false,
  },
  {
    id: 'dark',
    title: 'Dark - Slate',
    desc: 'Neutral deep slate surfaces with low-glare contrast',
    swatchBg: '#020617',
    swatchBorder: '#334155',
    isDark: true,
  },
];

const ACCENTS: { id: AccentPalette; label: string; swatch: string }[] = [
  { id: 'cobalt', label: 'Cobalt Blue', swatch: '#2563eb' },
  { id: 'emerald', label: 'Forest Green', swatch: '#059669' },
  { id: 'amber', label: 'Warm Amber', swatch: '#d97706' },
  { id: 'slate', label: 'Graphite Slate', swatch: '#334155' },
];

export function SettingsView({
  settings,
  onUpdateSettings,
  onTriggerTestNotification,
  onClearWorkspaceData,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleClear = async () => {
    setClearing(true);
    try {
      await onClearWorkspaceData();
      setConfirmClear(false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Workspace Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Customize StuDeo’s background theme, accent color, and calendar notifications.
        </p>
      </div>

      {/* Background & Appearance Section */}
      <section className="studeo-surface border studeo-border rounded-xl divide-y studeo-border">
        <div className="p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Background Color Theme
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose Light - Lavender, Dark - Violet, or classic Light and Dark backgrounds.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            {BACKGROUND_THEMES.map((option) => {
              const selected = settings.theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: option.id })}
                  className={`p-4 rounded-xl border text-left transition-colors flex items-start justify-between gap-3 ${
                    selected
                      ? 'accent-border studeo-surface-muted'
                      : 'studeo-border hover:opacity-90'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="h-9 w-9 rounded-lg border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: option.swatchBg,
                        borderColor: option.swatchBorder,
                      }}
                    >
                      {option.isDark ? (
                        <Moon className="h-4 w-4 text-violet-200" />
                      ) : (
                        <Sun className="h-4 w-4 text-violet-700" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {option.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {option.desc}
                      </p>
                    </div>
                  </div>
                  {selected && <Check className="h-4 w-4 accent-text shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Color */}
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Accent Color
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Applied to primary buttons, active calendar indicators, and highlights.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENTS.map((item) => {
              const selected = settings.accent === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onUpdateSettings({ accent: item.id })}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    selected
                      ? 'accent-border studeo-surface-muted text-slate-900 dark:text-slate-100'
                      : 'studeo-border text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: item.swatch }}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Layout Density */}
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Interface Density
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Choose comfortable breathing room or compact high-density spacing.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 studeo-surface-muted rounded-lg border studeo-border self-start sm:self-auto">
            {(['comfortable', 'compact'] as LayoutDensity[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateSettings({ density: mode })}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                  settings.density === mode
                    ? 'studeo-surface text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Notifications Section */}
      <section className="studeo-surface border studeo-border rounded-xl divide-y studeo-border">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg studeo-surface-muted text-slate-700 dark:text-slate-200">
              {settings.notificationsEnabled ? (
                <Bell className="h-4 w-4 accent-text" />
              ) : (
                <BellOff className="h-4 w-4 text-slate-400" />
              )}
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Calendar &amp; Deadline Notifications
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {settings.notificationsEnabled
                  ? 'Enabled — upcoming exams, assignments, and study blocks trigger alerts.'
                  : 'Turned off — all pop-up reminders and notification alerts are paused.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.notificationsEnabled}
            aria-label="Toggle notifications"
            onClick={() =>
              onUpdateSettings({
                notificationsEnabled: !settings.notificationsEnabled,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              settings.notificationsEnabled
                ? 'accent-bg'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                settings.notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg studeo-surface-muted text-slate-700 dark:text-slate-200">
              <Volume2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Gentle Alert Chime
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Play a quiet chime when an active deadline notification fires.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            disabled={!settings.notificationsEnabled}
            aria-label="Toggle notification sound"
            onClick={() =>
              onUpdateSettings({ soundEnabled: !settings.soundEnabled })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              settings.soundEnabled && settings.notificationsEnabled
                ? 'accent-bg'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                settings.soundEnabled && settings.notificationsEnabled
                  ? 'translate-x-5'
                  : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Default Reminder Lead Time
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pre-selected alert timing when creating new calendar items.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Default reminder lead time"
              value={settings.defaultReminderMinutes}
              onChange={(e) =>
                onUpdateSettings({
                  defaultReminderMinutes: Number(e.target.value),
                })
              }
              className="px-3 py-2 text-xs rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100"
            >
              <option value={15}>15 minutes prior</option>
              <option value={30}>30 minutes prior</option>
              <option value={60}>1 hour prior</option>
              <option value={120}>2 hours prior</option>
              <option value={1440}>1 day prior</option>
            </select>

            <button
              type="button"
              disabled={!settings.notificationsEnabled}
              onClick={onTriggerTestNotification}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border studeo-border text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              Send Test Alert
            </button>
          </div>
        </div>
      </section>

      {/* Clear Personal Data */}
      <section className="studeo-surface border studeo-border rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Clear Personal Data
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Remove your personal calendar events, to-do tasks, and scratchpad notes.
          </p>
        </div>

        {confirmClear ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border studeo-border text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={clearing}
              onClick={handleClear}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            >
              {clearing ? 'Clearing...' : 'Confirm Clear'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border studeo-border text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All Items
          </button>
        )}
      </section>
    </div>
  );
}
