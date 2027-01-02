import "server-only";
import { cache } from "react";
import { db, enabled } from "@/features/studio/server";
import { pages, content, type PublicRow } from "./model";
export const library = cache(async (): Promise<PublicRow[]> => {
  if (!enabled) return [];
  const rows = await db<PublicRow[]>("rpc/read_content").catch((error) => {
    if (process.env.CONTENT_MODE === "database") throw error;
    console.warn("Published writing is unavailable.");
    return [];
  });
  return rows.filter((r) => content.safeParse(r.live).success);
});
export function origin() {
  const base =
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : "http://localhost:3000");
  return new URL(base).origin;
}
export function meta(
  path: string,
  title: string,
  description: string,
  image?: string,
) {
  const url = origin() + path;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      images: image ? [new URL(image, origin()).href] : [],
    },
  };
}

export const originals = process.env.CONTENT_MODE !== "database";
export function sections(rows: PublicRow[], gallery: boolean, sky: boolean) {
  const paths: string[] = [];
  if (gallery) paths.push("/gallery");
  if (sky) paths.push("/gallery/sky");
  if (rows.some((r) => r.live.type === "article")) paths.push("/journal");
  for (const [id, [, path]] of Object.entries(pages)) {
    if (
      rows.some((r) => r.id === id) ||
      (originals &&
        ["about", "journey", "rig", "imaging", "processing"].includes(id)) ||
      (id === "rig" && rows.some((r) => r.live.type === "equipment"))
    )
      paths.push(path);
  }
  if (
    paths.some((p) => p.startsWith("/guides/")) ||
    rows.some(
      (r) => r.live.type === "article" && r.live.category === "Tutorial",
    )
  )
    paths.push("/guides");
  if (!paths.includes("/about") && paths.some((p) => p.startsWith("/about/")))
    paths.push("/about");
  return paths;
}
