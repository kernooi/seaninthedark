"use client";
import { PhotoCard } from "./photo-card";
import { useState, useEffect } from "react";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import type { Project } from "@/lib/data/projects";
import {
  galleryParams,
  galleryState,
  groups,
  pageSize,
  results,
  values,
  type GalleryState,
  type Group,
} from "@/lib/data/gallery";

export default function Gallery({
  items,
  initial,
  home = false,
}: {
  items: Project[];
  initial?: GalleryState;
  home?: boolean;
}) {
  const Heading = home ? "h2" : "h1";

  const [filters, setFilters] = useState(() => initial ?? galleryState({}));
  const { q, type, limit } = filters;
  const [expanded, expand] = useState(false);
  const options = (key: Group) =>
    Array.from(
      new Set([...items.flatMap((p) => values(p, key)), ...filters[key]]),
    ).sort();
  function update(patch: Partial<GalleryState>) {
    const next = { ...filters, limit: pageSize, ...patch };
    setFilters(next);
    const url = new URL(location.href);
    for (const key of ["q", "type", "sort", "limit", ...groups])
      url.searchParams.delete(key);
    galleryParams(next).forEach((v, k) => url.searchParams.append(k, v));
    history.replaceState(null, "", url);
  }
  useEffect(() => {
    const restore = () => {
      const next = galleryState(new URLSearchParams(location.search));
      setFilters(next);
      const key = "/gallery?" + galleryParams(next);
      const saved = sessionStorage.getItem(key);
      if (saved !== null && !home) {
        sessionStorage.removeItem(key);
        const [position, open] = saved.split(":");
        expand(open === "true");
        requestAnimationFrame(() => window.scrollTo(0, Number(position)));
      }
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [initial, home]);
  const params = galleryParams(filters);
  function remember() {
    if (!home)
      sessionStorage.setItem("/gallery?" + params, scrollY + ":" + expanded);
  }
  const suffix = params.size ? "?" + params : "";
  const shown = results(items, filters);
  const more = groups.slice(1).filter((k) => options(k).length);
  const count = more.reduce((n, k) => n + filters[k].length, 0);
  function chips(key: Group) {
    return options(key).map((value) => {
      const active = filters[key].includes(value);
      return (
        <button
          key={value}
          aria-pressed={active}
          onClick={() =>
            update({
              [key]: active
                ? filters[key].filter((v) => v !== value)
                : [...filters[key], value],
            })
          }
        >
          {value}
        </button>
      );
    });
  }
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
            <sup aria-live="polite">
              {String(shown.length).padStart(2, "0")}
            </sup>
          </Heading>
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label="Search gallery"
              placeholder="Search gallery"
              value={q}
              onChange={(e) => update({ q: e.target.value })}
            />
          </label>
          <label className="filter">
            <SlidersHorizontal />
            <select
              aria-label="Project type"
              value={type}
              onChange={(e) => update({ type: e.target.value })}
            >
              <option value="all">All projects</option>
              <option value="mapped">On the map</option>
              <option value="landscape">Gallery only</option>
            </select>
            <ChevronDown />
          </label>
        </div>

        {!home && (
          <div className="browse-tools">
            <div className="browse-line">
              <div className="subjects" role="group" aria-label="Subjects">
                <button
                  aria-pressed={!filters.category.length}
                  onClick={() => update({ category: [] })}
                >
                  All subjects
                </button>
                {chips("category")}
              </div>
              <div className="browse-actions">
                {more.length > 0 && (
                  <button
                    className="row"
                    aria-expanded={expanded}
                    onClick={() => expand(!expanded)}
                  >
                    <SlidersHorizontal />
                    Filters{count ? " (" + count + ")" : ""}
                  </button>
                )}
                <label className="sort-order">
                  Sort
                  <select
                    aria-label="Sort photographs"
                    value={filters.sort}
                    onChange={(e) => update({ sort: e.target.value })}
                  >
                    <option value="featured">Featured</option>
                    <option value="title">Title A–Z</option>
                    {(items.some((p) => p.date) || filters.sort === "date") && (
                      <option value="date">Newest capture</option>
                    )}
                  </select>
                  <ChevronDown />
                </label>
              </div>
            </div>
            {expanded &&
              more.map((key) => (
                <div className="facet" key={key} role="group" aria-label={key}>
                  <strong>
                    {
                      {
                        constellation: "Constellation",
                        year: "Capture year",
                        gear: "Equipment",
                        category: "Subject",
                      }[key]
                    }
                  </strong>
                  {chips(key)}
                </div>
              ))}
          </div>
        )}
        <div className="collection">
          {shown.slice(0, home ? shown.length : limit).map((i, index) => (
            <PhotoCard
              key={i.slug}
              photo={i}
              suffix={suffix}
              onClick={remember}
              eager={!home && index < 2}
            />
          ))}
        </div>
        {!shown.length && <p role="status">No projects match this search.</p>}
        {!home && shown.length > limit && (
          <button
            className="btn mt-6"
            onClick={() => update({ limit: limit + pageSize })}
          >
            Load more
          </button>
        )}
        {(q ||
          type !== "all" ||
          groups.some((k) => filters[k].length) ||
          filters.sort !== "featured") && (
          <button className="btn mt-6" onClick={() => update(galleryState({}))}>
            Reset filters
          </button>
        )}
      </section>
    </>
  );
}
