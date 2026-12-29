"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  intro?: ReactNode;
  closeLabel: string;
  wide?: boolean;
  children: ReactNode;
};

/** Built on the native dialog element, which handles the focus trap, Escape and focus return. */
export function Dialog({ open, onClose, title, intro, closeLabel, wide = false, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    dialog.showModal();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`m-auto max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] overflow-y-auto overscroll-contain rounded-xl border border-line bg-bg text-ink ${wide ? "max-w-[1080px]" : "max-w-[600px]"}`}
    >
      {open && (
        <>
          <div className="sticky top-0 z-10 flex items-start justify-between gap-6 border-b border-line bg-bg px-5 py-4 md:px-8 md:py-5">
            <div>
              <h2 className="title text-xl md:text-2xl">{title}</h2>
              {intro && <p className="mt-1 text-[0.9375rem] leading-snug text-muted">{intro}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="grid size-10 shrink-0 place-items-center rounded-lg border border-line hover:border-field"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="px-5 py-6 md:px-8 md:py-7">{children}</div>
        </>
      )}
    </dialog>
  );
}
