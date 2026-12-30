import { formatPrice, orderReference, type Currency, type Quote } from "./pricing";
import { fill, translations, type Lang } from "./translations";

/** Plain-text order for the calendar notes. */
export function orderText(quote: Quote, currency: Currency, lang: Lang) {
  const t = translations[lang];
  const price = (amount: number) => formatPrice(amount, currency, lang);
  return [
    `${t.quote.tracks[quote.track.id].name}: ${price(quote.track.price[currency])}`,
    ...quote.addons.map(
      (addon) => `${t.quote.addons[addon.id].name}: ${price(addon.price[currency])}${addon.monthly ? t.quote.perMonth : ""}`,
    ),
    "",
    `${t.quote.window}: ${fill(t.quote.days, { n: quote.track.days })}`,
    `${t.quote.total}: ${quote.track.from ? `${t.quote.from} ` : ""}${price(quote.total)}`,
    `${t.quote.deposit}: ${price(quote.deposit)}`,
    `${t.checkout.reference}: ${orderReference(quote, currency)}`,
  ].join("\n");
}
