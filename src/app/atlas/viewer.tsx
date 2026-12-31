"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Plus,
  Minus,
  Scan,
  House,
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
  initial,
  suffix,
}: {
  projects: Project[];
  initial: string;
  suffix: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<Viewer | null>(null);
  const [slug, setSlug] = useState(initial);
  const selected = projects.find((p) => p.slug === slug);
  const [opacity, fade] = useState(100),
    [refs, mark] = useState(true),
    [grid, gridOn] = useState(false),
    [edges, outline] = useState(true);
  const [live, connect] = useState(false),
    [tiles, setTiles] = useState(""),
    [retry, restart] = useState(0);
  const [status, report] = useState("Starting viewer…"),
    [photo, loading] = useState("");
  const [view, read] = useState<View>(),
    [query, search] = useState(""),
    [open, expand] = useState(false);
  const [choices, choose] = useState<string[]>([]);
  const sheet = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) sheet.current?.scrollTo(0, 0);
  }, [open]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const autoFit = useRef(true);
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
    choose([]);
    expand(false);
    const v = readView(url.searchParams);
    autoFit.current = !v;
    const sky = engine.current;
    if (sky) {
      sky.select(p);
      if (v) sky.setView(v);
      else sky.fit(p);
    }
  }
  const sync = useEffectEvent(() => {
    const slug = new URLSearchParams(location.search).get("project");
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
    let started = false;
    function change(v: View) {
      if (signal.aborted) return;
      read(v);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const url = new URL(location.href);
        for (const k of ["ra", "dec", "fov"] as const)
          url.searchParams.set(k, v[k].toFixed(5));
        history.replaceState(null, "", url);
      }, 260);
    }
    async function boot() {
      try {
        const { mount } = await import("@/features/atlas/adapter");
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
        const doc = node.querySelector("iframe")?.contentDocument;
        const preserve = () => {
          autoFit.current = false;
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
    const observer = new ResizeObserver(() => {
      if (!node.clientWidth || !node.clientHeight) return;
      if (!started) {
        started = true;
        void boot();
      } else resize();
    });
    observer.observe(node);
    const back = () => sync();
    window.addEventListener("popstate", back);
    return () => {
      observer.disconnect();
      controller.abort();
      node.replaceChildren();
      engine.current = null;
      clearTimeout(timer.current);
      window.removeEventListener("popstate", back);
    };
  }, [live, retry, projects]);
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
  const visible = projects.filter(
    (p) => matches(p, query) && (!choices.length || choices.includes(p.slug)),
  );
  const info =
    status || (photo !== "ready" && photo) || (tiles !== "ready" && tiles);
  return (
    <section
      className="atlas"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          choose([]);
          expand(false);
        }
      }}
    >
      <div className="chart" data-photo={photo} data-tiles={tiles}>
        <div className="host" ref={host} />
        {info && (
          <div className="notice" role="status">
            {info}{" "}
            {!info.endsWith("…") && (
              <button className="btn" onClick={() => reset(live)}>
                Retry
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
          <button
            className="icon"
            title="Fit frame"
            onClick={() => {
              autoFit.current = true;
              engine.current?.fit(selected);
            }}
          >
            <Scan />
          </button>
          <button className="icon" title="Overview" onClick={() => select()}>
            <House />
          </button>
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
          ) : (
            "Local reference · Astropy"
          )}
        </div>
      </div>
      <aside ref={sheet} className={open ? "expanded" : ""}>
        <button
          className="sheet"
          aria-expanded={open}
          onClick={() => expand(!open)}
        >
          {open ? "Collapse controls" : "Projects & layers"}
          <ChevronDown />
        </button>
        <div className="eyebrow">Sky Atlas</div>
        <h2>{selected?.title ?? "Orion region"}</h2>
        {slug && !selected && <p>Project unavailable.</p>}
        {selected && (
          <Link className="row storylink" href={"/gallery/" + slug + suffix}>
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
        <div className="layers">
          <label>
            <input
              type="checkbox"
              checked={edges}
              onChange={(e) => outline(e.target.checked)}
            />
            Footprints
          </label>
          <label>
            <input
              type="checkbox"
              checked={refs}
              onChange={(e) => mark(e.target.checked)}
            />
            References
          </label>
          <label>
            <input
              type="checkbox"
              checked={grid}
              onChange={(e) => gridOn(e.target.checked)}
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
        <p className="hint">
          Compare the six rings with the simulated stars. DSS2 shows the real
          sky.
        </p>
        <div className="row justify-between">
          <h3>{choices.length ? "Choose a frame" : "Observations"}</h3>
          {!!choices.length && (
            <button onClick={() => choose([])}>Show all</button>
          )}
        </div>
        <label className="search">
          <Search />
          <input
            type="search"
            placeholder="Search my archive"
            aria-label="Search my archive"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {visible.map((p) => (
          <div key={p.slug} className="observation">
            <button aria-pressed={slug === p.slug} onClick={() => select(p)}>
              <Image unoptimized src={p.thumb} width={68} height={48} alt="" />
              <span>
                {p.title}
                <small>
                  {p.date} · {p.lens}
                </small>
              </span>
            </button>
            <Link
              title={"Read " + p.title}
              aria-label={"Read " + p.title}
              href={"/gallery/" + p.slug + suffix}
            >
              <ArrowUpRight />
            </Link>
          </div>
        ))}
        {!visible.length && <p>No matching observations.</p>}
      </aside>
    </section>
  );
}
