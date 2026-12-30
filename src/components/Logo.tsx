/** The Palace of Culture as two halves that meet along its needle. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <path d="M13.5 1v26H3v-8h4v-6h3V8h2.2Z" className="fill-accent" />
      <path d="M14.5 1v26H25v-8h-4v-6h-3V8h-2.2Z" className="fill-ink" />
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
