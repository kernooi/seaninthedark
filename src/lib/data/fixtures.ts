import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import fields from "../../../tests/fixtures/fields.json";
import { validate } from "../astronomy/tan";
import type { Project } from "./projects";
import { cache } from "react";

const records = [
  {
    slug: "orion-wide",
    title: "Orion Wide Field",
    tags: "M42 · IC 434 · NGC 2024",
    aliases: "Orion Nebula Horsehead Flame wide field",
    date: "14 Jan 2026",
    lens: "200 mm",
    alt: "Simulated rose and violet clouds around a luminous white core with six calibration stars.",
    story:
      "The wide frame spans Orion’s sword and part of the belt. In the real sky this region includes the Orion Nebula, the Horsehead silhouetted against IC 434, and the Flame Nebula. Here the light and dust are simulated. Look for the six marked stars in the atlas to check the rotation and the edges of the frame.",
  },
  {
    slug: "orion-core",
    title: "Orion Nebula",
    tags: "M42 · NGC 1976",
    aliases: "Orion Messier 42",
    date: "08 Dec 2025",
    lens: "420 mm",
    alt: "Simulated blue and gold nebulosity with a diagonal band of light and calibration stars.",
    story:
      "A tighter frame centred near the Orion Nebula overlaps the wide field. This simulated sensor reverses the horizontal axis. Compare the reference rings with the stars near the corners to check that the mirror image lands correctly.",
  },
  {
    slug: "night-ridge",
    title: "Nightfall on the Ridge",
    tags: "Nightscape",
    aliases: "Landscape Milky Way",
    date: "21 Sep 2025",
    alt: "A synthetic star field above two dark mountain ridges and an amber horizon.",
    story:
      "The horizon stays fixed to the ground while the stars move. This generated landscape combines the two frames of reference and has no single sky solution. It stays in the gallery.",
  },
] as const;
export const list = cache(async (): Promise<Project[]> =>
  Promise.all(
    records.map(async (record) => {
      const { slug } = record;
      const p: Project = {
        ...record,
        image: "/sample/" + slug + ".jpg",
        thumb: "/sample/" + slug + "-small.jpg",
      };
      const field = fields[slug];
      if ("wcs" in field) {
        try {
          const bytes = await readFile(
            process.cwd() + "/tests/fixtures/" + slug + ".jpg",
          );
          const { width, height } = await sharp(bytes).metadata();
          const wcs = validate(field.wcs, field.asset, {
            id: slug + "-v1",
            width,
            height,
            digest: createHash("sha256").update(bytes).digest("hex"),
          });
          p.overlay = {
            wcs,
            references: field.references.map(({ ra, dec }) => ({ ra, dec })),
          };
        } catch (error) {
          p.warning =
            error instanceof Error &&
            /solution|matrix|Solve/.test(error.message)
              ? error.message
              : "Atlas image unavailable.";
        }
      }
      return p;
    }),
  ),
);
