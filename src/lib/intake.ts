export type IntakeErrors = Partial<Record<"name" | "email" | "vat" | "brief", true>>;

export type Intake = { name: string; email: string; company: string; vat: string; brief: string };

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

/** Accepts a Polish NIP (checksum verified) or an EU VAT number with its country prefix. */
export function isTaxId(value: string) {
  const id = value.replace(/[\s.-]/g, "").toUpperCase();
  const nip = id.replace(/^PL/, "");
  if (/^\d{10}$/.test(nip)) {
    const weights = [6, 5, 7, 2, 3, 4, 5, 6, 7];
    const sum = weights.reduce((acc, w, i) => acc + w * Number(nip[i]), 0);
    return sum % 11 === Number(nip[9]);
  }
  return !id.startsWith("PL") && /^[A-Z]{2}[A-Z0-9+*]{2,12}$/.test(id) && /\d/.test(id);
}

export function validateIntake(intake: Intake): IntakeErrors {
  const errors: IntakeErrors = {};
  if (intake.name.trim().length < 2) errors.name = true;
  if (!isEmail(intake.email)) errors.email = true;
  if (intake.vat.trim() && !isTaxId(intake.vat)) errors.vat = true;
  if (intake.brief.trim().length < 10) errors.brief = true;
  return errors;
}

/** Posts to Netlify Forms. The form names and fields are declared in public/__forms.html. */
export async function submitForm(form: "sprint-order" | "architecture-call", data: Record<string, string>) {
  const response = await fetch("/__forms.html", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ "form-name": form, ...data }).toString(),
    keepalive: true,
  });
  if (!response.ok) throw new Error(`Form submission failed with status ${response.status}`);
}

export function mailto(to: string, subject: string, body: string) {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
