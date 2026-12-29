"use client";

import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowDown, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Slot } from "@/lib/scene/block-scene";
import type { Shape } from "@/lib/scene/shapes";
import { useLanguage } from "@/providers/LanguageProvider";
import { LinkButton } from "./Button";
import { Magnetic, MaskedWords, RollLabel } from "./kinetic";
import { StackVisual } from "./StackVisual";

const TICK_MS = 2600;
const BUILD_SECONDS = 2.8;
/** Screens of scrolling while the scene stays in place. */
const LENGTH = 6;
const PROJECTS = [
  { id: "topola", name: "Topola 9" },
  { id: "finops", name: "FinOps Flow" },
  { id: "dachowatt", name: "Dachowatt" },
] as const;
const LAYERS = ["interface", "logic", "hosting"] as const;

/** Background tint behind a picture. Blue unless listed. */
const TINTS: Partial<Record<Shape, string>> = { cross: "#10b981", bowl: "#c2543a", crane: "#d97706", stairs: "#10b981" };

/** 0 before `from`, 1 after `to`, and a straight line in between. */
const range = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));

function show(element: HTMLElement | null, opacity: number, shift = 0) {
  if (!element) return;
  element.style.opacity = String(opacity);
  element.style.visibility = opacity < 0.02 ? "hidden" : "visible";
  element.style.transform = shift ? `translate3d(0, ${shift}px, 0)` : "none";
}

/**
 * The opening of the page. Blocks fly in and build the logo, come apart into layers, and rebuild as
 * a screen that turns over to one project after another. Scrolling drives all of it. After that, the
 * same blocks build a picture beside every section title: see SectionHeader and `data-shape`.
 * With `data-lite` on <html>, the same text appears as a normal page and no 3D code is loaded.
 */
