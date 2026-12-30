# Eutopia Stack website

Agency website for Eutopia Stack, a digital product and web engineering studio in Warsaw.

Next.js (App Router, static export), TypeScript, Tailwind CSS, Framer Motion, Three.js with React Three Fiber and drei, Lucide.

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
stop at a notice until their links are set. `3d-photo-scenes` keeps the earlier 3D site with photographic scenes and project concepts.

## Links for payments and calls

`NEXT_PUBLIC_STRIPE_CHECKOUT_URL` and `NEXT_PUBLIC_CAL_URL` are read at build time (see `.env.example`). While they are empty,
nothing is sent and nothing is charged. A Stripe Payment Link has one fixed amount, so variable deposits need a checkout session
created on a server. The project brief typed into the order form is not stored anywhere yet.

## The flight over Warsaw

One canvas sits behind the page. It shows Warsaw around the Palace of Culture and Science, and scrolling flies the camera through it:

| Page | Camera |
| --- | --- |
| 0–25%, hero | Low view, looking up at the needle |
| 25–55%, capabilities | A 120° orbit, with rings and beams over the streets. Each card lights a part of the tower |
| 55–80%, sprint process | The climb over the city, while a route of light reaches one marker for each step |
| 80–100%, quote builder and footer | A calm, hazy view |

The positions of the sections on the page set these marks, so camera and text agree on every screen.

- `src/lib/scene/flight.ts` holds the camera path for wide and tall screens.
- `palace.ts` and `city.ts` build the Palace, the landmarks and the street blocks from code, with `kit.ts` as their toolbox. One unit
  is ten metres. There are no downloaded models. Heights follow the real buildings, distances are shortened.
- `materials.ts` draws windows, floodlights, traffic and light effects on the graphics card. The clock shows the time in Warsaw.
- `warsaw.ts` puts it all together. `LOOKS` has the colours for night and day.
- `src/components/WarsawPalaceScene3D.tsx` is the canvas. It lowers the glow and the sharpness on devices that can't keep up.
- `ScrollHud.tsx` shows the progress and the height of the camera.

The page is sent in a plain version with a still picture from `public/scene/` (`data-lite`). Devices without WebGL2 or scripts, with
little memory, on data saver or with reduced motion keep it. The script in `src/app/layout.tsx` decides.

## The guided tour

First-time visitors see an entry panel (`src/components/EntryGate.tsx`). The tour (`src/components/GuidedTourController.tsx`) moves
through the hero, the capabilities, the sprint process and the quote builder with captions, in 24 seconds or at the pace of the recording,
and hands the page over at the end. `eutopia_tour_seen` in local storage keeps the panel away on later visits, and the sound wave button in the menu bar plays the tour again. Links with a `#section` and visitors with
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
| Camera path | `src/lib/scene/flight.ts` |

`/?lang=pl` (or `fr`, `de`, `en`) opens the site in that language.
