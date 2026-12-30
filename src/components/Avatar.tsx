import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  tone?: 'rose' | 'lavender';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-xl',
};

export function Avatar({ name, src, size = 'md', tone = 'rose', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  const toneClass =
    tone === 'lavender'
      ? 'bg-[#EAE3F5] text-[#5D4B7A] dark:bg-[#332944] dark:text-[#D5C7EC]'
      : 'bg-[#F6E1E6] text-[#8F3F52] dark:bg-[#412832] dark:text-[#F1B7C5]';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 border border-white/80 dark:border-[#3A2F36] ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${SIZE_CLASSES[size]} ${toneClass} rounded-full flex items-center justify-center font-medium shrink-0 border border-white/80 dark:border-[#3A2F36] ${className}`}
    >
      {initial}
    </div>
  );
}
