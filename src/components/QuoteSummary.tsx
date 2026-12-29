"use client";

import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { Check, Copy, Mail } from "lucide-react";
import { useEffect, useState, type Ref } from "react";
import { estimateText } from "@/lib/estimate";
import { formatPrice, type Currency, type Quote } from "@/lib/pricing";
import { CONTACT_EMAIL } from "@/lib/site-config";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button, LinkButton } from "./Button";

type QuoteSummaryProps = { ref: Ref<HTMLElement>; quote: Quote; currency: Currency };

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

export function QuoteSummary({ ref, quote, currency }: QuoteSummaryProps) {
  const { t, lang } = useLanguage();
  const [copied, setCopied] = useState(false);
  const price = (amount: number) => formatPrice(amount, currency, lang);
  const text = estimateText(quote, currency, lang);
  const emailHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Eutopia Stack: ${t.quote.subject}`)}&body=${encodeURIComponent(`${text}\n\n`)}`;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${CONTACT_EMAIL}\n\n${text}`);
      setCopied(true);
    } catch {
      // Clipboard access can be refused. The estimate and the address stay readable on the page.
    }
  };

  return (
    <section ref={ref} aria-label={t.quote.step3} className="scroll-mt-24 rounded-xl border border-line bg-surface p-5 md:p-7 lg:sticky lg:top-[92px]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="title text-2xl">{t.quote.step3}</h3>
          <p className="mt-2 text-[0.9375rem] leading-snug text-muted">{t.quote.window}</p>
          <p className="font-semibold text-ok">{fill(t.quote.days, { n: quote.track.days })}</p>
        </div>
        <BuildStack ids={quote.addons.map((addon) => addon.id)} />
      </div>

      <ul className="mt-4 leading-snug">
        <li className="flex justify-between gap-4 border-t border-line py-2.5 font-semibold">
          <span>{t.quote.tracks[quote.track.id].name}</span>
          <span className="whitespace-nowrap tabular-nums">{price(quote.track.price[currency])}</span>
        </li>
        {quote.addons.map((addon) => (
          <li key={addon.id} className="flex justify-between gap-4 border-t border-line py-2.5">
            <span>{t.quote.addons[addon.id].name}</span>
            <span className="whitespace-nowrap tabular-nums">
              {price(addon.price[currency])}
              {addon.monthly && t.quote.perMonth}
            </span>
          </li>
        ))}
        {quote.addons.length === 0 && <li className="border-t border-line py-2.5 text-muted">{t.quote.noAddons}</li>}
      </ul>

      <dl aria-live="polite" className="flex flex-wrap items-baseline justify-between gap-x-4 border-t-2 border-ink pt-4">
        <dt className="font-semibold">{t.quote.total}</dt>
        <dd className="title whitespace-nowrap text-4xl tabular-nums text-accent">
          {quote.track.from && <span className="text-base font-medium text-muted">{t.quote.from} </span>}
          {price(quote.total)}
        </dd>
      </dl>
      <p className="mt-3 text-[0.9375rem] leading-snug text-muted">
        {quote.monthly > 0 && `${fill(t.quote.retainerNote, { price: price(quote.monthly) + t.quote.perMonth })} `}
        {t.quote.note}
      </p>

      <div className="mt-6 grid gap-2.5">
        <LinkButton href={emailHref}>
          <Mail className="size-[18px] shrink-0" aria-hidden="true" />
          {t.quote.email}
        </LinkButton>
        <Button variant="secondary" onClick={copy}>
          {copied ? <Check className="size-[18px] shrink-0" aria-hidden="true" /> : <Copy className="size-[18px] shrink-0" aria-hidden="true" />}
          <span aria-live="polite">{copied ? t.quote.copied : t.quote.copy}</span>
        </Button>
      </div>
      <p className="mt-4 text-[0.9375rem] leading-snug">
        {t.quote.ask} <span className="font-semibold">{CONTACT_EMAIL}</span>
      </p>
    </section>
  );
}
