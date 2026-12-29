"use client";

import { CreditCard, ReceiptText } from "lucide-react";
import { useEffect, useState } from "react";
import { mailto, submitForm, type Intake } from "@/lib/intake";
import { intakeText, orderText } from "@/lib/order";
import { formatPrice, orderReference, type Currency, type Quote } from "@/lib/pricing";
import { CONTACT_EMAIL, STRIPE_CHECKOUT_URL } from "@/lib/site-config";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button, LinkButton } from "./Button";
import { Dialog } from "./Dialog";
import { FailedMessage, SentMessage, type SendStatus } from "./SendResult";

type CheckoutModalProps = { open: boolean; onClose: () => void; quote: Quote; currency: Currency; intake: Intake };

/** Adds the parameters that Stripe Payment Links accept, so the payment can be matched to the order. */
function stripeUrl(email: string, reference: string) {
  const url = new URL(STRIPE_CHECKOUT_URL);
  url.searchParams.set("prefilled_email", email);
  url.searchParams.set("client_reference_id", reference);
  return url.toString();
}

export function CheckoutModal({ open, onClose, quote, currency, intake }: CheckoutModalProps) {
  const { t, lang } = useLanguage();
  const [status, setStatus] = useState<SendStatus>("idle");
  const price = (amount: number) => formatPrice(amount, currency, lang);
  const reference = orderReference(quote, currency);
  const email = intake.email.trim();

  useEffect(() => {
    if (open) setStatus("idle");
  }, [open]);

  const payload = { ...intake, reference, order: orderText(quote, currency, lang), language: lang };

  const send = async () => {
    setStatus("sending");
    try {
      await submitForm("sprint-order", payload);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  // The brief travels by form while the visitor moves on to Stripe. The order reference links the two.
  const sendInBackground = () => {
    submitForm("sprint-order", payload).catch(() => {});
  };

  const invoiceName = [intake.company.trim(), intake.vat.trim().toUpperCase()].filter(Boolean).join(", ");

  return (
    <Dialog open={open} onClose={onClose} title={t.checkout.title} intro={t.checkout.intro} closeLabel={t.checkout.close}>
      {status === "sent" ? (
        <SentMessage title={t.checkout.sentTitle} body={fill(t.checkout.sent, { email })} />
      ) : (
        <>
          <table className="w-full text-[0.9375rem] leading-snug">
            <caption className="sr-only">{t.checkout.title}</caption>
            <tbody>
              <tr className="font-semibold">
                <th scope="row" className="py-2 pr-4 text-left font-semibold">
                  {t.quote.tracks[quote.track.id].name}
                </th>
                <td className="whitespace-nowrap py-2 text-right tabular-nums">{price(quote.track.price[currency])}</td>
              </tr>
              {quote.oneOff.map((addon) => (
                <tr key={addon.id} className="border-t border-line">
                  <th scope="row" className="py-2 pr-4 text-left font-normal">
                    {t.quote.addons[addon.id].name}
                  </th>
                  <td className="whitespace-nowrap py-2 text-right tabular-nums">{price(addon.price[currency])}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-ink">
                <th scope="row" className="py-2 pr-4 text-left font-normal">
                  {t.quote.total}
                </th>
                <td className="whitespace-nowrap py-2 text-right font-semibold tabular-nums">
                  {quote.track.from && `${t.quote.from} `}
                  {price(quote.total)}
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-1 pr-4 text-left font-normal">
                  {t.checkout.balance}
                </th>
                <td className="whitespace-nowrap py-1 text-right tabular-nums">{price(quote.balance)}</td>
              </tr>
              <tr>
                <th scope="row" className="py-2 pr-4 text-left text-base font-semibold">
                  {t.quote.deposit}
                </th>
                <td className="title whitespace-nowrap py-2 text-right text-3xl tabular-nums text-accent">{price(quote.deposit)}</td>
              </tr>
            </tbody>
          </table>
          <p className="text-sm leading-snug text-muted">
            {quote.monthly > 0 && `${fill(t.quote.retainerNote, { price: price(quote.monthly) + t.quote.perMonth })} `}
            {t.quote.net}
          </p>

          <div className="mt-5 grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 font-semibold">
                <ReceiptText className="size-[18px] text-ok" aria-hidden="true" />
                {t.checkout.invoiceTitle}
              </h3>
              <p className="mt-1.5 break-words text-[0.9375rem] leading-snug text-muted">
                {invoiceName ? fill(t.checkout.invoiceWith, { company: invoiceName }) : t.checkout.invoiceWithout}
              </p>
              <button type="button" onClick={onClose} className="mt-1.5 text-[0.9375rem] font-semibold text-accent underline underline-offset-4">
                {t.checkout.edit}
              </button>
            </div>
            <div>
              <h3 className="flex items-center gap-2 font-semibold">
                <CreditCard className="size-[18px] text-ok" aria-hidden="true" />
                {t.checkout.methods}
              </h3>
              <ul className="mt-2 flex flex-wrap gap-2 text-sm font-semibold">
                {[t.checkout.card, "Przelewy24", ...(currency === "PLN" ? ["BLIK"] : [])].map((method) => (
                  <li key={method} className="rounded-md border border-line bg-surface px-2.5 py-1">
                    {method}
                  </li>
                ))}
              </ul>
              {currency !== "PLN" && <p className="mt-2 text-sm leading-snug text-muted">{t.checkout.blikNote}</p>}
            </div>
          </div>

          <div className="mt-6">
            {STRIPE_CHECKOUT_URL ? (
              <>
                <LinkButton href={stripeUrl(email, reference)} onClick={sendInBackground} className="w-full">
                  {t.checkout.pay}
                </LinkButton>
                <p className="mt-3 text-sm leading-snug text-muted">{fill(t.checkout.payNote, { price: price(quote.deposit) })}</p>
              </>
            ) : (
              <>
                <Button onClick={send} disabled={status === "sending"} className="w-full">
                  {status === "sending" ? t.checkout.sending : t.checkout.send}
                </Button>
                <p className="mt-3 text-sm leading-snug text-muted">{fill(t.checkout.sendNote, { price: price(quote.deposit) })}</p>
              </>
            )}
            {status === "failed" && (
              <FailedMessage
                body={t.checkout.failed}
                action={t.checkout.email}
                href={mailto(CONTACT_EMAIL, `Eutopia Stack: ${reference}`, `${intakeText(intake, lang)}\n\n${payload.order}`)}
              />
            )}
            <p className="mt-3 break-all text-sm text-muted">
              {t.checkout.reference}: {reference}
            </p>
          </div>
        </>
      )}
    </Dialog>
  );
}
