/**
 * Everything that changes between environments lives here.
 * Values come from NEXT_PUBLIC_* variables, which are read at build time.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://eutopiastack.netlify.app";

/** Stripe Payment Link. While empty, the checkout stops at a notice and nothing is sent. */
export const STRIPE_CHECKOUT_URL = process.env.NEXT_PUBLIC_STRIPE_CHECKOUT_URL || "";

/** Cal.com event link. While empty, the call window stops at a notice and nothing is sent. */
export const CAL_URL = process.env.NEXT_PUBLIC_CAL_URL || "";

export const CONTACT_EMAIL = "hello@eutopiastack.pl";

/** Start times offered in the call modal, in Warsaw time. */
export const CALL_TIMES = ["10:00", "11:30", "13:00", "14:30", "16:00"];

/** Polish public holidays with a fixed date (month-day). The call modal does not offer them. */
export const HOLIDAYS = ["01-01", "01-06", "05-01", "05-03", "08-15", "11-01", "11-11", "12-24", "12-25", "12-26"];
