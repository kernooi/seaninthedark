import { stageSchema } from "@/features/studio/model";
import { db } from "@/features/studio/server";
import type { Project } from "./projects";
import type { Tan } from "../astronomy/tan";

type Row = {
  slug: string;
  title: string;
  tags: string;
  category: string;
  alt: string;
  caption: string;
  credit: string;
  stages?: unknown;
  date?: string;
  integration?: number;
  story: string;
  asset: string;
  width: number;
  height: number;
  order: number;
  former: string[];
  wcs: Tan | null;
};
export async function published(): Promise<Project[]> {
  const rows = await db<Row[]>("rpc/published_projects");
  return rows.map((row) => {
    const base = "/media/" + row.asset + "/";
    return {
      slug: row.slug,
      title: row.title,
      tags: row.tags,
      aliases: row.category,
      category: row.category,
      alt: row.alt,
      story: row.story || row.caption,
      caption: row.caption,
      credit: row.credit,
      stages: stageSchema.array().max(8).safeParse(row.stages).data,
      order: row.order,
      former: row.former,
      integration: row.integration,
      date: row.date,
      image: base + "display.webp",
      thumb: base + "small.webp",
      thumbnail: base + "thumb.webp",
      size: [row.width, row.height],
      mapped: !!row.wcs,
      overlay: row.wcs
        ? { image: base + "atlas.jpg", wcs: row.wcs, references: [] }
        : undefined,
    };
  });
}
