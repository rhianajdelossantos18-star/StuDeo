import { STUDEO_LOGO_URL } from '../data/avatars.ts';

interface LoadingScreenProps {
  message?: string;
}

export function StuDeoLogo({ size = 'lg' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dims =
    size === 'sm'
      ? 'h-9 w-9'
      : size === 'md'
      ? 'h-16 w-16'
      : 'h-28 w-28 sm:h-32 sm:w-32';

  return (
    <img
      src={STUDEO_LOGO_URL}
      alt="StuDeo"
      className={`${dims} shrink-0 object-contain`}
    />
  );
}

export function LoadingScreen({
  message = 'Setting up your account...',
}: LoadingScreenProps) {
  return (
    <div className="min-h-screen studeo-canvas flex flex-col items-center justify-center p-6">
      <div className="flex flex-col items-center text-center">
        <StuDeoLogo size="lg" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-4">
          {message}
        </p>
        <div className="mt-4 w-36 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className="h-full w-1/2 rounded-full accent-bg animate-pulse" />
        </div>
      </div>
    </div>
  );
}
