import React from 'react';

export default function Logo({ className = 'w-9 h-9', showText = true }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bidnestGrad" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
          <linearGradient id="bidAmber" x1="12" y1="8" x2="34" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <rect width="44" height="44" rx="12" fill="url(#bidnestGrad)" />
        {/* Stylized woven nest arc */}
        <path
          d="M10 27C10 32.5 15.4 36 22 36C28.6 36 34 32.5 34 27"
          stroke="#C7D2FE"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M13.5 30.5C15.8 32.5 18.8 33.5 22 33.5C25.2 33.5 28.2 32.5 30.5 30.5"
          stroke="#818CF8"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Reverse-auction downward gavel/wing arrow */}
        <path
          d="M22 9L29.5 16.5L25.5 16.5L25.5 23.5L18.5 23.5L18.5 16.5L14.5 16.5L22 9Z"
          fill="url(#bidAmber)"
          transform="rotate(180 22 17)"
        />
        <circle cx="31.5" cy="12.5" r="2.5" fill="#10B981" />
      </svg>
      {showText && (
        <div className="leading-none">
          <span className="font-display font-extrabold text-xl tracking-tight text-slate-900 dark:text-white">
            Bid<span className="text-brand-600 dark:text-brand-400">Nest</span>
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-widest text-bid-600 dark:text-bid-400">
            Reverse Auctions
          </span>
        </div>
      )}
    </div>
  );
}
