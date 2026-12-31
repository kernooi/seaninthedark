"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ScanLine,
  Search,
  SlidersHorizontal,
  Crosshair,
} from "lucide-react";
import type { Project } from "@/lib/data/projects";
import { matches } from "@/lib/data/search";

export default function Gallery({
  items,
  initialQuery,
  initialType,
}: {
  items: Project[];
  initialQuery: string;
  initialType: string;
}) {
  const [index, feature] = useState(0);
  const [q, search] = useState(initialQuery);
  const [type, filter] = useState(initialType);
  const p = items[index];
  function update(text: string, category: string) {
    search(text);
    filter(category);
    const url = new URL(location.href);
    if (text) url.searchParams.set("q", text);
    else url.searchParams.delete("q");
    if (category !== "all") url.searchParams.set("type", category);
    else url.searchParams.delete("type");
    history.replaceState(null, "", url);
  }
  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(location.search);
      search(params.get("q") || "");
      filter(params.get("type") || "all");
    };
    restore();
    const key = "gallery:" + location.search;
    const saved = sessionStorage.getItem(key);
    if (saved) {
      sessionStorage.removeItem(key);
      requestAnimationFrame(() => window.scrollTo(0, Number(saved)));
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  function remember() {
    sessionStorage.setItem("gallery:" + location.search, String(scrollY));
  }
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (type !== "all") params.set("type", type);
  const suffix = params.size ? "?" + params : "";
  const shown = items.filter(
    (i) =>
      matches(i, q) && (type === "all" || (type === "mapped") === !!i.overlay),
  );
  return (
    <>
      <section className="hero" aria-label="Featured projects">
        <Image unoptimized fill priority src={p.image} alt={p.alt} />
        <div className="wrap relative">
          <div className="intro" aria-live="polite">
            <div className="eyebrow">Featured project</div>
            <h1>{p.title}</h1>
            <p>{p.tags}</p>
            <div className="row">
              <Link
                href={"/gallery/" + p.slug + suffix}
                className="btn primary"
                onClick={remember}
              >
                View project <ArrowRight />
              </Link>
              {p.overlay && (
                <Link
                  prefetch={false}
                  className="btn"
                  href={
                    "/atlas?project=" +
                    p.slug +
                    (params.size ? "&" + params : "")
                  }
                >
                  <Crosshair />
                  View on sky
                </Link>
              )}
            </div>
          </div>
          <div className="stepper row">
            <span>0{index + 1}</span>
            <i />
            <span>0{items.length}</span>
            <button
              className="icon"
              aria-label="Previous project"
              onClick={() => feature((index + items.length - 1) % items.length)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon"
              aria-label="Next project"
              onClick={() => feature((index + 1) % items.length)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      <section className="wrap archive" aria-label="Gallery">
        <div className="filters row">
          <h2>
            Gallery <span>{String(shown.length).padStart(2, "0")}</span>
          </h2>
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label="Search gallery"
              placeholder="Search gallery"
              value={q}
              onChange={(e) => update(e.target.value, type)}
            />
          </label>
          <label className="filter">
            <SlidersHorizontal />
            <select
              aria-label="Project type"
              value={type}
              onChange={(e) => update(q, e.target.value)}
            >
              <option value="all">All projects</option>
              <option value="mapped">On sky</option>
              <option value="landscape">Gallery only</option>
            </select>
            <ChevronDown />
          </label>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {shown.map((i) => (
            <article key={i.slug}>
              <Link
                className="entry"
                href={"/gallery/" + i.slug + suffix}
                onClick={remember}
              >
                <div className="thumb">
                  <Image
                    unoptimized
                    src={i.thumb}
                    alt={i.alt}
                    width={540}
                    height={360}
                  />
                  {i.overlay && (
                    <span title="On the sky atlas">
                      <ScanLine />
                    </span>
                  )}
                </div>
                <div className="row justify-between">
                  <h3>{i.title}</h3>
                  <ArrowUpRight />
                </div>
                <p>{i.tags}</p>
              </Link>
            </article>
          ))}
        </div>
        {!shown.length && <p role="status">No projects match this search.</p>}
        {(q || type !== "all") && (
          <button className="btn mt-6" onClick={() => update("", "all")}>
            Reset filters
          </button>
        )}
      </section>
    </>
  );
}
