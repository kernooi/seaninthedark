import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { validate } from "../astronomy/tan";
import type { Project } from "./projects";
import plates from "./sky.json";

// Only the sky route needs calibration data. Never apply a stale solution
// to a replaced JPEG or to a gallery preview with different geometry.
export async function calibrated(project: Project): Promise<Project> {
  if (project.image.startsWith("/media/")) return project;
  const solution = plates[project.slug as keyof typeof plates];
  if (!solution) return project;
  const image = "/sky/" + project.slug + ".jpg";
  try {
    const bytes = await readFile(process.cwd() + "/public" + image);
    const { width, height } = await sharp(bytes).metadata();
    const wcs = validate(solution.wcs, solution.asset, {
      id: project.slug,
      width,
      height,
      digest: createHash("sha256").update(bytes).digest("hex"),
    });
    return { ...project, overlay: { image, wcs, references: [] } };
  } catch {
    return {
      ...project,
      warning: "This photo’s sky alignment is unavailable.",
    };
  }
}
