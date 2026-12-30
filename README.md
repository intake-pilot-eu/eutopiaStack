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

## Versions

`main` is the portfolio version: a price estimator, with no forms, payments or contact details. `full-version` is an earlier
version with orders and a privacy policy draft. `3d-version` is the 3D site: the order panel is complete, but payments and calls
stop at a notice until their links are set.

## Links for payments and calls

`NEXT_PUBLIC_STRIPE_CHECKOUT_URL` and `NEXT_PUBLIC_CAL_URL` are read at build time (see `.env.example`). While they are empty,
nothing is sent and nothing is charged. A Stripe Payment Link has one fixed amount, so variable deposits need a checkout session
created on a server. The project brief typed into the order form is not stored anywhere yet.

## The 3D scene

One canvas sits behind the page and shows a small city on three layers: interface, logic and hosting. It is built from code in
`src/lib/scene/city.ts`, with no downloaded models. `src/lib/scene/views.ts` holds the camera position for each section. Sections
pick theirs with `data-view`, and `src/components/SceneLayer.tsx` pauses the scene while only solid sections are on the screen.
`src/components/HeroScene3D.tsx` moves the camera and draws. It lowers the glow and the sharpness on devices that can't keep up.
Devices without WebGL2, with little memory, on data saver or with reduced motion get the page without the scene (`data-lite`,
set in `src/app/layout.tsx`).

## Where things are

| Change | File |
| --- | --- |
| Prices, packages, delivery times | `src/lib/pricing.ts` |
| Any text, in all four languages | `src/lib/translations.ts` |
| Site address, contact email, call times | `src/lib/site-config.ts` |
| Colours for both themes | `src/app/globals.css` |
| Concept projects and their matching packages | `src/lib/projects.ts` |
| Project cards, floating parts, 3D inspector, interfaces | `src/components/ProjectCard3D.tsx`, `ProjectWidgets.tsx`, `ProjectInspector.tsx`, `WorkMockups.tsx` |
| Industry demos (starting figures: `docs/market-figures.md`) | `src/components/IndustryPicker.tsx`, `IndustryDemos.tsx` |
| Sample Live Build Room (demo only, no client data) | `src/components/LiveRoom.tsx` |

`/?lang=pl` (or `fr`, `de`, `en`) opens the site in that language.
