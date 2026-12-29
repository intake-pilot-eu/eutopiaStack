import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";

const BASE =
  "group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-lg px-5 py-3 text-center text-base font-semibold leading-snug transition-[background-color,color,border-color,translate,box-shadow] duration-150 active:translate-y-[5px] active:shadow-none motion-reduce:active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55";
const VARIANTS = {
  primary: "bg-accent text-on-accent shadow-[0_5px_0_var(--key-edge)] hover:bg-ink hover:text-bg hover:shadow-[0_5px_0_var(--slab-line)]",
  secondary: "border border-field bg-bg text-ink shadow-[0_5px_0_var(--slab-line)] hover:border-ink hover:bg-ink hover:text-bg",
};

type Variant = { variant?: keyof typeof VARIANTS };

export function Button({ variant = "primary", className = "", ...props }: Variant & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={`${BASE} ${VARIANTS[variant]} ${className}`} />;
}

export function LinkButton({ variant = "primary", className = "", ...props }: Variant & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} className={`${BASE} ${VARIANTS[variant]} ${className}`} />;
}
