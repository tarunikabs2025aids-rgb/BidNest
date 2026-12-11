import React from 'react';
import { getInitials, getAvatarGradient } from '../utils/format';

export default function Avatar({ src, name = 'User', size = 'md', className = '' }) {
  const sizeMap = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
  };

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeMap[size]} rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeMap[size]} rounded-full bg-gradient-to-br ${getAvatarGradient(
        name
      )} text-white font-semibold flex items-center justify-center shrink-0 shadow-sm ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
