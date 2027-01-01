import type { Project } from "./projects";
import { matches } from "./search";

export const pageSize = 12;
export const groups = ["category", "constellation", "year", "gear"] as const;
export type Group = (typeof groups)[number];

export function values(p: Project, key: Group): string[] {
  switch (key) {
    case "category":
      return p.category ? [p.category] : [];
    case "constellation":
      return p.constellations ?? [];
    case "gear":
      return p.lens ? [p.lens] : [];
    case "year":
      return p.date?.match(/\b\d{4}\b/)?.slice(0, 1) ?? [];
  }
}
export function galleryState(
  source: Record<string, string | string[] | undefined> | URLSearchParams,
) {
  function many(key: string) {
    const field =
      source instanceof URLSearchParams ? source.getAll(key) : source[key];
    return Array.from(
      new Set(
        (typeof field === "string" ? [field] : (field ?? [])).filter(Boolean),
      ),
    );
  }
  const type = many("type")[0],
    sort = many("sort")[0];
  return {
    q: many("q")[0] ?? "",
    type: type === "mapped" || type === "landscape" ? type : "all",
    sort: sort === "title" || sort === "date" ? sort : "featured",
    category: many("category"),
    constellation: many("constellation"),
    gear: many("gear"),
    year: many("year"),
    limit: Math.max(
      pageSize,
      Math.min(10000, parseInt(many("limit")[0], 10) || pageSize),
    ),
  };
}
export type GalleryState = ReturnType<typeof galleryState>;
export function galleryParams(f: GalleryState) {
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.type !== "all") params.set("type", f.type);
  for (const key of groups)
    for (const value of f[key]) params.append(key, value);
  if (f.sort !== "featured") params.set("sort", f.sort);
  if (f.limit > pageSize) params.set("limit", String(f.limit));
  return params;
}
export function results(items: Project[], f: GalleryState) {
  const filtered = items.filter(
    (p) =>
      matches(p, f.q) &&
      (f.type === "all" ||
        (f.type === "mapped") === !!(p.overlay || p.mapped)) &&
      groups.every(
        (key) =>
          !f[key].length || values(p, key).some((v) => f[key].includes(v)),
      ),
  );
  if (f.sort === "title")
    filtered.sort((a, b) => a.title.localeCompare(b.title, "en"));
  if (f.sort === "date") {
    const time = (p: Project) => (p.date ? Date.parse(p.date) : -Infinity);
    filtered.sort((a, b) => time(b) - time(a));
  }
  return filtered;
}
