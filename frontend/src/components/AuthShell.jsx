import { useState } from 'react';
import { HiEye, HiEyeSlash } from 'react-icons/hi2';
import logo from '../assets/tunist-logo.png';
import { Spinner } from './States';

export const AuthShell = ({ title, subtitle, children, footer }) => (
  <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_rgba(124,58,237,0.35),_transparent_60%),radial-gradient(ellipse_at_bottom,_rgba(14,165,233,0.25),_transparent_60%)] bg-neutral-950 px-4 py-10">
    <div className="w-full max-w-md">
      <div className="mb-8 flex flex-col items-center text-center">
        <img src={logo} alt="Tunist" className="mb-4 h-14 w-14 rounded-2xl shadow-lg shadow-violet-900/40" />
        <h1 className="font-display text-3xl font-bold tracking-wide">{title}</h1>
        {subtitle && <p className="mt-2 text-neutral-400">{subtitle}</p>}
      </div>
      <div className="rounded-2xl border border-white/10 bg-neutral-900/80 p-6 shadow-2xl backdrop-blur sm:p-8">
        {children}
      </div>
      {footer && <div className="mt-6 text-center text-sm text-neutral-400">{footer}</div>}
    </div>
  </div>
);

export const Field = ({ label, id, type = 'text', ...props }) => {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-neutral-300">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={isPassword && visible ? 'text' : type}
          className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-white placeholder-neutral-500 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/30"
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-neutral-400 hover:text-white"
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <HiEyeSlash className="h-5 w-5" /> : <HiEye className="h-5 w-5" />}
          </button>
        )}
      </div>
    </div>
  );
};

export const SubmitButton = ({ loading, children, loadingText }) => (
  <button
    type="submit"
    disabled={loading}
    className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-sky-500 px-4 py-3 font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
  >
    {loading && <Spinner className="h-4 w-4 border-white/40 border-t-white" />}
    {loading ? loadingText : children}
  </button>
);

export const FormError = ({ message }) =>
  message ? (
    <div role="alert" className="mb-5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
      {message}
    </div>
  ) : null;

export const SlowServerNote = ({ show }) =>
  show ? (
    <p className="mt-4 text-center text-xs text-neutral-400">
      Waking up the free-tier server, this can take up to a minute…
    </p>
  ) : null;
