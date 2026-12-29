# Eutopia Stack website

Agency website for Eutopia Stack, a digital product and web engineering studio in Warsaw.

Next.js (App Router, static export), TypeScript, Tailwind CSS, Framer Motion, Lucide.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build      # writes the static site to out/
```

## Deploy on Netlify

1. In Netlify, import this repository. `netlify.toml` already holds the build settings.
2. Under **Forms**, select **Enable form detection**, then redeploy. Orders and call requests arrive there. Add an email notification so none is missed.
3. Set the environment variables below and redeploy. They are read at build time.

| Variable | Purpose | While empty |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Address used in metadata and the sitemap | `https://eutopiastack.pl` |
| `NEXT_PUBLIC_STRIPE_CHECKOUT_URL` | Stripe Payment Link for the deposit | The modal sends you the order and promises a payment link by email |
| `NEXT_PUBLIC_CAL_URL` | Cal.com event for the 15-minute call | The modal sends you the requested time |

**Stripe amounts.** One fixed-price Payment Link charges the same amount for every order, while the deposit depends on the
chosen package, extras and currency. Use a link where the customer enters the amount (the modal states it), or replace the link
with Checkout Sessions created on a server.

## Where things are

| Change | File |
| --- | --- |
| Prices, packages, delivery times | `src/lib/pricing.ts` |
| Any text, in all four languages | `src/lib/translations.ts` |
| Links, email, call times, holidays | `src/lib/site-config.ts` |
| Company details that complete the privacy policy | `COMPANY` in `src/lib/site-config.ts` |
| Privacy policy text | `src/lib/privacy.ts` |
| Colours for both themes | `src/app/globals.css` |
| Case studies and their previews | `src/components/WorkShowcase.tsx`, `WorkMockups.tsx` |
| Form fields sent to Netlify | `public/__forms.html`, which must match `src/lib/intake.ts` |

`/?lang=pl` (or `fr`, `de`, `en`) opens the site in that language.
