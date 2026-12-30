import { Unplug } from "lucide-react";

/** Shown while a payment or calendar link has not been set in site-config.ts. */
export function NotConnected({ title, body }: { title: string; body: string }) {
  return (
    <div role="status" className="mt-4 flex gap-3 rounded-lg border border-field bg-surface p-4">
      <Unplug className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
      <div>
        <p className="font-semibold leading-snug">{title}</p>
        <p className="mt-1 text-[0.9375rem] leading-snug text-muted">{body}</p>
      </div>
    </div>
  );
}
