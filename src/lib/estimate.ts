import { formatPrice, type Currency, type Quote } from "./pricing";
import { fill, translations, type Lang } from "./translations";

/** The estimate as plain text, for the copy button. */
export function estimateText(quote: Quote, currency: Currency, lang: Lang) {
  const t = translations[lang];
  const price = (amount: number) => formatPrice(amount, currency, lang);
  const colon = lang === "fr" ? "\u00a0:" : ":";
  return [
    `${t.quote.tracks[quote.track.id].name}${colon} ${price(quote.track.price[currency])}`,
    ...quote.addons.map(
      (addon) => `${t.quote.addons[addon.id].name}${colon} ${price(addon.price[currency])}${addon.monthly ? t.quote.perMonth : ""}`,
    ),
    "",
    `${t.quote.window}${colon} ${fill(t.quote.days, { n: quote.track.days })}`,
    `${t.quote.total}${colon} ${quote.track.from ? `${t.quote.from} ` : ""}${price(quote.total)}`,
    t.quote.note,
  ].join("\n");
}
