import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { AvatarId } from '../types/studeo.ts';
import { AVATAR_CHOICES } from '../data/avatars.ts';
import { StuDeoLogo } from './LoadingScreen.tsx';
import { generateAnonymousAlias, sanitizeAlias } from '../lib/firestoreStore.ts';

interface SignInScreenProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  error: string | null;
}

export function SignInScreen({ onSignIn, signingIn, error }: SignInScreenProps) {
  return (
    <div className="min-h-screen studeo-canvas flex items-center justify-center p-6">
      <div className="w-full max-w-md studeo-surface border studeo-border rounded-2xl p-8 text-center shadow-xs">
        <div className="flex justify-center">
          <StuDeoLogo size="lg" />
        </div>

        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-4">
          StuDeo
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
          Sign in to set up your account. Only verified users can join, and your profile stays anonymous.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 text-left"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={signingIn}
          onClick={onSignIn}
          className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl text-white accent-bg disabled:opacity-55 transition-colors cursor-pointer"
        >
          <span>{signingIn ? 'Setting up account...' : 'Continue with Google'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

interface AccountOnboardingProps {
  onCreateAccount: (profile: {
    alias: string;
    avatarId: AvatarId;
    motto: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AccountOnboarding({
  onCreateAccount,
  onSignOut,
}: AccountOnboardingProps) {
  const [alias, setAlias] = useState(() => generateAnonymousAlias());
  const [avatarId, setAvatarId] = useState<AvatarId>('pen');
  const [motto, setMotto] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onCreateAccount({
        alias: sanitizeAlias(alias),
        avatarId,
        motto: motto.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen studeo-canvas flex items-center justify-center p-6">
      <div className="w-full max-w-lg studeo-surface border studeo-border rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b studeo-border flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <StuDeoLogo size="sm" />
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Set Up Anonymous Profile
            </h1>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            Sign out
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2.5">
              Choose Your Avatar (5 choices)
            </label>
            <div className="grid grid-cols-5 gap-2.5">
              {AVATAR_CHOICES.map((choice) => {
                const selected = avatarId === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => setAvatarId(choice.id)}
                    className={`relative rounded-xl p-1.5 border transition-all flex flex-col items-center gap-1.5 bg-white ${
                      selected
                        ? 'accent-border ring-2 ring-blue-600/25'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={choice.src}
                      alt={choice.label}
                      className="h-14 w-14 rounded-lg object-cover"
                    />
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
                className="text-xs font-medium accent-text hover:underline"
              >
                Randomize
              </button>
            </div>
            <input
              type="text"
              required
              minLength={2}
              maxLength={32}
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              placeholder="e.g., QuietOwl_42"
              className="w-full px-3.5 py-2 text-sm rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              No personal details are shared—only this nickname and your chosen avatar appear in the community.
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
              placeholder="Short study reminder"
              className="w-full px-3.5 py-2 text-sm rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-5 py-2.5 text-sm font-semibold rounded-xl text-white accent-bg disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Creating Account...' : 'Enter StuDeo'}
          </button>
        </form>
      </div>
    </div>
  );
}
