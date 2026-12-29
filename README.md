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

`netlify.toml` holds the build settings. `NEXT_PUBLIC_SITE_URL` sets the address used in metadata and the sitemap. It is read at
build time and defaults to `https://eutopiastack.netlify.app`.

## Two versions

`main` is the portfolio version: a price estimator, with no forms, payments or contact details. The `full-version` branch
adds the contact email, order form, deposit checkout, call booking and a privacy policy draft.

## Where things are

| Change | File |
| --- | --- |
| Prices, packages, delivery times | `src/lib/pricing.ts` |
| Any text, in all four languages | `src/lib/translations.ts` |
| Site address | `src/lib/site-config.ts` |
| Colours for both themes | `src/app/globals.css` |
| Case studies and their previews | `src/components/WorkShowcase.tsx`, `WorkMockups.tsx`, `ConceptMockups.tsx` |
| "Pick your industry" demos (starting figures: `docs/market-figures.md`) | `src/components/IndustryPicker.tsx`, `IndustryDemos.tsx` |
| Sample Live Build Room (demo only, no client data) | `src/components/LiveRoom.tsx` |

`/?lang=pl` (or `fr`, `de`, `en`) opens the site in that language.
