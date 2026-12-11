import React, { useEffect, useState } from 'react';
import { Clock, Flame } from 'lucide-react';
import { getCountdownParts } from '../utils/format';

export default function CountdownTimer({ endsAt, compact = false }) {
  const [parts, setParts] = useState(() => getCountdownParts(endsAt));

  useEffect(() => {
    setParts(getCountdownParts(endsAt));
    const timer = setInterval(() => {
      setParts(getCountdownParts(endsAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (parts.isExpired) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
        <Clock className="w-3.5 h-3.5" />
        Ended
      </span>
    );
  }

  const urgent = parts.isUnderOneHour;

  if (compact) {
    const label =
      parts.days > 0
        ? `${parts.days}d ${parts.hours}h`
        : parts.hours > 0
        ? `${parts.hours}h ${parts.minutes}m`
        : `${String(parts.minutes).padStart(2, '0')}m ${String(parts.seconds).padStart(2, '0')}s`;

    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${
          urgent
            ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800 animate-pulse'
            : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
        }`}
      >
        {urgent ? <Flame className="w-3.5 h-3.5 text-red-500" /> : <Clock className="w-3.5 h-3.5" />}
        {label}
      </span>
    );
  }

  const segments = [
    ...(parts.days > 0 ? [{ label: 'Days', val: parts.days }] : []),
    { label: 'Hrs', val: parts.hours },
    { label: 'Min', val: parts.minutes },
    { label: 'Sec', val: parts.seconds },
  ];

  return (
    <div className="flex items-center gap-1.5">
      {segments.map((seg) => (
        <div
          key={seg.label}
          className={`flex flex-col items-center justify-center min-w-[44px] px-2 py-1.5 rounded-xl border ${
            urgent
              ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/50 dark:border-red-800 dark:text-red-300 animate-pulse'
              : 'bg-slate-50 border-slate-200 text-slate-900 dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-100'
          }`}
        >
          <span className="font-display font-bold text-base leading-none tabular-nums">
            {String(seg.val).padStart(2, '0')}
          </span>
          <span className="text-[10px] uppercase tracking-wider opacity-70 mt-0.5">{seg.label}</span>
        </div>
      ))}
    </div>
  );
}
