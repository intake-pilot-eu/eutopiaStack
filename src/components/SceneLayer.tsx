"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Stop, ViewName } from "@/lib/scene/views";
import { useLanguage } from "@/providers/LanguageProvider";
import { useTheme } from "@/providers/ThemeProvider";
import type { LayerPoint } from "./HeroScene3D";

const HeroScene3D = dynamic(() => import("./HeroScene3D").then((file) => file.HeroScene3D), { ssr: false });

const LAYERS = ["interface", "logic", "hosting"] as const;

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
 * The 3D city behind the page. Sections with `data-view` are see-through and name the camera
 * position they want, see views.ts. The scene rests while only solid sections are on the screen.
 * With `data-lite` on <html>, no 3D code is loaded.
 */
export function SceneLayer({ paused }: { paused: boolean }) {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const [stops, setStops] = useState<Stop[]>([]);
  const [active, setActive] = useState(true);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const veil = useRef<HTMLDivElement>(null);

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

  const onFrame = useCallback((points: LayerPoint[], opacity: number, dim: number) => {
    labels.current.forEach((label, i) => {
      if (!label) return;
      label.style.opacity = String(opacity);
      label.style.transform = `translate3d(${points[i].x}px, ${points[i].y}px, 0) translate(-50%, -50%)`;
    });
    if (veil.current) veil.current.style.opacity = String(dim);
  }, []);

  return (
    <div aria-hidden="true" className="scene-3d pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh overflow-hidden bg-bg lite:hidden">
      {stops.length > 0 && (
        <SceneBoundary>
          <HeroScene3D theme={theme} active={active} stops={stops} paused={paused} onFrame={onFrame} />
        </SceneBoundary>
      )}
      <div ref={veil} className="absolute inset-0 bg-bg opacity-0" />
      {LAYERS.map((id, i) => (
        <span
          key={id}
          ref={(element) => {
            labels.current[i] = element;
          }}
          className="absolute left-0 top-0 whitespace-nowrap rounded-full border border-accent/60 bg-bg/85 px-3.5 py-1 text-sm font-semibold opacity-0 md:text-base"
        >
          {t.hero.layers[id]}
        </span>
      ))}
    </div>
  );
}
