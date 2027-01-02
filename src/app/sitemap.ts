import type { MetadataRoute } from "next";
import { library, origin, sections } from "@/features/writing/server";
import { pathFor } from "@/features/writing/model";
import { projects } from "@/lib/data/projects";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [rows, photos] = await Promise.all([library(), projects.list()]);
  const paths = new Set([
    "/",
    ...sections(
      rows,
      photos.length > 0,
      photos.some((p) => p.overlay || p.mapped),
    ),
  ]);
  for (const p of photos) paths.add("/gallery/" + p.slug);
  for (const r of rows) {
    if (r.live.type === "equipment") continue;
    if (r.live.type === "article") paths.add("/journal");
    paths.add(pathFor(r.id, r.live));
  }
  return [...paths].map((path) => ({ url: origin() + path }));
}
