"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { SharePhoto } from "../lightbox";
import {
  Plus,
  Minus,
  Layers,
  Orbit,
  ArrowLeft,
  ArrowRight,
  Search,
  ChevronDown,
  ArrowUpRight,
  Maximize2,
} from "lucide-react";
import { matches } from "@/lib/data/search";
import type { Project } from "@/lib/data/projects";
import { readView, type View } from "@/lib/astronomy/tan";
import type { Viewer } from "@/features/atlas/adapter";

export default function Atlas({
  projects,
  demo,
  coverage,
  initial,
  suffix,
  preview = false,
}: {
  projects: Project[];
  demo: boolean;
  coverage: number;
  initial: string;
  suffix: string;
  preview?: boolean;
}) {
  const autoFit = useRef(true);
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<Viewer | null>(null);
  const fallback = demo ? "" : projects[0].slug;
  const [slug, setSlug] = useState(initial || fallback);
  const selected = projects.find((p) => p.slug === slug);

  const [opacity, fade] = useState(100),
    [refs, mark] = useState(true),
    [grid, gridOn] = useState(false),
    [edges, outline] = useState(demo);
  const [live, connect] = useState(true),
    [tiles, setTiles] = useState("Connecting to DSS2…"),
    [retry, restart] = useState(0);
  const [status, report] = useState("Starting viewer…"),
    [photo, loading] = useState("");
  const [view, read] = useState<View>(),
    [query, search] = useState(""),
    [open, expand] = useState(false);
  const [choices, choose] = useState<string[]>([]);
  const sheet = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  function dismiss() {
    expand(false);
    choose([]);
    trigger.current?.focus({ preventScroll: true });
  }
  function shareView() {
    const url = new URL(location.pathname, location.origin);
    if (selected) url.searchParams.set("project", selected.slug);
    if (view && !autoFit.current)
      for (const k of ["ra", "dec", "fov"] as const)
        url.searchParams.set(k, view[k].toFixed(5));
    if (opacity !== 100) url.searchParams.set("opacity", String(opacity));
    if (edges) url.searchParams.set("edges", "1");
    if (grid) url.searchParams.set("grid", "1");
    return url.href;
  }
  function updateLayer(name: string, value: string) {
    if (demo || preview) return;
    const url = new URL(location.href);
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
    history.replaceState(null, "", url);
  }
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reel = strip.current;
    const active = reel?.querySelector<HTMLButtonElement>(
      'button[aria-pressed="true"]',
    );
    if (reel && active && reel.scrollWidth > reel.clientWidth) {
      reel.scrollTo({
        left: active.offsetLeft - (reel.clientWidth - active.offsetWidth) / 2,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
  }, [slug]);
  useEffect(() => {
    if (!open) sheet.current?.scrollTo(0, 0);
  }, [open]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function select(p?: Project, push = true) {
    clearTimeout(timer.current);
    const url = new URL(location.href);
    if (push) {
      for (const k of ["ra", "dec", "fov", "project"])
        url.searchParams.delete(k);
      if (p) url.searchParams.set("project", p.slug);
      history.pushState(null, "", url);
    }
    setSlug(p?.slug ?? url.searchParams.get("project") ?? "");
    if (push) {
      if (open && !demo) trigger.current?.focus({ preventScroll: true });
      choose([]);
      expand(false);
    }
    const v = readView(url.searchParams);
    autoFit.current = !v;
    const sky = engine.current;
    if (sky) {
      sky.select(p);
      if (v) sky.setView(v);
      else sky.fit(p, push);
    }
  }
  const sync = useEffectEvent(() => {
    const params = new URLSearchParams(location.search);
    const slug = params.get("project") || fallback;
    if (!demo && !preview) {
      const amount = Number(params.get("opacity") || 100);
      fade(Number.isFinite(amount) ? Math.max(0, Math.min(100, amount)) : 100);
      outline(params.get("edges") === "1");
      gridOn(params.get("grid") === "1");
    }
    select(
      projects.find((p) => p.slug === slug),
      false,
    );
    engine.current?.settings(opacity / 100, edges, refs, grid);
  });
  const resize = useEffectEvent(() => {
    if (autoFit.current) engine.current?.fit(selected);
  });
  const pick = useEffectEvent((ids: string[]) => {
    if (ids.length === 1) select(projects.find((p) => p.slug === ids[0]));
    else {
      choose(ids);
      if (ids.length) {
        search("");
        expand(true);
      }
    }
  });
  useEffect(() => {
    const node = host.current!;
    const controller = new AbortController();
    const signal = controller.signal;
    // A pending camera URL update can supersede a route change while it loads.
    const cancelCameraUpdate = () => clearTimeout(timer.current);
    document.addEventListener("submit", cancelCameraUpdate, {
      signal,
      capture: true,
    });
    document.addEventListener(
      "click",
      (event) => {
        if (event.target instanceof Element && event.target.closest("a[href]"))
          cancelCameraUpdate();
      },
      { signal, capture: true },
    );
    let started = false;
    function change(v: View) {
      if (signal.aborted) return;
      read(v);
      clearTimeout(timer.current);
      // Auto-fitted photos should adapt to the next screen's aspect ratio.
      if (!demo && autoFit.current) return;
      timer.current = setTimeout(() => {
        const url = new URL(location.href);
        for (const k of ["ra", "dec", "fov"] as const)
          url.searchParams.set(k, v[k].toFixed(5));
        history.replaceState(null, "", url);
      }, 260);
    }
    async function boot() {
      try {
        const compact =
          !demo &&
          ((navigator.maxTouchPoints > 0 &&
            Math.min(screen.width, screen.height) <= 1100) ||
            /iPhone|iPad|Android/i.test(navigator.userAgent));
        const { mount } = compact
          ? await import("@/features/atlas/mobile")
          : await import("@/features/atlas/adapter");
        if (signal.aborted) return;
        const sky = await mount(
          node,
          projects,
          live,
          {
            change,
            pick: (ids) => pick(ids),
            photo: loading,
            tiles: (ok) => setTiles(ok ? "ready" : "Survey tiles unavailable."),
          },
          signal,
        );
        if (signal.aborted) return;
        engine.current = sky;
        report("");
        sync();
        const doc = node.querySelector("iframe")?.contentDocument ?? node;
        const preserve = () => {
          autoFit.current = false;
          if (!demo) expand(false);
        };
        doc?.addEventListener("wheel", preserve, { signal });
        doc?.addEventListener("pointerdown", preserve, { signal });
      } catch (err) {
        if (!signal.aborted)
          report(
            err instanceof Error ? err.message : "Viewer failed to start.",
          );
      }
    }
    let resizeTimer: ReturnType<typeof setTimeout>;
    const observer = new ResizeObserver(() => {
      if (!node.clientWidth || !node.clientHeight) return;
      if (!started) {
        started = true;
        void boot();
      } else {
        // Aladin resizes its WebGL canvas after the outer iframe changes.
        // Fit once that resize has settled, unless the visitor moved the view.
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => resize(), 220);
      }
    });
    observer.observe(node);
    const back = () => sync();
    window.addEventListener("popstate", back);
    return () => {
      clearTimeout(resizeTimer);
      observer.disconnect();
      controller.abort();
      node.replaceChildren();
      engine.current = null;
      clearTimeout(timer.current);
      window.removeEventListener("popstate", back);
    };
  }, [live, retry, projects, demo]);
  useEffect(() => {
    engine.current?.settings(opacity / 100, edges, refs, grid);
  }, [opacity, edges, refs, grid]);
  function reset(value: boolean) {
    report("Starting viewer…");
    loading("");
    setTiles(value ? "Connecting to DSS2…" : "");
    connect(value);
    restart((x) => x + 1);
  }
  function cycle(step: number) {
    const i = projects.findIndex((p) => p.slug === slug);
    select(projects[(i + projects.length + step) % projects.length]);
  }
  const visible = projects.filter(
    (p) => matches(p, query) && (!choices.length || choices.includes(p.slug)),
  );
  const info =
    status || (photo !== "ready" && photo) || (tiles !== "ready" && tiles);
  return (
    <section
      className={demo ? "atlas" : "atlas sky-gallery"}
      aria-label="Sky Gallery"
      onKeyDown={(e) => {
        if (
          !demo &&
          !(e.target instanceof HTMLInputElement) &&
          !e.altKey &&
          (e.key === "ArrowRight" || e.key === "ArrowLeft")
        ) {
          e.preventDefault();
          cycle(e.key === "ArrowRight" ? 1 : -1);
        }
        if (e.key === "Escape") {
          dismiss();
        }
      }}
    >
      <div className="chart" data-photo={photo} data-tiles={tiles}>
        <div className="host" ref={host} />
        {!demo && (
          <h1 className="map-label">
            <Orbit />
            {preview ? (
              <>
                Private <em>preview</em>
              </>
            ) : (
              <>
                Sky <em>Gallery</em>
              </>
            )}
          </h1>
        )}
        {!demo && (
          <div
            className="coverage"
            title={`${Math.round((coverage * 4 * Math.PI * (180 / Math.PI) ** 2) / 100).toLocaleString("en-US")} square degrees across ${projects.length} photographs, counting overlaps once`}
          >
            <svg aria-hidden="true" viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="17" />
              <circle
                cx="20"
                cy="20"
                r="17"
                pathLength="100"
                strokeDasharray={coverage + " 100"}
              />
            </svg>
            <span>
              <strong>{coverage.toFixed(2)}%</strong> Sky covered
            </span>
          </div>
        )}
        {!demo && !preview && (
          <button
            className="sky-find"
            aria-label="Find a photograph"
            aria-expanded={open}
            onClick={(e) => {
              trigger.current = e.currentTarget;
              choose([]);
              search("");
              expand(true);
              requestAnimationFrame(() =>
                input.current?.focus({ preventScroll: true }),
              );
            }}
          >
            <Search />
            <span>Find a photograph</span>
          </button>
        )}
        {info && (
          <div className="notice" role="status">
            {info}{" "}
            {!info.endsWith("…") && (
              <button className="btn" onClick={() => reset(live)}>
                Retry
              </button>
            )}
            {!demo && live && info === "Survey tiles unavailable." && (
              <button className="btn" onClick={() => reset(false)}>
                Use star chart
              </button>
            )}
          </div>
        )}
        <div className="tools">
          <button
            className="icon"
            title="Zoom in"
            onClick={() => {
              autoFit.current = false;
              engine.current?.zoom(0.86);
            }}
          >
            <Plus />
          </button>
          <button
            className="icon"
            title="Zoom out"
            onClick={() => {
              autoFit.current = false;
              engine.current?.zoom(1 / 0.86);
            }}
          >
            <Minus />
          </button>
          {!demo && (
            <button
              className="icon"
              aria-label="Projects and layers"
              title="Projects and layers"
              aria-expanded={open}
              onClick={(e) => {
                trigger.current = e.currentTarget;
                if (open) dismiss();
                else {
                  choose([]);
                  search("");
                  expand(true);
                  requestAnimationFrame(() =>
                    sheet.current
                      ?.querySelector("button")
                      ?.focus({ preventScroll: true }),
                  );
                }
              }}
            >
              <Layers />
            </button>
          )}
          <button
            className="icon"
            title="Full screen"
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : host.current?.closest(".atlas")?.requestFullscreen?.()
            }
          >
            <Maximize2 />
          </button>
        </div>
        {view && (
          <div className="coords">
            RA {view.ra.toFixed(2)}°　Dec {view.dec.toFixed(2)}°　FoV{" "}
            {view.fov.toFixed(2)}°
          </div>
        )}
        <div className="credit">
          {live ? (
            <a
              href="https://alasky.cds.unistra.fr/DSS/DSSColor/properties"
              target="_blank"
              rel="noreferrer"
            >
              Digitized Sky Survey · STScI/NASA · Colour &amp; HiPS by CDS
            </a>
          ) : !demo ? (
            <>
              Bright stars ·{" "}
              <a href="https://github.com/astronexus/HYG-Database/tree/main/hyg">
                HYG 4.1
              </a>{" "}
              ·{" "}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/">
                CC BY-SA 4.0
              </a>
            </>
          ) : (
            "Local reference · Astropy"
          )}
        </div>
      </div>
      {!demo && (
        <div className="sky-dock">
          <div className="sky-caption" key={slug} aria-live="polite">
            {selected ? (
              <Link href={preview ? "/admin" : "/gallery/" + slug + suffix}>
                <span>
                  {selected.title}
                  <ArrowUpRight />
                </span>
                <small>{selected.tags}</small>
              </Link>
            ) : (
              <p>Project unavailable</p>
            )}
          </div>
          <div className="sky-switcher">
            <button
              className="icon"
              aria-label="Previous photograph"
              onClick={() => cycle(-1)}
            >
              <ArrowLeft />
            </button>
            <div className="strip" ref={strip}>
              {projects.map((p) => (
                <button
                  key={p.slug}
                  aria-pressed={p.slug === slug}
                  title={p.title}
                  aria-label={"Show " + p.title}
                  onClick={() => select(p)}
                >
                  <Image fill src={p.thumbnail ?? p.thumb} alt="" unoptimized />
                </button>
              ))}
            </div>
            <button
              className="icon"
              aria-label="Next photograph"
              onClick={() => cycle(1)}
            >
              <ArrowRight />
            </button>
          </div>
          <label className="sky-opacity">
            Photo opacity <span>{opacity}%</span>
            <input
              type="range"
              aria-label="Photo opacity"
              min="0"
              max="100"
              value={opacity}
              onChange={(e) => {
                fade(+e.target.value);
                updateLayer("opacity", e.target.value);
              }}
            />
          </label>
        </div>
      )}
      {(demo || open) && (
        <aside
          ref={sheet}
          aria-label="Photographs and map settings"
          className={open ? "expanded" : ""}
        >
          <button
            className="sheet"
            aria-expanded={open}
            onClick={() => (open ? dismiss() : expand(true))}
          >
            {open ? "Collapse controls" : "Projects & layers"}
            <ChevronDown />
          </button>
          {demo && (
            <>
              <div className="eyebrow">
                Sky Gallery · {coverage.toFixed(2)}% sky covered
              </div>
              <h2>{selected?.title ?? "Orion region"}</h2>
              {slug && !selected && <p>Project unavailable.</p>}
              {selected && (
                <Link
                  className="row storylink"
                  href={"/gallery/" + slug + suffix}
                >
                  View project <ArrowUpRight />
                </Link>
              )}
              <label className="slider">
                Overlay opacity <span>{opacity}%</span>
                <input
                  type="range"
                  aria-label="Overlay opacity"
                  min="0"
                  max="100"
                  value={opacity}
                  disabled={!selected}
                  onChange={(e) => fade(+e.target.value)}
                />
              </label>
            </>
          )}
          <div className="layers">
            <label>
              <input
                type="checkbox"
                checked={edges}
                onChange={(e) => {
                  outline(e.target.checked);
                  updateLayer("edges", e.target.checked ? "1" : "");
                }}
              />
              Footprints
            </label>
            {demo && (
              <label>
                <input
                  type="checkbox"
                  checked={refs}
                  onChange={(e) => mark(e.target.checked)}
                />
                References
              </label>
            )}
            <label>
              <input
                type="checkbox"
                checked={grid}
                onChange={(e) => {
                  gridOn(e.target.checked);
                  updateLayer("grid", e.target.checked ? "1" : "");
                }}
              />
              Grid
            </label>
            <label>
              <input
                type="checkbox"
                checked={live}
                onChange={(e) => reset(e.target.checked)}
              />
              Live DSS2
            </label>
          </div>
          {demo && (
            <p className="hint">
              Compare the six rings with the simulated stars. DSS2 shows the
              real sky.
            </p>
          )}
          <div className="row justify-between">
            <h3>{choices.length ? "Choose a frame" : "Observations"}</h3>
            {!demo && !preview && !choices.length && (
              <SharePhoto title="Sky Gallery" getUrl={shareView} />
            )}
            {!!choices.length && (
              <button onClick={() => choose([])}>Show all</button>
            )}
          </div>
          <label className="search">
            <Search />
            <input
              type="search"
              ref={input}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  visible.length &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  select(visible[0]);
                }
              }}
              placeholder="Search my archive"
              aria-label="Search my archive"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {!demo && (
            <small className="sky-count" role="status">
              {visible.length} of {projects.length} photographs
            </small>
          )}
          {visible.map((p) => (
            <div key={p.slug} className="observation">
              <button aria-pressed={slug === p.slug} onClick={() => select(p)}>
                <Image
                  unoptimized
                  src={p.thumbnail ?? p.thumb}
                  width={68}
                  height={48}
                  alt=""
                />
                <span>
                  {p.title}
                  <small>
                    {p.target || !demo
                      ? p.tags
                      : [p.date, p.lens].filter(Boolean).join(" · ")}
                  </small>
                </span>
              </button>
              <Link
                title={"Read " + p.title}
                aria-label={"Read " + p.title}
                href={preview ? "/admin" : "/gallery/" + p.slug + suffix}
              >
                <ArrowUpRight />
              </Link>
            </div>
          ))}
          {!visible.length && <p>No matching observations.</p>}
        </aside>
      )}
    </section>
  );
}
