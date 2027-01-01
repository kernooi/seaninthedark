import { z } from "zod";
import type { Tan } from "../../lib/astronomy/tan";
export const automaticSolver = "Studio automatic (HYG 4.1)";

const text = z.string().trim();
const group = z
  .strictObject({
    seconds: z.number().positive().max(86400),
    accepted: z.int().min(0).max(1000000),
    captured: z.int().min(0).max(1000000).nullable(),
    filter: text.max(60),
  })
  .refine(
    (v) => v.captured === null || v.accepted <= v.captured,
    "Accepted frames cannot exceed captured frames.",
  );
const session = z.strictObject({
  date: z.union([z.literal(""), z.iso.date()]),
  rig: text.max(240),
  groups: z.array(group).max(60),
});
export const stageSchema = z.strictObject({
  file: z.string().regex(/^stage[a-f0-9]{32}\.webp$/),
  label: text.min(1).max(60),
  note: text.max(800),
  aligned: z.boolean(),
  width: z.int().positive().max(2560),
  height: z.int().positive().max(2560),
});
export type Stage = z.infer<typeof stageSchema>;
export const fields = z.strictObject({
  title: text.max(120),
  slug: text.max(80),
  caption: text.max(320),
  story: text.max(12000),
  tags: text.max(320),
  category: text.max(80),
  credit: text.max(140),
  alt: text.max(600),
  notes: text.max(5000),
  stages: z.array(stageSchema).max(8).default([]),
  sessions: z.array(session).max(80),
  order: z.int().min(0).max(9999),
});
export type Fields = z.infer<typeof fields>;
export const blank: Fields = {
  title: "",
  slug: "",
  caption: "",
  story: "",
  tags: "",
  category: "",
  credit: "",
  alt: "",
  notes: "",
  sessions: [],
  stages: [],
  order: 100,
};
export const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export function integration(sessions: Fields["sessions"]) {
  if (!sessions.length || sessions.some((s) => !s.groups.length)) return null;
  return sessions.reduce(
    (sum, s) => sum + s.groups.reduce((t, g) => t + g.accepted * g.seconds, 0),
    0,
  );
}
export function duration(seconds: number) {
  const ms = Math.round(seconds * 1000);
  return (
    [
      [Math.floor(ms / 3600000), "h"],
      [Math.floor(ms / 60000) % 60, "min"],
      [(ms % 60000) / 1000, "s"],
    ]
      .filter(([v]) => v)
      .map((p) => p.join(" "))
      .join(" ") || "0 s"
  );
}
export type Media = {
  id: string;
  width: number;
  height: number;
  digest: string;
};
export type Solution = {
  id: string;
  asset_id: string;
  solver: string;
  wcs: Tan;
  geometry: {
    center: { ra: number; dec: number };
    width: number;
    height: number;
    angle: number;
  };
};
export type Revision = {
  id: string;
  project_id: string;
  data: Fields;
  asset_id: string | null;
  solution_id: string | null;
  verified_at: string | null;
  mapped: boolean;
  created_at: string;
};
export type Entry = {
  id: string;
  draft_id: string;
  live_id: string | null;
  version: number;
  archived_at: string | null;
  updated_at: string;
};
export type Snapshot = {
  pendingDeletion: boolean;
  projects: Entry[];
  revisions: Revision[];
  media: Media[];
  solutions: Solution[];
};
export function missing(data: Fields, asset: boolean) {
  const problems: string[] = [];
  if (!data.title) problems.push("Give the project a title.");
  if (!slugPattern.test(data.slug) || data.slug === "sky")
    problems.push(
      "Use a unique lowercase address with letters, numbers and hyphens.",
    );
  if (!data.alt) problems.push("Describe the image for screen readers.");
  if (!asset) problems.push("Add a final image.");
  if (!data.caption) problems.push("Write a short caption.");
  return problems;
}
