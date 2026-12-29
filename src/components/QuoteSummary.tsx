"use client";

import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { CalendarClock, Lock } from "lucide-react";
import type { FormEvent, Ref } from "react";
import type { Intake, IntakeErrors } from "@/lib/intake";
import { formatPrice, type Currency, type Quote } from "@/lib/pricing";
import { policies } from "@/lib/privacy";
import { PRIVACY_READY } from "@/lib/site-config";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";

type QuoteSummaryProps = {
  ref: Ref<HTMLFormElement>;
  quote: Quote;
  currency: Currency;
  intake: Intake;
  errors: IntakeErrors;
  onIntakeChange: (field: keyof Intake, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCall: () => void;
};

/** The chosen package as a base plate, with one more slab for every extra. */
function BuildStack({ ids }: { ids: string[] }) {
  return (
    <svg viewBox="0 0 120 124" className="h-[104px] w-auto shrink-0" aria-hidden="true">
      <path d="M60 60 116 90V98L60 121 4 98V90Z" fill="#1d4ed8" />
      <path d="M60 60 116 88 60 114 4 88Z" fill="#3b82f6" />
      <AnimatePresence>
        {ids.map((id, i) => (
          <m.g
            key={id}
            initial={{ y: -28 - i * 11, opacity: 0 }}
            animate={{ y: -11 * (i + 1), opacity: 1 }}
            exit={{ y: -28 - i * 11, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
          >
            <path d="M16 88 60 109 104 88V93L60 114 16 93Z" fill="var(--slab-right)" />
            <path d="M60 67 104 88 60 109 16 88Z" fill="var(--slab-top)" stroke={id === "care" ? "var(--ok)" : "var(--slab-line)"} strokeWidth="1.5" />
          </m.g>
        ))}
      </AnimatePresence>
    </svg>
  );
}

const INPUT =
  "mt-1 block w-full rounded-lg border border-field bg-bg px-3 py-2 text-base text-ink placeholder:text-muted aria-invalid:border-danger";

export function QuoteSummary({ ref, quote, currency, intake, errors, onIntakeChange, onSubmit, onCall }: QuoteSummaryProps) {
  const { t, lang } = useLanguage();
  const price = (amount: number) => formatPrice(amount, currency, lang);

  const field = (id: keyof Intake, options: { type?: string; autoComplete?: string; optional?: boolean; half?: boolean }) => {
    const error = id !== "company" && errors[id] ? t.quote.errors[id] : undefined;
    const shared = {
      id: `intake-${id}`,
      name: id,
      value: intake[id],
      required: !options.optional,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? `intake-${id}-error` : undefined,
      onChange: (event: { target: { value: string } }) => onIntakeChange(id, event.target.value),
      className: INPUT,
    };
    return (
      <div className={options.half ? "" : "sm:col-span-2"}>
        <label htmlFor={shared.id} className="text-[0.9375rem] font-medium">
          {t.quote.fields[id]}
          {options.optional && <span className="font-normal text-muted"> ({t.quote.fields.optional})</span>}
        </label>
        {id === "brief" ? (
          <textarea {...shared} rows={3} maxLength={1500} placeholder={t.quote.fields.briefHint} />
        ) : (
          <input {...shared} type={options.type ?? "text"} autoComplete={options.autoComplete} maxLength={160} />
        )}
        {error && (
          <p id={`intake-${id}-error`} className="mt-1 text-sm font-medium leading-snug text-danger">
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <form
      ref={ref}
      noValidate
      onSubmit={onSubmit}
      aria-label={t.quote.step3}
      className="scroll-mt-24 rounded-xl border border-line bg-surface lg:sticky lg:top-[92px]"
    >
      <div className="p-5 md:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="title text-2xl">{t.quote.step3}</h3>
            <p className="mt-2 text-[0.9375rem] leading-snug text-muted">{t.quote.window}</p>
            <p className="font-semibold text-ok">{fill(t.quote.days, { n: quote.track.days })}</p>
          </div>
          <BuildStack ids={quote.addons.map((addon) => addon.id)} />
        </div>

        <ul className="mt-3 text-[0.9375rem] leading-snug">
          <li className="flex justify-between gap-4 border-t border-line py-2 font-semibold">
            <span>{t.quote.tracks[quote.track.id].name}</span>
            <span className="whitespace-nowrap tabular-nums">{price(quote.track.price[currency])}</span>
          </li>
          {quote.addons.map((addon) => (
            <li key={addon.id} className="flex justify-between gap-4 border-t border-line py-2">
              <span>{t.quote.addons[addon.id].name}</span>
              <span className="whitespace-nowrap tabular-nums">
                {price(addon.price[currency])}
                {addon.monthly && t.quote.perMonth}
              </span>
            </li>
          ))}
          {quote.addons.length === 0 && <li className="border-t border-line py-2 text-muted">{t.quote.noAddons}</li>}
        </ul>

        <dl aria-live="polite" className="border-t-2 border-ink pt-3">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="leading-snug">{t.quote.total}</dt>
            <dd className="title whitespace-nowrap text-xl tabular-nums">
              {quote.track.from && <span className="text-sm font-medium text-muted">{t.quote.from} </span>}
              {price(quote.total)}
            </dd>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-4">
            <dt className="font-semibold leading-snug">{t.quote.deposit}</dt>
            <dd className="title whitespace-nowrap text-3xl tabular-nums text-accent">{price(quote.deposit)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-sm leading-snug text-muted">
          {quote.monthly > 0 && `${fill(t.quote.retainerNote, { price: price(quote.monthly) + t.quote.perMonth })} `}
          {t.quote.net}
        </p>
      </div>

      <div className="border-t border-line p-5 md:p-6">
        <div className="grid gap-x-3 gap-y-3.5 sm:grid-cols-2">
          {field("name", { autoComplete: "name", half: true })}
          {field("email", { type: "email", autoComplete: "email", half: true })}
          {field("company", { autoComplete: "organization", optional: true })}
          {field("vat", { optional: true })}
          {field("brief", {})}
        </div>

        <div className="mt-4 grid gap-2.5">
          <Button type="submit">
            <Lock className="size-[18px] shrink-0" aria-hidden="true" />
            {t.quote.pay}
          </Button>
          <Button variant="secondary" onClick={onCall}>
            <CalendarClock className="size-[18px] shrink-0" aria-hidden="true" />
            {t.quote.call}
          </Button>
        </div>
        <p className="mt-3 text-sm leading-snug text-muted">{t.quote.privacy}{" "}
          {PRIVACY_READY && (
            <a href="/privacy" target="_blank" className="font-semibold text-ink underline underline-offset-4">
              {policies[lang].link}
            </a>
          )}
        </p>
      </div>
    </form>
  );
}
