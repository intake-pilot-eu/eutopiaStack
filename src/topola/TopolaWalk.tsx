"use client";

import { ArrowDown, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { LanguageSwitcher } from "@/components/Controls";
import { useLanguage } from "@/providers/LanguageProvider";
import { topolaCopy } from "./copy";
import { FLATS, SHOW_FLAT, type FlatStatus } from "./flats";
import type { TopolaScene } from "./scene";

const CHOOSE = 6;
const LIVING = 4;
const FLOORS = [4, 3, 2, 1];

/** Scroll position of the walk: whole numbers are stops. */
function progressOf(sections: (HTMLElement | null)[]) {
  for (let i = sections.length - 1; i >= 0; i--) {
    const box = sections[i]?.getBoundingClientRect();
    if (box && box.top <= 0) return Math.min(CHOOSE, i + Math.min(1, -box.top / box.height));
  }
  return 0;
}

export function TopolaWalk() {
  const { lang } = useLanguage();
  const copy = topolaCopy[lang];
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const scene = useRef<TopolaScene | null>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "still">("loading");
  const [stop, setStop] = useState(0);
  const [picked, setPicked] = useState(SHOW_FLAT);
  const flat = FLATS.find((item) => item.id === picked)!;

  useLayoutEffect(() => {
    const setMeta = () => {
      document.title = copy.title;
      document.querySelector('meta[name="description"]')?.setAttribute("content", copy.description);
    };
    setMeta();
    // Next.js writes its own title once hydration ends, so set ours again after that.
    const timer = setTimeout(setMeta, 300);
    return () => clearTimeout(timer);
  }, [copy]);

  useEffect(() => {
    let gone = false;
    let made: TopolaScene | null = null;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const holder = stage.current!;

    const update = () => {
      const k = progressOf(sections.current);
      made?.setProgress(k);
      setStop(Math.round(k));
      if (bar.current) bar.current.style.transform = `scaleX(${k / CHOOSE})`;
    };
    const measure = () => {
      const w = holder.clientWidth;
      const h = holder.clientHeight;
      const box = panel.current?.getBoundingClientRect();
      if (box) {
        const beside = w >= 900;
        made?.setCover(beside ? (box.width + 48) / w : 0, beside ? 0 : Math.min(0.62, (box.height + 12) / h));
      }
      made?.resize(w, h);
      update();
    };
    const sizes = new ResizeObserver(measure);
    const seen = new IntersectionObserver(([entry]) => made?.setRunning(entry.isIntersecting && !document.hidden));
    const onVisibility = () => made?.setRunning(!document.hidden && holder.getBoundingClientRect().bottom > 0);
    const onLost = (event: Event) => {
      event.preventDefault();
      made?.setRunning(false);
      setState("still");
    };
    const node = canvas.current!;

    update();
    addEventListener("scroll", update, { passive: true });
    import("./scene")
      .then(({ createScene }) =>
        createScene(node, { still: still.matches, phone: Math.min(screen.width, screen.height) < 700 }),
      )
      .then((next) => {
        if (gone) return next.dispose();
        made = scene.current = next;
        measure();
        next.setProgress(progressOf(sections.current), true);
        sizes.observe(holder);
        if (panel.current) sizes.observe(panel.current);
        seen.observe(holder);
        document.addEventListener("visibilitychange", onVisibility);
        node.addEventListener("webglcontextlost", onLost);
        // Two frames, so that the first picture is on screen before the photo fades out.
        requestAnimationFrame(() => requestAnimationFrame(() => !gone && setState("ready")));
      })
      .catch(() => !gone && setState("still"));

    return () => {
      gone = true;
      removeEventListener("scroll", update);
      document.removeEventListener("visibilitychange", onVisibility);
      node.removeEventListener("webglcontextlost", onLost);
      sizes.disconnect();
      seen.disconnect();
      made?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => scene.current?.setPicked(picked), [picked, state]);

  const goTo = (index: number) => sections.current[index]?.scrollIntoView();
  const pickOnHouse = (event: MouseEvent) => {
    if (panel.current?.contains(event.target as Node)) return;
    const box = stage.current!.getBoundingClientRect();
    const id = scene.current?.pick(event.clientX - box.left, event.clientY - box.top);
    if (id) setPicked(id);
  };

  const swatch: Record<FlatStatus, string> = { free: "bg-[#ffd84a]", reserved: "bg-[#dba08a]", sold: "bg-[#5d6a72]" };

  return (
    <div data-theme="light" className="bg-[#14252e] text-white">
      <a
        href="#choose"
        className="fixed left-4 top-3 z-50 -translate-y-24 rounded-md bg-[#ffd84a] px-4 py-2 font-semibold text-[#14252e] focus:translate-y-0"
      >
        {copy.skip}
      </a>
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-3 p-3 md:p-5">
        <Link
          href="/#work"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-3.5 font-semibold text-[#14252e] hover:bg-[#ffd84a]"
        >
          <ArrowLeft className="size-[18px]" aria-hidden="true" />
          <span className="max-[420px]:sr-only">{copy.back}</span>
        </Link>
        <div className="flex items-center gap-2 rounded-lg bg-white pl-3.5 text-[#14252e]">
          <p className="text-sm font-semibold max-sm:hidden">{copy.concept}</p>
          <LanguageSwitcher className="border-transparent!" />
        </div>
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1">
          <span ref={bar} className="block h-full origin-left scale-x-0 bg-[#ffd84a]" />
        </span>
      </header>

      <main>
        <div className="relative">
          <div ref={stage} aria-hidden="true" className="sticky top-0 h-screen overflow-hidden bg-[#b9cbd6]">
            <picture>
              <source media="(max-aspect-ratio: 17/20)" srcSet={`/topola/stop-${state === "still" ? stop : 0}-tall.webp`} />
              <img src={`/topola/stop-${state === "still" ? stop : 0}.webp`} alt="" className="absolute inset-0 size-full object-cover" />
            </picture>
            <canvas
              ref={canvas}
              className={`absolute inset-0 size-full transition-opacity duration-700 ${state === "ready" ? "opacity-100" : "opacity-0"}`}
            />
          </div>

          {/* The sections scroll over the picture, which stays in place behind them. */}
          <div className="relative z-10 -mt-[100vh]">
            {copy.stops.map((item, i) => (
              <section
                key={i}
                ref={(node) => {
                  sections.current[i] = node;
                }}
                className="h-[190vh] scroll-mt-[-88px]"
              >
                <div className="sticky top-0 flex h-svh items-end p-3 pb-6 md:p-10">
                  <div className={i === 0 ? "w-full" : "max-w-[27rem] rounded-lg bg-[#14252e] p-5 md:p-7"}>
                    {i === 0 ? (
                      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
                        <h1 className="whitespace-nowrap text-[clamp(4.4rem,13vw,13rem)] font-bold leading-[0.8] tracking-[-0.055em] [font-stretch:112%]">{item.title}</h1>
                        <div className="max-w-[25rem] rounded-lg bg-[#14252e] p-5 md:mb-1">
                          <p className="mb-1.5 text-sm font-semibold text-[#ffd84a] sm:hidden">{copy.concept}</p>
                          <p className="text-lg leading-snug">{item.text}</p>
                          <p role="status" className="mt-3 flex items-center gap-2 font-semibold text-[#ffd84a]">
                            <ArrowDown className="size-[18px] shrink-0" aria-hidden="true" />
                            {state === "loading" ? copy.loading : copy.scroll}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h2 className="title text-[clamp(1.7rem,3vw,2.5rem)]">{item.title}</h2>
                        <p className="mt-3 text-[1.0625rem] leading-relaxed text-[#d5dfe4]">{item.text}</p>
                      </>
                    )}
                  </div>
                </div>
              </section>
            ))}

            <section
              id="choose"
              ref={(node) => {
                sections.current[CHOOSE] = node;
              }}
              onClick={pickOnHouse}
              className="h-[130vh] scroll-mt-[-88px]"
            >
              <div className="sticky top-0 flex h-svh items-end justify-end p-2 min-[900px]:p-6">
                <div ref={panel} className="w-full cursor-auto rounded-lg bg-[#14252e] p-4 min-[900px]:max-w-[25rem] min-[900px]:p-7 [@media(max-height:740px)]:p-4!">
                  <h2 className="title text-2xl min-[900px]:text-[2.1rem] [@media(max-height:740px)]:text-xl!">{copy.choose}</h2>
                  <p className="mt-1.5 text-[0.9375rem] leading-snug text-[#d5dfe4] max-[420px]:sr-only [@media(max-height:740px)]:sr-only">{copy.chooseHint}</p>
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {(["free", "reserved", "sold"] as const).map((key) => (
                      <li key={key} className="flex items-center gap-2">
                        <span className={`size-3 rounded-[2px] ${swatch[key]}`} />
                        {copy.status[key]}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 grid grid-cols-4 gap-1.5 min-[900px]:mt-5 min-[900px]:gap-2 [@media(max-height:740px)]:mt-3! [@media(max-height:740px)]:gap-1.5!">
                    {FLOORS.flatMap((floor) =>
                      FLATS.filter((item) => item.floor === floor).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={item.id === picked}
                          aria-label={`${copy.flat} ${item.id}, ${copy.status[item.status]}`}
                          onClick={() => setPicked(item.id)}
                          className={`min-h-11 rounded-md font-bold tabular-nums outline-offset-2 outline-white aria-pressed:outline-2 ${
                            item.status === "sold" ? "bg-[#34454f] text-[#c3ced4]" : `${swatch[item.status]} text-[#14252e]`
                          }`}
                        >
                          {item.id}
                        </button>
                      )),
                    )}
                  </div>
                  <dl aria-live="polite" className="mt-3 grid grid-cols-4 gap-x-1.5 border-t border-[#465963] pt-3 min-[900px]:mt-5 min-[900px]:gap-x-2 min-[900px]:pt-4 [@media(max-height:740px)]:mt-3! [@media(max-height:740px)]:pt-2!">
                    {[
                      [copy.flat, flat.id],
                      [copy.floor, flat.floor],
                      [copy.rooms, flat.rooms],
                      [copy.area, `${flat.area} m²`],
                    ].map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <dt className="truncate text-[0.8125rem] text-[#b8c5cc]">{label}</dt>
                        <dd className="text-lg font-bold tabular-nums">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <button
                    type="button"
                    onClick={() => goTo(LIVING)}
                    className="mt-3 min-h-11 w-full rounded-md border border-[#7b8d97] px-4 font-semibold hover:border-white hover:bg-white hover:text-[#14252e] min-[900px]:mt-5"
                  >
                    {copy.inside}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>

        <section className="relative z-20 bg-[#f4ede0] py-20 text-[#14252e] md:py-32">
          <div className="shell">
            <div className="grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-16">
              <h2 className="display text-[clamp(2.3rem,5vw,4.2rem)]">{copy.about.title}</h2>
              <p className="text-lg md:pt-2 md:text-xl md:leading-relaxed">{copy.about.text}</p>
            </div>
            <ul className="mt-14 grid gap-x-10 gap-y-9 md:mt-20 md:grid-cols-3">
              {copy.about.points.map((point) => (
                <li key={point.title} className="border-t-2 border-[#a84f38] pt-5">
                  <h3 className="title text-xl">{point.title}</h3>
                  <p className="mt-2.5 text-[#40525c]">{point.text}</p>
                </li>
              ))}
            </ul>
            <div className="mt-14 flex flex-wrap gap-3">
              <Link href="/#quote" className="inline-flex min-h-12 items-center rounded-lg bg-[#14252e] px-6 font-semibold text-white hover:bg-[#a84f38]">
                {copy.about.estimate}
              </Link>
              <Link href="/#work" className="inline-flex min-h-12 items-center rounded-lg border border-[#14252e] px-6 font-semibold hover:bg-[#14252e] hover:text-white">
                {copy.about.work}
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