export function Journey() {
  const { t, lang } = useLanguage();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [project, setProject] = useState(0);
  const words = t.hero.ticker;

  const section = useRef<HTMLElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const wordmark = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const statement = useRef<HTMLDivElement>(null);
  const work = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const pausedRef = useRef(false);
  const screens = useRef<(() => void) | null>(null);
  const langRef = useRef(lang);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % words.length);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [paused, words.length]);

  useEffect(() => {
    langRef.current = lang;
    screens.current?.();
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    const host = canvas.current;
    if (!host || !section.current || root.dataset.lite !== undefined) return;

    let stop: (() => void) | undefined;
    let cancelled = false;

    import("@/lib/scene/block-scene")
      .then(({ createBlockScene }) => {
        if (cancelled) return;
        const small = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
        const scene = createBlockScene(host, { small });
        const slots = Array.from(document.querySelectorAll<HTMLElement>("[data-shape]"));
        /** The picture closest to the middle of the screen, or none while a section is being read. */
        const findSlot = () => {
          let best: Slot | undefined;
          let distance = Infinity;
          for (const element of slots) {
            const box = element.getBoundingClientRect();
            if (box.bottom < 0 || box.top > innerHeight) continue;
            const away = Math.abs(box.top + box.height / 2 - innerHeight / 2);
            if (away >= distance) continue;
            distance = away;
            best = { shape: element.dataset.shape as Shape, x: box.left + box.width / 2, y: box.top + box.height / 2, size: Math.min(box.width, box.height) };
          }
          return best;
        };
        const statementWords = Array.from(statement.current?.querySelectorAll<HTMLElement>("[data-word]") ?? []);

        scene.setTheme(root.dataset.theme ?? "dark");
        const theme = new MutationObserver(() => scene.setTheme(root.dataset.theme ?? "dark"));
        theme.observe(root, { attributeFilter: ["data-theme"] });

        let loadedLang = "";
        const loadScreens = () => {
          if (loadedLang === langRef.current) return;
          loadedLang = langRef.current;
          scene.setScreens(PROJECTS.map(({ id }) => `/scene/${id}-${loadedLang}.webp`));
        };

        let pointer: { x: number; y: number } | null = null;
        const onPointer = (event: PointerEvent) => {
          if (event.pointerType === "mouse") pointer = { x: (event.clientX / innerWidth) * 2 - 1, y: 1 - (event.clientY / innerHeight) * 2 };
        };
        const onLeave = () => (pointer = null);
        addEventListener("pointermove", onPointer, { passive: true });
        root.addEventListener("pointerleave", onLeave);

        let frame = 0;
        let last = performance.now();
        let build = 0;
        let smooth = -1;
        let shownProject = 0;
        let slow = 0;
        let sampled = 0;

        const tick = (now: number) => {
          frame = requestAnimationFrame(tick);
          const rect = section.current!.getBoundingClientRect();
          const height = layer.current!.clientHeight;
          const scrolled = -rect.top / height;
          const inJourney = scrolled < LENGTH + 0.5;
          const slot = inJourney ? undefined : findSlot();
          const visible = inJourney || Boolean(slot);
          canvas.current!.style.visibility = visible ? "visible" : "hidden";
          const delta = Math.min(0.05, (now - last) / 1000);

          // Screens where frames keep arriving late get a lower resolution.
          if (visible) {
            sampled++;
            if (now - last > 26) slow++;
            if (sampled === 50) {
              if (slow > 25) scene.lower();
              sampled = slow = 0;
            }
          }
          last = now;
          if (!visible) {
            smooth = scrolled;
            return;
          }

          // The scene follows the scroll with a little weight.
          smooth = smooth < 0 ? scrolled : smooth + (scrolled - smooth) * (1 - Math.exp(-delta * 9));
          const u = smooth;
          scene.resize(layer.current!.clientWidth, height);
          if (u > 1.2) loadScreens();

          if (inJourney) {
            build = Math.min(1, build + delta / BUILD_SECONDS);
            const flip = range(u, 3.05, 3.65) + range(u, 3.95, 4.55) + range(u, 4.85, 5.45);
            const explode = range(u, 0.15, 1);
            const points = scene.render(
              {
                build: u > 0.4 ? Math.max(build, range(u, 0.2, 0.5)) : build,
                explode,
                wall: range(u, 2, 2.95),
                flip,
                exit: range(u, 5.7, 6.5),
                side: 1 - 2 * range(u, 0.15, 1) ** 2 * (3 - 2 * range(u, 0.15, 1)),
                pointer,
                still: pausedRef.current,
              },
              delta,
            );

            const tint = Math.round(range(u, 2.15, 2.75) * (1 - range(u, 6.05, 6.45)) * 100);
            layer.current!.style.backgroundColor = tint ? `color-mix(in srgb, #1d4ed8 ${tint}%, var(--bg))` : "var(--bg)";
            show(wordmark.current, 1 - range(u, 0.15, 0.7), -range(u, 0, 0.8) * height * 0.35);
            show(intro.current, 1 - range(u, 0.12, 0.5), -range(u, 0, 0.5) * 90);
            show(statement.current, range(u, 0.6, 0.85) * (1 - range(u, 1.85, 2.1)), (1 - range(u, 0.6, 1)) * 50 - range(u, 1.85, 2.1) * 50);
            const read = range(u, 0.75, 1.6) * (statementWords.length + 4);
            statementWords.forEach((word, i) => (word.style.opacity = String(0.22 + 0.78 * range(read, i, i + 4))));
            show(work.current, range(u, 2.75, 3) * (1 - range(u, 5.6, 5.85)), (1 - range(u, 2.75, 3)) * 40);
            const labelOpacity = range(u, 0.85, 1.05) * (1 - range(u, 1.8, 2));
            labels.current.forEach((label, i) => {
              if (!label) return;
              label.style.opacity = String(labelOpacity);
              label.style.transform = `translate3d(${points[i].x + 14}px, ${points[i].y}px, 0) translateY(-50%)`;
            });
            const next = flip > 1.5 ? (flip > 2.5 ? 2 : 1) : 0;
            if (next !== shownProject) setProject((shownProject = next));
          } else if (slot) {
            build = 1;
            layer.current!.style.backgroundColor = `color-mix(in srgb, ${TINTS[slot.shape] ?? "#2563eb"} 15%, var(--bg))`;
            [wordmark, intro, statement, work].forEach((ref) => show(ref.current, 0));
            labels.current.forEach((label) => label && (label.style.opacity = "0"));
            scene.renderShape(slot, pointer, pausedRef.current, delta);
          }
        };

        const start = () => {
          cancelAnimationFrame(frame);
          last = performance.now();
          frame = requestAnimationFrame(tick);
        };
        const onVisibility = () => (document.hidden ? cancelAnimationFrame(frame) : start());
        document.addEventListener("visibilitychange", onVisibility);
        screens.current = () => loadedLang && loadScreens();
        start();

        stop = () => {
          cancelAnimationFrame(frame);
          theme.disconnect();
          removeEventListener("pointermove", onPointer);
          root.removeEventListener("pointerleave", onLeave);
          document.removeEventListener("visibilitychange", onVisibility);
          screens.current = null;
          scene.dispose();
        };
      })
      .catch(() => {
        // No 3D after all, so show the plain page.
        root.dataset.lite = "";
      });

    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  const active = PROJECTS[project];

  return (
    <>
      <div ref={layer} aria-hidden="true" className="journey-3d pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh overflow-hidden bg-bg lite:hidden">
        <div ref={wordmark} className="absolute inset-x-0 top-[24svh] text-center md:bottom-[-0.5svh] md:top-auto">
          <span className="wordmark block whitespace-nowrap">
            <MaskedWords text="EUTOPIA" onLoad delay={0.9} />
          </span>
        </div>
        <canvas ref={canvas} className="absolute inset-0 size-full" />
      </div>

      <section id="top" ref={section} className="journey relative z-10 -mt-[72px] h-[700svh] scroll-mt-0 lite:h-auto">
        <div className="sticky top-0 h-svh overflow-hidden lite:static lite:h-auto">
          {/* 1. Our name, and what we do */}
          <div
            ref={intro}
            className="absolute inset-0 flex flex-col justify-end pb-8 pt-[72px] md:justify-start md:pt-[clamp(96px,15svh,150px)] lite:static lite:pb-14 lite:pt-[112px]"
          >
            <div className="shell lite:grid lite:items-center lite:gap-12 lite:lg:grid-cols-[1.4fr_1fr]">
              <div className="md:max-w-[52%] lite:max-w-none">
                <h1 className="visible display text-[clamp(2.35rem,4.6vw,4.4rem)]">
                  <MaskedWords text={t.hero.headline} onLoad />
                </h1>

                <div className="title mt-4 flex items-center gap-3 text-[clamp(1.2rem,2.2vw,1.8rem)] md:mt-6">
                  <p className="sr-only">{`${t.hero.tickerLead} ${words.join(", ")}.`}</p>
                  <p aria-hidden="true" className="flex flex-wrap gap-x-[0.3em]">
                    <span>{t.hero.tickerLead}</span>
                    <span className="relative inline-grid h-[1.3em] overflow-hidden text-accent">
                      {/* The longest word holds the width, so nothing shifts between words. */}
                      {words.map((word) => (
                        <span key={word} className="invisible col-start-1 row-start-1 whitespace-nowrap">
                          {word}
                        </span>
                      ))}
                      <AnimatePresence initial={false}>
                        <m.span
                          key={words[index]}
                          className="col-start-1 row-start-1 whitespace-nowrap"
                          initial={{ y: "110%" }}
                          animate={{ y: "0%" }}
                          exit={{ y: "-110%" }}
                          transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
                        >
                          {words[index]}
                        </m.span>
                      </AnimatePresence>
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setPaused((value) => !value)}
                    aria-label={paused ? t.hero.play : t.hero.pause}
                    title={paused ? t.hero.play : t.hero.pause}
                    className="grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink motion-reduce:hidden"
                  >
                    {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
                  </button>
                </div>

                <p className="mt-5 hidden max-w-[54ch] text-[1.0625rem] text-muted md:block lite:block">{t.hero.sub}</p>

                <div className="mt-6 flex flex-wrap gap-3 md:mt-7">
                  <Magnetic>
                    <LinkButton href="#quote">
                      <RollLabel>{t.hero.ctaQuote}</RollLabel>
                      <ArrowRight className="size-[18px]" aria-hidden="true" />
                    </LinkButton>
                  </Magnetic>
                  <Magnetic className="hidden sm:block">
                    <LinkButton href="#work" variant="secondary">
                      <RollLabel>{t.hero.ctaWork}</RollLabel>
                      <ArrowDown className="size-[18px]" aria-hidden="true" />
                    </LinkButton>
                  </Magnetic>
                </div>
              </div>
              <div className="mx-auto hidden w-full max-w-[460px] lite:block lg:max-w-none">
                <StackVisual active={index} labels={t.hero.layers} />
              </div>
            </div>
          </div>

          {/* 2. The logo comes apart into the layers of a product */}
          <div ref={statement} className="invisible absolute inset-0 flex flex-col justify-end pb-12 md:justify-center md:pb-0 lite:visible lite:static lite:py-24">
            <div className="shell">
              <p className="title text-[clamp(1.45rem,2.9vw,2.6rem)] md:ml-auto md:max-w-[46%] lite:max-w-[30ch] lite:text-[clamp(1.75rem,4vw,3.25rem)]">
                {t.statement.split(" ").map((word, i) => (
                  <span key={i} data-word="">
                    {word}{" "}
                  </span>
                ))}
              </p>
            </div>
          </div>
          <div aria-hidden="true" className="journey-3d absolute inset-0 hidden md:block lite:hidden">
            {LAYERS.map((id, i) => (
              <span
                key={id}
                ref={(element) => {
                  labels.current[i] = element;
                }}
                className="absolute left-0 top-0 whitespace-nowrap font-semibold opacity-0"
              >
                {t.hero.layers[id]}
              </span>
            ))}
          </div>

          {/* 3. The blocks become a screen and show projects. All of them are listed under #work. */}
          <div ref={work} className="journey-3d invisible absolute inset-0 flex flex-col justify-end pb-12 text-white md:justify-center md:pb-0 lite:hidden">
            <div className="shell">
              <div className="md:max-w-[29%]">
                <p className="mb-3 inline-block rounded-md border border-white/60 px-2.5 py-0.5 text-sm font-semibold">{t.work.concept}</p>
                <p className="display text-[clamp(2.2rem,4.2vw,4rem)]">
                  <MaskedWords key={active.id} text={active.name} onLoad />
                </p>
                <p className="mt-3 min-h-[3.2em] text-lg leading-snug">{t.work.items[active.id].kind}</p>
                <a href="#work" className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4 outline-white hover:no-underline">
                  {t.hero.ctaWork}
                  <ArrowDown className="size-[18px]" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
