"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CITIES, distanceFromWarsaw } from "@/lib/scene/geography";
import type { Stop, ViewName } from "@/lib/scene/views";
import { fill } from "@/lib/translations";
import { useLanguage } from "@/providers/LanguageProvider";
import { useTheme } from "@/providers/ThemeProvider";
import type { SceneLabels } from "./PolandTechScene3D";

const PolandTechScene3D = dynamic(() => import("./PolandTechScene3D").then((file) => file.PolandTechScene3D), { ssr: false });

const LAYERS = ["interface", "logic", "hosting"] as const;
/** How close the pointer has to be to a city to open its tag, in pixels. */
const REACH = 64;

/** Shows the page without 3D when the scene can't load or run. */
class SceneBoundary extends Component<{ children: ReactNode }> {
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
 * The 3D map of Poland behind the page. Sections with `data-view` are see-through and name the camera
 * position they want, see views.ts. The scene rests while only solid sections are on the screen.
 * With `data-lite` on <html>, no 3D code is loaded.
 */
export function SceneLayer({ paused }: { paused: boolean }) {
  const { t, lang } = useLanguage();
  const { theme } = useTheme();
  const [stops, setStops] = useState<Stop[]>([]);
  const [active, setActive] = useState(true);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const tags = useRef<(HTMLDivElement | null)[]>([]);
  const veil = useRef<HTMLDivElement>(null);
  const shades = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (document.documentElement.dataset.lite !== undefined) return;
    const found = Array.from(document.querySelectorAll<HTMLElement>("[data-view]"), (element) => ({
      name: element.dataset.view as ViewName,
      element,
    }));
    setStops(found);
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setActive(visible.size > 0);
    });
    found.forEach(({ element }) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const onFrame = useCallback((frame: SceneLabels) => {
    const place = (element: HTMLElement | null, { x, y }: { x: number; y: number }, opacity: number) => {
      if (!element) return;
      element.style.opacity = String(opacity);
      element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    labels.current.forEach((label, i) => place(label, frame.layers[i], frame.layerNames));

    // Names step aside where the text of the page begins, and the closest one to the pointer opens.
    const textEdge = innerWidth >= 768 ? innerWidth * 0.5 : -Infinity;
    let open = -1;
    let closest = REACH;
    frame.cities.forEach(({ x, y }, i) => {
      if (!frame.pointer || frame.cityNames < 0.9 || x < textEdge) return;
      const away = Math.hypot(x - frame.pointer.x, y - frame.pointer.y);
      if (away < closest) [open, closest] = [i, away];
    });
    tags.current.forEach((tag, i) => {
      const { x } = frame.cities[i];
      place(tag, frame.cities[i], x < textEdge || x > innerWidth - 40 || x < 40 ? 0 : frame.cityNames);
      if (tag) tag.dataset.open = String(i === open);
    });
    shades.current.forEach((shade, i) => {
      if (shade) shade.style.opacity = String(Math.max(0, i ? -frame.side : frame.side));
    });
    if (veil.current) veil.current.style.opacity = String(frame.dim);
  }, []);

  return (
    <div aria-hidden="true" className="scene-3d pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh overflow-hidden bg-bg lite:hidden">
      {stops.length > 0 && (
        <SceneBoundary>
          <PolandTechScene3D theme={theme} active={active} stops={stops} paused={paused} onFrame={onFrame} />
        </SceneBoundary>
      )}
      <div ref={veil} className="absolute inset-0 bg-bg opacity-0" />
      {/* Shade behind the text, on the left or on the right. */}
      {["bg-linear-to-r", "bg-linear-to-l"].map((direction, i) => (
        <div
          key={direction}
          ref={(element) => {
            shades.current[i] = element;
          }}
          className={`absolute inset-0 ${direction} from-bg/90 via-bg/60 via-35% to-transparent to-58% opacity-0`}
        />
      ))}
      {LAYERS.map((id, i) => (
        <span
          key={id}
          ref={(element) => {
            labels.current[i] = element;
          }}
          className="absolute left-0 top-0 opacity-0"
        >
          <span className="block w-max -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/60 bg-bg/85 px-3.5 py-1 text-sm font-semibold md:text-base">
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
          <div className="absolute left-3 top-1 w-max rounded-md bg-bg/70 px-2 py-0.5 text-[0.8125rem] font-semibold leading-snug transition-colors group-data-[open=true]:bg-bg group-data-[open=true]:px-3 group-data-[open=true]:py-2 group-data-[open=true]:ring-1 group-data-[open=true]:ring-accent">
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
