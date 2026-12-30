"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { formatPrice } from "@/lib/pricing";
import { CITIES, distanceFromWarsaw } from "@/lib/scene/geography";
import { presence, type Stop } from "@/lib/stage/director";
import { SCENE_IDS, type SceneId } from "@/lib/stage/scenes";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { useTheme } from "@/providers/ThemeProvider";
import type { StageFrame, StageWords } from "./CinematicStage";
import { KLINIKA } from "./WorkMockups";

const CinematicStage = dynamic(() => import("./CinematicStage").then((file) => file.CinematicStage), { ssr: false });

const LAYERS = ["interface", "logic", "hosting"] as const;
/** How close the pointer has to be to a city to open its tag, in pixels. */
const TAG_REACH = 64;

/** Shows the page without 3D when the stage can't load or run. */
class StageBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    document.documentElement.dataset.lite = "";
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The full-screen stage behind the page. Sections with `data-scene` name the scene they belong to, and
 * scrolling moves the stage from one to the next, see director.ts. The text of a scene stays in place and
 * fades with it. With `data-lite` on <html>, no 3D code is loaded and the sections show still pictures.
 */
export function StageLayer({ paused }: { paused: boolean }) {
  const { t, lang } = useLanguage();
  const { theme } = useTheme();
  const [stops, setStops] = useState<Stop[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const tags = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.lite !== undefined) return;
    const found = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"), (element) => ({
      id: element.dataset.scene as SceneId,
      element,
      panel: element.querySelector<HTMLElement>(":scope > .scene-panel"),
    }));
    setStops(found);
    root.dataset.stage = "";
    // Keyboard visitors who reach a scene that is not showing are taken to it.
    const onFocus = (event: FocusEvent) => {
      const section = (event.target as HTMLElement).closest<HTMLElement>("[data-scene]");
      const panel = section?.querySelector<HTMLElement>(":scope > .scene-panel");
      if (panel?.contains(event.target as Node) && panel.dataset.on === undefined) section!.scrollIntoView({ behavior: "instant" });
    };
    document.addEventListener("focusin", onFocus);
    return () => {
      delete root.dataset.stage;
      document.removeEventListener("focusin", onFocus);
    };
  }, []);

  /** What is written into each scene. */
  const words = useMemo<StageWords>(() => {
    const euro = (amount: number) => formatPrice(amount, "EUR", lang);
    const { finops, veloce } = t.mock;
    const clinic = KLINIKA[lang === "pl" ? "pl" : "en"];
    return {
      warsaw: { brand: "Eutopia Stack" },
      finance: {
        title: t.work.items.finops.industry,
        balance: euro(184260),
        incoming: `${finops.incoming}  +${euro(48000)}`,
        outgoing: `${finops.outgoing}  −${euro(29500)}`,
      },
      clinic: {
        title: t.work.items.klinika.industry,
        slot0: "08:30",
        slot1: "09:15",
        slot2: "11:00",
        booked: lang === "pl" || lang === "en" ? clinic.done : "",
      },
      shop: { title: t.work.items.veloce.industry, price: euro(149), product: veloce.product, sizes: "S   M   L   XL" },
      restaurant: {
        title: t.industries.food.name,
        dish0: t.industries.food.dishes[0],
        dish1: t.industries.food.dishes[1],
        dish2: t.industries.food.dishes[2],
      },
      solar: { title: t.industries.solar.short, system: "4 kW", label: t.industries.solar.system },
      process: Object.fromEntries(t.process.steps.map((step, i) => [`step${i}`, step.when])),
    };
  }, [t, lang]);

  const onFrame = useCallback(
    ({ cue, map, mapShows, pointer }: StageFrame) => {
      for (const { id, panel } of stops) {
        if (!panel) continue;
        // The first screen is there from the start, while the camera still comes down from the clouds.
        const scene = SCENE_IDS.indexOf(id);
        const shows = id === "warsaw" && SCENE_IDS[cue.from] === "clouds" ? 1 : presence(cue, scene);
        const text = shows.toFixed(3);
        if (panel.style.opacity !== text) {
          panel.style.opacity = text;
          panel.style.setProperty("--away", `${((1 - shows) * (scene === cue.from ? -1 : 1) * 28).toFixed(1)}px`);
        }
        if (shows > 0.5 !== (panel.dataset.on !== undefined)) {
          if (shows > 0.5) panel.dataset.on = "";
          else delete panel.dataset.on;
        }
      }

      const place = (element: HTMLElement | null, spot: { x: number; y: number } | undefined, opacity: number) => {
        if (!element) return;
        element.style.opacity = String(opacity);
        if (spot) element.style.transform = `translate3d(${spot.x}px, ${spot.y}px, 0)`;
      };
      labels.current.forEach((label, i) => place(label, map?.layers[i], map ? map.layerNames * mapShows : 0));

      // Names step aside where the text of the page begins, and the closest one to the pointer opens.
      const textEdge = innerWidth >= 768 ? innerWidth * 0.46 : Infinity;
      let open = -1;
      let closest = TAG_REACH;
      map?.cities.forEach(({ x, y }, i) => {
        if (!pointer || map.cityNames < 0.9 || x > textEdge) return;
        const away = Math.hypot(x - pointer.x, y - pointer.y);
        if (away < closest) [open, closest] = [i, away];
      });
      tags.current.forEach((tag, i) => {
        const spot = map?.cities[i];
        const fits = spot && spot.x < Math.min(textEdge, innerWidth - 70) && spot.x > 24;
        place(tag, spot, map && fits ? map.cityNames * mapShows : 0);
        if (tag) tag.dataset.open = String(i === open);
      });
    },
    [stops],
  );

  return (
    <div aria-hidden="true" className="scene-3d pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh overflow-hidden bg-bg lite:hidden">
      {stops.length > 0 && (
        <StageBoundary>
          <CinematicStage theme={theme} stops={stops} words={words} paused={paused} onFrame={onFrame} />
        </StageBoundary>
      )}
      {LAYERS.map((id, i) => (
        <span
          key={id}
          ref={(element) => {
            labels.current[i] = element;
          }}
          className="absolute left-0 top-0 opacity-0"
        >
          <span className="title block w-max -translate-x-1/2 -translate-y-1/2 text-base [text-shadow:0_0_14px_var(--bg),0_0_4px_var(--bg)] md:text-xl">
            {t.hero.layers[id]}
          </span>
        </span>
      ))}
      {CITIES.map(({ id, at }, i) => (
        <div
          key={id}
          ref={(element) => {
            tags.current[i] = element;
          }}
          className="group absolute left-0 top-0 opacity-0 data-[open=true]:z-10"
        >
          <div className="absolute left-3 top-1 w-max rounded-md px-2 py-0.5 text-[0.8125rem] font-semibold leading-snug transition-colors [text-shadow:0_0_10px_var(--bg),0_0_3px_var(--bg)] group-data-[open=true]:bg-bg group-data-[open=true]:px-3 group-data-[open=true]:py-2 group-data-[open=true]:ring-1 group-data-[open=true]:ring-accent">
            {t.map.cities[id]}
            <span className="hidden font-medium text-muted group-data-[open=true]:block">
              {i === 0 ? t.map.hq : fill(t.map.distance, { n: distanceFromWarsaw(id).toLocaleString(lang) })}
              <span className="block tabular-nums text-accent">{`${at[1].toFixed(2)}° N, ${at[0].toFixed(2)}° E`}</span>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
