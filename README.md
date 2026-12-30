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

## The stage

One canvas sits behind the page and shows one full-screen scene at a time. Scrolling moves the camera through a scene and then through
a cloud into the next. Links and the guided tour fly straight to theirs.

- `src/lib/stage/scenes.ts` lists the scenes: picture, camera path, colours, and where each word stands in the picture.
- Photographs are in `public/stage/`, with sources and licences in `SOURCES.md`. Each has a depth map, so the camera can move inside
  it and buildings or plants can cover the words. Large sharp screens load the 4K files, others 2K, phones a portrait crop.
- `photo.ts` draws a photograph with depth, `words.ts` the writing in it, `composite.ts` the clouds, shade and glow, and `director.ts`
  decides which scene shows.
- `PolandTechScene3D.ts` is the 3D map of Poland. It is built from code in `src/lib/scene/`, with no downloaded models. The outline comes
  from Natural Earth (public domain).
- A section picks its scene with `data-scene`. `src/components/Scene.tsx` holds the text of one screen, and `StageLayer.tsx` fades it
  with its scene and passes the words to the canvas.
- `CinematicStage.tsx` lowers the glow and the sharpness on devices that can't keep up.

The page is sent in a plain version with still pictures (`data-lite`). Devices without WebGL2 or scripts, with little memory, on data
saver or with reduced motion keep it. The script in `src/app/layout.tsx` decides.

## The guided tour

First-time visitors see an entry panel (`src/components/EntryGate.tsx`). The tour (`src/components/GuidedTourController.tsx`) moves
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
| Concept projects and their matching packages | `src/lib/projects.ts` |
| Scenes for each kind of business | `src/components/WorkScenes.tsx`, `src/lib/stage/scenes.ts` |
| 3D inspector and the interfaces in it | `src/components/ProjectInspector.tsx`, `WorkMockups.tsx` |
| Industry demos (starting figures: `docs/market-figures.md`) | `src/components/IndustryDemos.tsx` |
| Sample Live Build Room (demo only, no client data) | `src/components/LiveRoom.tsx` |

`/?lang=pl` (or `fr`, `de`, `en`) opens the site in that language.
