"use client";

import { CalendarCheck } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { isEmail, mailto, submitForm, type Intake } from "@/lib/intake";
import { orderText } from "@/lib/order";
import { formatDay, type Currency, type Quote } from "@/lib/pricing";
import { CALL_TIMES, CAL_URL, CONTACT_EMAIL, HOLIDAYS } from "@/lib/site-config";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { Button, LinkButton } from "./Button";
import { Dialog } from "./Dialog";
import { FailedMessage, SentMessage, type SendStatus } from "./SendResult";

type CallModalProps = { open: boolean; onClose: () => void; quote: Quote; currency: Currency; intake: Intake };

function nextWorkingDays(count: number) {
  const days: Date[] = [];
  const day = new Date();
  day.setHours(12, 0, 0, 0);
  while (days.length < count) {
    day.setDate(day.getDate() + 1);
    const key = `${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    if (day.getDay() !== 0 && day.getDay() !== 6 && !HOLIDAYS.includes(key)) days.push(new Date(day));
  }
  return days;
}

const CHOICE =
  "min-h-11 rounded-lg border border-line px-2 text-[0.9375rem] font-semibold tabular-nums transition-colors hover:border-field aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent";

export function CallModal({ open, onClose, quote, currency, intake }: CallModalProps) {
  const { t, lang } = useLanguage();
  const days = useMemo(() => (open ? nextWorkingDays(6) : []), [open]);
  const [day, setDay] = useState<number | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [status, setStatus] = useState<SendStatus>("idle");

  useEffect(() => {
    if (!open) return;
    setName(intake.name);
    setEmail(intake.email);
    setDay(null);
    setTime(null);
    setShowErrors(false);
    setStatus("idle");
    // Starts fresh each time the modal opens. Typing happens behind it, never while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const slot = day !== null && time && days[day] ? `${formatDay(days[day], lang, "long")}, ${time}` : null;
  const nameOk = name.trim().length >= 2;
  const emailOk = isEmail(email);
  const ready = Boolean(slot) && nameOk && emailOk;
  const order = orderText(quote, currency, lang);

  const calUrl = () => {
    const url = new URL(CAL_URL);
    url.searchParams.set("name", name.trim());
    url.searchParams.set("email", email.trim());
    url.searchParams.set("notes", [slot && fill(t.call.summary, { slot }), intake.brief.trim(), order].filter(Boolean).join("\n\n"));
    return url.toString();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setShowErrors(true);
    if (!ready || !slot) return;
    setStatus("sending");
    try {
      await submitForm("architecture-call", { name, email, slot, brief: intake.brief, order, language: lang });
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  const input = (id: "name" | "email", value: string, onChange: (value: string) => void, ok: boolean) => (
    <div>
      <label htmlFor={`call-${id}`} className="text-[0.9375rem] font-medium">
        {t.quote.fields[id]}
      </label>
      <input
        id={`call-${id}`}
        type={id === "email" ? "email" : "text"}
        autoComplete={id}
        value={value}
        maxLength={160}
        aria-invalid={showErrors && !ok ? true : undefined}
        aria-describedby={showErrors && !ok ? `call-${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 block w-full rounded-lg border border-field bg-bg px-3 py-2 text-base aria-invalid:border-danger"
      />
      {showErrors && !ok && (
        <p id={`call-${id}-error`} className="mt-1 text-sm font-medium leading-snug text-danger">
          {t.quote.errors[id]}
        </p>
      )}
    </div>
  );

  return (
    <Dialog open={open} onClose={onClose} title={t.call.title} intro={t.call.intro} closeLabel={t.checkout.close}>
      {status === "sent" && slot ? (
        <SentMessage title={t.call.sentTitle} body={fill(t.call.sent, { slot, email: email.trim() })} />
      ) : (
        <form noValidate onSubmit={submit}>
          <div role="group" aria-labelledby="call-day">
            <p id="call-day" className="font-semibold">
              {t.call.day}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {days.map((date, i) => (
                <button key={date.toISOString()} type="button" aria-pressed={day === i} onClick={() => setDay(i)} className={CHOICE}>
                  {formatDay(date, lang, "short")}
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-labelledby="call-time" className="mt-5">
            <p id="call-time" className="font-semibold">
              {t.call.time}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {CALL_TIMES.map((option) => (
                <button key={option} type="button" aria-pressed={time === option} onClick={() => setTime(option)} className={CHOICE}>
                  {option}
                </button>
              ))}
            </div>
          </div>

          <p
            aria-live="polite"
            className={`mt-5 flex items-center gap-3 rounded-lg bg-surface px-4 py-3 leading-snug ${showErrors && !slot ? "text-danger" : ""}`}
          >
            <CalendarCheck className={`size-5 shrink-0 ${slot ? "text-ok" : "text-muted"}`} aria-hidden="true" />
            {slot ? fill(t.call.summary, { slot }) : t.call.choose}
          </p>

          <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
            {input("name", name, setName, nameOk)}
            {input("email", email, setEmail, emailOk)}
          </div>

          <div className="mt-6">
            {CAL_URL && ready ? (
              <LinkButton href={calUrl()} target="_blank" rel="noopener noreferrer" className="w-full">
                {t.call.confirm}
              </LinkButton>
            ) : (
              <Button type="submit" disabled={status === "sending"} className="w-full">
                {status === "sending" ? t.checkout.sending : CAL_URL ? t.call.confirm : t.call.send}
              </Button>
            )}
            <p className="mt-3 text-sm leading-snug text-muted">{CAL_URL ? t.call.confirmNote : t.call.sendNote}</p>
            {status === "failed" && slot && (
              <FailedMessage
                body={t.call.failed}
                action={t.call.email}
                href={mailto(CONTACT_EMAIL, t.call.title, `${name.trim()}, ${email.trim()}\n${fill(t.call.summary, { slot })}\n\n${intake.brief}\n\n${order}`)}
              />
            )}
          </div>
        </form>
      )}
    </Dialog>
  );
}
