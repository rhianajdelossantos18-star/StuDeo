import { useState } from 'react';
import { Check, LogOut, Shuffle } from 'lucide-react';
import type { AvatarId, UserAccount } from '../types/studeo.ts';
import { AVATAR_CHOICES } from '../data/avatars.ts';
import { Avatar } from './Avatar.tsx';
import { generateAnonymousAlias, sanitizeAlias } from '../lib/firestoreStore.ts';

interface AccountViewProps {
  account: UserAccount;
  onUpdateProfile: (updates: {
    alias: string;
    avatarId: AvatarId;
    motto: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AccountView({
  account,
  onUpdateProfile,
  onSignOut,
}: AccountViewProps) {
  const [alias, setAlias] = useState(account.alias);
  const [avatarId, setAvatarId] = useState<AvatarId>(account.avatarId);
  const [motto, setMotto] = useState(account.motto);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      await onUpdateProfile({
        alias: sanitizeAlias(alias),
        avatarId,
        motto: motto.trim(),
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Anonymous Profile
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Customize your anonymous community identity using one of the 5 StuDeo avatars.
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border studeo-border text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="studeo-surface border studeo-border rounded-xl p-6 space-y-6"
      >
        <div className="flex items-center gap-4 pb-5 border-b studeo-border">
          <Avatar avatarId={avatarId} alias={alias} size="xl" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {alias || account.alias}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Anonymous verified member
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-3">
            Select Avatar (5 options)
          </label>
          <div className="grid grid-cols-5 gap-3">
            {AVATAR_CHOICES.map((choice) => {
              const selected = avatarId === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => setAvatarId(choice.id)}
                  className={`relative rounded-xl p-2 border transition-all flex flex-col items-center gap-1.5 bg-white ${
                    selected
                      ? 'accent-border ring-2 ring-blue-600/25'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={choice.src}
                    alt={choice.label}
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                  <span className="text-[11px] font-medium text-slate-700 truncate w-full text-center">
                    {choice.label}
                  </span>
                  {selected && (
                    <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full accent-bg text-white flex items-center justify-center">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Anonymous Name
            </label>
            <button
              type="button"
              onClick={() => setAlias(generateAnonymousAlias())}
              className="inline-flex items-center gap-1 text-xs font-medium accent-text hover:underline"
            >
              <Shuffle className="h-3 w-3" />
              <span>Generate random name</span>
            </button>
          </div>
          <input
            type="text"
            required
            minLength={2}
            maxLength={32}
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Your email and real name are never shown anywhere on StuDeo.
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Study Motto (Optional)
          </label>
          <input
            type="text"
            maxLength={140}
            value={motto}
            onChange={(e) => setMotto(e.target.value)}
            placeholder="Personal focus reminder"
            className="w-full px-3.5 py-2 text-sm rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              Profile updated
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium rounded-lg text-white accent-bg disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
