import { useEffect, useState } from 'react';
import logo from '../assets/tunist-logo.png';

export const Spinner = ({ className = 'h-6 w-6' }) => (
  <span
    className={`inline-block animate-spin rounded-full border-2 border-neutral-600 border-t-violet-400 ${className}`}
    role="status"
    aria-label="Loading"
  />
);

/** Shows an extra hint after a few seconds, since free-tier servers can take ~1 min to wake. */
const useSlowHint = (delay = 4000) => {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return slow;
};

const ColdStartHint = () => (
  <p className="max-w-sm text-center text-sm text-neutral-400">
    The servers run on a free tier and go to sleep when idle. Waking them up can take up to a
    minute — thanks for your patience.
  </p>
);

export const FullScreenLoader = ({ label = 'Loading Tunist…' }) => {
  const slow = useSlowHint();
  return (
    <div className="flex h-full min-h-screen flex-col items-center justify-center gap-5 bg-neutral-950 px-6">
      <img src={logo} alt="" className="h-16 w-16 animate-pulse rounded-2xl" />
      <div className="flex items-center gap-3 text-neutral-300">
        <Spinner className="h-5 w-5" />
        <span>{label}</span>
      </div>
      {slow && <ColdStartHint />}
    </div>
  );
};

export const SectionLoader = ({ label = 'Loading…' }) => {
  const slow = useSlowHint();
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20">
      <div className="flex items-center gap-3 text-neutral-400">
        <Spinner className="h-5 w-5" />
        <span>{label}</span>
      </div>
      {slow && <ColdStartHint />}
    </div>
  );
};

export const ErrorState = ({ title = 'Something went wrong', message, onRetry }) => (
  <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
    <div className="text-4xl" aria-hidden>
      ⚠️
    </div>
    <h2 className="text-lg font-semibold">{title}</h2>
    {message && <p className="text-sm text-neutral-400">{message}</p>}
    {onRetry && (
      <button
        onClick={onRetry}
        className="mt-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-neutral-900 transition hover:scale-105"
      >
        Try again
      </button>
    )}
  </div>
);

export const EmptyState = ({ icon = '🎵', title, message, action }) => (
  <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
    <div className="text-4xl" aria-hidden>
      {icon}
    </div>
    <h2 className="text-lg font-semibold">{title}</h2>
    {message && <p className="text-sm text-neutral-400">{message}</p>}
    {action}
  </div>
);
