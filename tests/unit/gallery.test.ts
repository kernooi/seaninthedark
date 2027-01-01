import { expect, it } from "vitest";
import {
  galleryState,
  galleryParams,
  results,
} from "../../src/lib/data/gallery";
import { portfolio } from "../../src/lib/data/portfolio";

it("keeps multi-select filters across photo and sky links", () => {
  const f = galleryState({
    category: ["Galaxies", "Nebulae"],
    constellation: ["Andromeda", "Orion"],
    type: "mapped",
    limit: "24",
    sort: "title",
  });
  const url = galleryParams(f);
  url.set("project", "orion");
  url.set("ra", "80");
  expect(galleryState(url)).toEqual(f);
  expect(results(portfolio, f).map((p) => p.slug)).toEqual([
    "andromeda",
    "orion",
  ]);
  expect(results(portfolio, { ...f, q: "m 42" }).map((p) => p.slug)).toEqual([
    "orion",
  ]);
});
it("sorts dated captures first without changing featured order", () => {
  const items = [
    portfolio[0],
    { ...portfolio[1], date: "2025-03-07", lens: "200 mm" },
    { ...portfolio[2], date: "2026-04-01", lens: "400 mm" },
  ];
  expect(results(items, galleryState({ sort: "date" }))).toEqual([
    items[2],
    items[1],
    items[0],
  ]);
  expect(
    results(items, galleryState({ year: "2025", gear: "400 mm" })),
  ).toEqual([]);
  expect(
    results(items, galleryState({ year: "2025", gear: "200 mm" })),
  ).toEqual([items[1]]);
  expect(results(items, galleryState({}))).toEqual(items);
});
