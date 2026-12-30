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

Earlier looks of the 3D site are kept on branches: `3d-poland-map` (map of Poland), `3d-photo-scenes` (full-screen photographs) and
`3d-warsaw-flight` (flight around the Palace of Culture).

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

## The guided tour

First-time visitors see an entry panel (`src/components/EntryGate.tsx`). The tour (`src/components/GuidedTourController.tsx`) scrolls
through four stages with captions, in 24 seconds or at the pace of the recording, and hands the page over at the end. `eutopia_tour_seen` in local storage keeps the
panel away on later visits, and the sound wave button in the menu bar plays the tour again. Links with a `#section` and visitors with
reduced motion go straight to the page.

- Sound: `src/lib/briefing-audio.ts` plays `public/audio/briefing-{lang}.mp3` where the file exists at build time, otherwise soft tones.
- Scripts for the recordings: `public/audio/VOICEOVER_SCRIPTS.md`. The captions are the same lines, in `src/lib/translations.ts`.
- Timing: `CUES` in `src/lib/tour.ts`. A recording stretches them to its length. To match the stages exactly, add the start of each of
  the four parts and the end, in seconds, for that language to `VOICE_CUES`.

## Where things are

| Change | File |
| --- | --- |
| Prices, packages, delivery times | `src/lib/pricing.ts` |
| Any text, in all four languages | `src/lib/translations.ts` |
| Site address, contact email, call times | `src/lib/site-config.ts` |
| Colours for both themes | `src/app/globals.css` |
| Sample Live Build Room (demo only, no client data) | `src/components/LiveRoom.tsx`, `SampleSite.tsx` |

`/?lang=pl` (or `fr`, `de`, `en`) opens the site in that language.
