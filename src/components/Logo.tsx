import { APP_NAME } from '../config';

export function LogoMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cf-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="var(--surface-2)" stroke="var(--line)" />
      <path d="M13 10 7 16l6 6M19 10l6 6-6 6" fill="none" stroke="url(#cf-g)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="font-mono text-[0.95rem] font-semibold tracking-tight">{APP_NAME}</span>
    </span>
  );
}
