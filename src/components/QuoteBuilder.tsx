"use client";

import { useInView } from "framer-motion";
import { Check } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { validateIntake, type Intake, type IntakeErrors } from "@/lib/intake";
import { ADDONS, TRACKS, calculateQuote, formatPrice, type AddonId, type Currency, type TrackId } from "@/lib/pricing";
import { onTier } from "@/lib/tier";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button } from "./Button";
import { SectionTitle } from "./kinetic";
import { QuoteSummary } from "./QuoteSummary";

const CheckoutModal = dynamic(() => import("./CheckoutModal").then((module) => module.CheckoutModal), { ssr: false });
const CallModal = dynamic(() => import("./CallModal").then((module) => module.CallModal), { ssr: false });

const EMPTY_INTAKE: Intake = { name: "", email: "", company: "", vat: "", brief: "" };

export function QuoteBuilder() {
  const { t, lang } = useLanguage();
  const [trackId, setTrackId] = useState<TrackId>("business");
  const [addonIds, setAddonIds] = useState<AddonId[]>([]);
  const [chosenCurrency, setChosenCurrency] = useState<Currency | null>(null);

  const [intake, setIntake] = useState<Intake>(EMPTY_INTAKE);
  const [errors, setErrors] = useState<IntakeErrors>({});
  const [modal, setModal] = useState<"checkout" | "call" | null>(null);

  const optionsRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLFormElement>(null);
  const optionsInView = useInView(optionsRef, { margin: "-30% 0px -20% 0px" });
  const panelInView = useInView(panelRef, { amount: 0.05 });

  // Polish visitors start in PLN, everyone else in EUR, until they choose.
  const currency = chosenCurrency ?? (lang === "pl" ? "PLN" : "EUR");
  const quote = calculateQuote(trackId, addonIds, currency);

  // A panel taller than the screen sticks by its bottom edge, so its buttons stay reachable.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const update = () => {
      panel.style.top = `${Math.min(92, window.innerHeight - panel.offsetHeight - 20)}px`;
    };
    const observer = new ResizeObserver(update);
    observer.observe(panel);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  // The project inspector can hand over a matching package.
  useEffect(
    () =>
      onTier(({ track, addons }) => {
        setTrackId(track);
        setAddonIds(addons);
      }),
    [],
  );

  const changeIntake = (field: keyof Intake, value: string) => {
    const next = { ...intake, [field]: value };
    setIntake(next);
    // Once a field is marked wrong, clear the message as soon as the value is right.
    if (field !== "company" && errors[field] && !validateIntake(next)[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validateIntake(intake);
    setErrors(found);
    const first = (["name", "email", "vat", "brief"] as const).find((field) => found[field]);
    if (first) document.getElementById(`intake-${first}`)?.focus();
    else setModal("checkout");
  };

  const toggleAddon = (id: AddonId) => setAddonIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));

  return (
    <section id="quote" data-scene="dusk" className="relative bg-bg/80 py-16 md:py-20">
      <div className="shell">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <SectionTitle title={t.quote.title} intro={t.quote.intro} />
          <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <legend className="float-left mr-1 font-semibold">{t.quote.currency}</legend>
            <div className="flex rounded-lg border border-line p-0.5">
              {(["EUR", "PLN"] as const).map((code) => (
                <label
                  key={code}
                  className="grid min-h-10 min-w-24 place-items-center rounded-md px-3 font-semibold text-muted transition-colors hover:text-ink has-checked:bg-ink has-checked:text-bg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
                >
                  <input
                    type="radio"
                    name="currency"
                    value={code}
                    checked={currency === code}
                    onChange={() => setChosenCurrency(code)}
                    className="sr-only"
                  />
                  {code === "EUR" ? "EUR €" : "PLN zł"}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-start lg:gap-12">
          <div ref={optionsRef}>
            <fieldset>
              <legend className="title mb-4 text-xl">{t.quote.step1}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {TRACKS.map((track) => (
                  <label
                    key={track.id}
                    className="group relative grid grid-cols-[auto_1fr] gap-x-3 rounded-xl border border-line p-4 max-sm:py-3 transition-colors hover:border-field has-checked:border-accent has-checked:bg-surface has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
                  >
                    <input
                      type="radio"
                      name="track"
                      value={track.id}
                      checked={trackId === track.id}
                      onChange={() => setTrackId(track.id)}
                      className="peer sr-only"
                    />
                    <span className="mt-1 grid size-5 place-items-center rounded-full border-2 border-field transition-colors peer-checked:border-accent peer-checked:[&>span]:scale-100">
                      <span className="size-2.5 scale-0 rounded-full bg-accent transition-transform duration-200" />
                    </span>
                    <span>
                      <span className="title block hyphens-auto text-lg [overflow-wrap:anywhere] transition-transform duration-300 ease-out group-hover:translate-x-1">
                        {t.quote.tracks[track.id].name}
                      </span>
                      <span className="mt-1 block max-sm:hidden text-[0.9375rem] leading-snug text-muted">
                        {t.quote.tracks[track.id].body}
                      </span>
                    </span>
                    <span className="col-start-2 mt-2 flex flex-wrap items-baseline gap-x-3 self-end">
                      <span className="title block whitespace-nowrap text-xl tabular-nums">
                        {track.from && <span className="text-[0.9375rem] font-medium text-muted">{t.quote.from} </span>}
                        {formatPrice(track.price[currency], currency, lang)}
                      </span>
                      <span className="block whitespace-nowrap text-[0.9375rem] text-ok">{fill(t.quote.days, { n: track.days })}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="mt-8">
              <legend className="title mb-3 text-xl">{t.quote.step2}</legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {ADDONS.map((addon) => (
                  <label
                    key={addon.id}
                    className="group grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-xl border border-line p-4 max-sm:py-3 transition-colors hover:border-field has-checked:border-accent has-checked:bg-surface has-focus-visible:outline-2 has-focus-visible:outline-accent"
                  >
                    <input
                      type="checkbox"
                      name="addons"
                      value={addon.id}
                      checked={addonIds.includes(addon.id)}
                      onChange={() => toggleAddon(addon.id)}
                      className="peer sr-only"
                    />
                    <span className="grid size-6 place-items-center rounded-md border-2 border-field text-on-accent transition-colors group-hover:border-accent peer-checked:border-accent peer-checked:bg-accent peer-checked:[&>svg]:scale-100">
                      <Check className="size-4 scale-0 transition-transform duration-200" strokeWidth={3.5} aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-semibold leading-snug [overflow-wrap:anywhere] hyphens-auto">
                        {t.quote.addons[addon.id].name}
                      </span>
                      <span className="mt-0.5 block max-sm:hidden text-[0.9375rem] leading-snug text-muted">
                        {t.quote.addons[addon.id].body}
                      </span>
                    </span>
                    <span className="col-start-2 mt-1.5 self-end whitespace-nowrap font-semibold tabular-nums">
                      +{formatPrice(addon.price[currency], currency, lang)}
                      {addon.monthly && t.quote.perMonth}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <QuoteSummary
            ref={panelRef}
            quote={quote}
            currency={currency}
            intake={intake}
            errors={errors}
            onIntakeChange={changeIntake}
            onSubmit={submit}
            onCall={() => setModal("call")}
          />
        </div>
      </div>

      {/* On phones the summary sits below the options, so a compact total follows along. */}
      {optionsInView && !panelInView && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden">
          <div className="shell flex items-center justify-between gap-4 py-3">
            <p className="leading-tight">
              <span className="title block text-xl tabular-nums">
                {quote.track.from && <span className="text-sm font-medium">{t.quote.from} </span>}
                {formatPrice(quote.total, currency, lang)}
              </span>
              <span className="text-sm text-muted">{fill(t.quote.days, { n: quote.track.days })}</span>
            </p>
            <Button onClick={() => panelRef.current?.scrollIntoView({ block: "start" })}>{t.quote.review}</Button>
          </div>
        </div>
      )}

      <CheckoutModal open={modal === "checkout"} onClose={() => setModal(null)} quote={quote} currency={currency} intake={intake} />
      <CallModal open={modal === "call"} onClose={() => setModal(null)} quote={quote} currency={currency} intake={intake} />
    </section>
  );
}
