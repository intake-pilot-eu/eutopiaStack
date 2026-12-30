"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { measureFlight } from "@/lib/scene/flight";
import { useLanguage } from "@/providers/LanguageProvider";
import { useTheme } from "@/providers/ThemeProvider";
import type { Marker } from "./WarsawPalaceScene3D";

const WarsawPalaceScene3D = dynamic(() => import("./WarsawPalaceScene3D").then((file) => file.WarsawPalaceScene3D), { ssr: false });

/** Shows the page with still pictures when the 3D scene can't load or run. */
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

/** The fixed layer behind the page: the 3D scene, or a still picture of it when `data-lite` is on <html>. */
export function SceneLayer({ paused }: { paused: boolean }) {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const [ready, setReady] = useState(false);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    measureFlight();
    // Sections change their height with the language, the window and opened answers.
    const observer = new ResizeObserver(measureFlight);
    observer.observe(document.body);
    addEventListener("resize", measureFlight);
    if (document.documentElement.dataset.lite === undefined) setReady(true);
    return () => {
      observer.disconnect();
      removeEventListener("resize", measureFlight);
    };
  }, []);

  const onMarkers = useCallback((markers: Marker[]) => {
    markers.forEach(({ x, y, shows }, i) => {
      const label = labels.current[i];
      if (!label) return;
      // Names near the edge would cover the elevation display.
      label.style.opacity = x < 40 || x > innerWidth - 80 ? "0" : shows.toFixed(2);
      label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
  }, []);

  return (
    <div aria-hidden="true" className="scene-layer pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh overflow-hidden bg-bg">
      {ready && (
        <SceneBoundary>
          <WarsawPalaceScene3D theme={theme} paused={paused} onMarkers={onMarkers} />
        </SceneBoundary>
      )}
      {t.process.steps.map((step, i) => (
        <span
          key={i}
          ref={(element) => {
            labels.current[i] = element;
          }}
          className="absolute left-0 top-0 opacity-0 lite:hidden"
        >
          <span className="scene-label title block w-max -translate-x-1/2 -translate-y-full text-sm md:text-base">{step.when}</span>
        </span>
      ))}
    </div>
  );
}
