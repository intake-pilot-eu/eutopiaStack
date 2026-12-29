"use client";

import { Fragment } from "react";
import { policies, type PolicySection } from "@/lib/privacy";
import { CAL_URL, COMPANY, CONTACT_EMAIL, PRIVACY_READY, PRIVACY_UPDATED, STRIPE_CHECKOUT_URL } from "@/lib/site-config";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";

const CONNECTED = { stripe: Boolean(STRIPE_CHECKOUT_URL), cal: Boolean(CAL_URL) };

export function PrivacyPolicy() {
  const { lang } = useLanguage();
  const policy = policies[lang];
  const [year, month, day] = PRIVACY_UPDATED.split("-").map(Number);
  const date = new Intl.DateTimeFormat(lang === "en" ? "en-IE" : lang, { dateStyle: "long" }).format(new Date(year, month - 1, day));

  const text = (value: string) =>
    value.split(/(\{\w+\})/).map((part, i) => {
      if (part === "{email}")
        return (
          <a key={i} href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-accent underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>
        );
      const key = part.slice(1, -1);
      if (!part.startsWith("{") || !(key in COMPANY)) return <Fragment key={i}>{part}</Fragment>;
      const detail = key as keyof typeof COMPANY;
      return (
        COMPANY[detail] || (
          <mark key={i} className="rounded bg-[#fde68a] px-1.5 py-0.5 font-semibold text-[#1c1917]">
            {policy.missing[detail]}
          </mark>
        )
      );
    });

  const section = ({ title, body }: PolicySection) => {
    const visible = body.filter((item) => !item.when || CONNECTED[item.when]);
    const items = visible.filter((item) => item.list);
    return (
      <section key={title} className="mt-12">
        <h2 className="title text-2xl">{title}</h2>
        {visible
          .filter((item) => !item.list)
          .map((item) => (
            <p key={item.text} className="mt-3 text-muted">
              {text(item.text)}
            </p>
          ))}
        {items.length > 0 && (
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted marker:text-accent">
            {items.map((item) => (
              <li key={item.text}>{text(item.text)}</li>
            ))}
          </ul>
        )}
      </section>
    );
  };

  return (
    <article id="top" className="shell scroll-mt-24 py-16 md:py-24">
      <div className="mx-auto max-w-[72ch]">
        {!PRIVACY_READY && <p className="mb-8 rounded-lg border border-field bg-surface px-4 py-3 font-semibold">{policy.draft}</p>}
        <h1 className="display hyphens-auto text-[clamp(2.1rem,5.2vw,3.75rem)] [overflow-wrap:anywhere]">{policy.title}</h1>
        <p className="mt-6 text-lg">{policy.intro}</p>
        <p className="mt-3 text-[0.9375rem] text-muted">{fill(policy.updated, { date })}</p>
        {policy.sections.map(section)}
      </div>
    </article>
  );
}
