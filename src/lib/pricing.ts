import type { Lang } from "./translations";

export type Currency = "EUR" | "PLN";
export type Price = Record<Currency, number>;

export const TRACKS = [
  { id: "landing", price: { EUR: 650, PLN: 2800 }, days: "2", from: false },
  { id: "business", price: { EUR: 1550, PLN: 6600 }, days: "4–5", from: false },
  { id: "store", price: { EUR: 2200, PLN: 9400 }, days: "6–7", from: false },
  { id: "app", price: { EUR: 6500, PLN: 27500 }, days: "10–14", from: true },
] as const;

export const ADDONS = [
  { id: "localization", price: { EUR: 220, PLN: 950 }, monthly: false },
  { id: "copywriting", price: { EUR: 300, PLN: 1300 }, monthly: false },
  { id: "booking", price: { EUR: 250, PLN: 1050 }, monthly: false },
  { id: "payments", price: { EUR: 280, PLN: 1200 }, monthly: false },
  { id: "care", price: { EUR: 180, PLN: 750 }, monthly: true },
] as const;

export type TrackId = (typeof TRACKS)[number]["id"];
export type AddonId = (typeof ADDONS)[number]["id"];

export const DEPOSIT_RATE = 0.5;

export function calculateQuote(trackId: TrackId, addonIds: AddonId[], currency: Currency) {
  const track = TRACKS.find((t) => t.id === trackId) ?? TRACKS[0];
  const addons = ADDONS.filter((a) => addonIds.includes(a.id));
  const oneOff = addons.filter((a) => !a.monthly);
  const total = track.price[currency] + oneOff.reduce((sum, a) => sum + a.price[currency], 0);
  const deposit = Math.round(total * DEPOSIT_RATE);
  // The retainer is billed after launch, so it never enters the total or the deposit.
  const monthly = addons.filter((a) => a.monthly).reduce((sum, a) => sum + a.price[currency], 0);
  return { track, addons, oneOff, total, deposit, balance: total - deposit, monthly };
}

export type Quote = ReturnType<typeof calculateQuote>;

const LOCALES: Record<Lang, string> = { en: "en-IE", pl: "pl-PL", fr: "fr-FR", de: "de-DE" };

export function formatPrice(amount: number, currency: Currency, lang: Lang) {
  const n = new Intl.NumberFormat(LOCALES[lang], { useGrouping: "always" } as Intl.NumberFormatOptions).format(amount);
  if (currency === "PLN") return `${n}\u00a0${lang === "pl" ? "zł" : "PLN"}`;
  return lang === "en" ? `€${n}` : `${n}\u00a0€`;
}

export function formatDay(date: Date, lang: Lang, style: "short" | "long") {
  return new Intl.DateTimeFormat(LOCALES[lang], { weekday: style, day: "numeric", month: style }).format(date);
}

/** Letters, digits, dashes and underscores only, as Stripe's client_reference_id requires. */
export function orderReference(quote: Quote, currency: Currency) {
  const extras = quote.addons.map((a) => a.id).join("-") || "base";
  return `${quote.track.id}_${extras}_${currency}_${quote.deposit}`;
}
