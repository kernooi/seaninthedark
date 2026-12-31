"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ScanLine,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import type { Project } from "@/lib/data/projects";
import { matches } from "@/lib/data/search";

export default function Gallery({
  items,
  initialQuery,
  initialType,
  home = false,
}: {
  items: Project[];
  initialQuery: string;
  initialType: string;
  home?: boolean;
}) {
  const Heading = home ? "h2" : "h1";
  const [q, search] = useState(initialQuery);
  const [type, filter] = useState(initialType);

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
    const key = location.pathname + location.search;
    const saved = sessionStorage.getItem(key);
    if (saved) {
      sessionStorage.removeItem(key);
      requestAnimationFrame(() => window.scrollTo(0, Number(saved)));
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [initialQuery, initialType]);
  function remember() {
    sessionStorage.setItem(
      location.pathname + location.search,
      String(scrollY),
    );
  }
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (type !== "all") params.set("type", type);
  const suffix = params.size ? "?" + params : "";
  const shown = items.filter(
    (i) =>
      matches(i, q) &&
      (type === "all" || (type === "mapped") === !!(i.overlay || i.mapped)),
  );
  return (
    <>
      <section className="wrap archive" id="collection" aria-label="Gallery">
        <div className="filters row">
          <Heading>
            {home ? (
              <>
                Selected <em>work</em>
              </>
            ) : (
              "Gallery"
            )}{" "}
            <sup>{String(shown.length).padStart(2, "0")}</sup>
          </Heading>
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
              <option value="mapped">On the map</option>
              <option value="landscape">Gallery only</option>
            </select>
            <ChevronDown />
          </label>
        </div>
        <div className="collection">
          {shown.map((i, index) => (
            <article key={i.slug}>
              <Link
                className="entry"
                href={"/gallery/" + i.slug + suffix}
                onClick={remember}
              >
                <div className="thumb">
                  <Image
                    unoptimized
                    loading={!home && index < 2 ? "eager" : "lazy"}
                    src={i.thumb}
                    alt={i.alt}
                    width={540}
                    height={360}
                  />
                  {(i.overlay || i.mapped) && (
                    <span title="In Sky Gallery">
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
