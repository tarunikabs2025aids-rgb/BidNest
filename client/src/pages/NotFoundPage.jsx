import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
      <p className="font-display font-extrabold text-6xl text-brand-600">404</p>
      <h1 className="font-display font-bold text-2xl">Page Not Found</h1>
      <p className="text-sm text-slate-500 max-w-md">
        The auction or page you are looking for does not exist or may have moved.
      </p>
      <Link to="/" className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
        Return Home
      </Link>
    </div>
  );
}
