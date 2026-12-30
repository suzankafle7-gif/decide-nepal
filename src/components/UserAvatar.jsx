import { useState, useEffect } from 'react';

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-20 w-20 text-2xl',
};

export function getInitials(name, username, fallback = '?') {
  const label = (name || username || fallback || '?').trim();
  if (!label) return '?';
  const parts = label.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return parts
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function UserAvatar({
  src,
  name,
  username,
  size = 'md',
  className = '',
  alt,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const displayAlt = alt || name || (username ? `@${username}` : 'User avatar');
  const initials = getInitials(name, username);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={displayAlt}
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 bg-zinc-100 ring-1 ring-zinc-200/90 ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={displayAlt}
      className={`${sizeClass} rounded-full shrink-0 bg-[#526FF0] text-white font-bold inline-flex items-center justify-center select-none ring-1 ring-[#526FF0]/20 ${className}`}
    >
      {initials}
    </span>
  );
}
