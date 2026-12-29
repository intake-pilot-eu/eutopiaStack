export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <path d="M14 2 26 8.5 14 15 2 8.5Z" className="fill-accent" />
      <path d="M2 14 14 20.5 26 14" className="fill-none stroke-ink" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M2 19.5 14 26 26 19.5" className="fill-none stroke-ok" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className="size-7" />
      <span className="title whitespace-nowrap text-lg">Eutopia Stack</span>
    </span>
  );
}
