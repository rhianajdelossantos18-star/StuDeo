import { useState } from 'react';
import type { AvatarId } from '../types/studeo.ts';
import { getAvatarOption } from '../data/avatars.ts';

interface AvatarProps {
  avatarId: AvatarId;
  alias?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-16 w-16 text-base',
};

export function Avatar({ avatarId, alias, size = 'md', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const option = getAvatarOption(avatarId);

  if (failed) {
    return (
      <div
        aria-label={alias || option.label}
        className={`${SIZE_CLASSES[size]} inline-flex shrink-0 items-center justify-center rounded-full border studeo-border bg-white font-display font-semibold text-slate-700 ${className}`}
      >
        {(alias || option.label).slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={option.src}
      alt={alias ? `${alias} (${option.label})` : option.label}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_CLASSES[size]} shrink-0 rounded-full object-cover border studeo-border bg-white ${className}`}
    />
  );
}
