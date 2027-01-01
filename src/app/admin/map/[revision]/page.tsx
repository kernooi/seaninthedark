import { notFound } from "next/navigation";
import { owner, snapshot } from "@/features/studio/server";
import Atlas from "../../../atlas/viewer";
import "../../../atlas/atlas.css";
import { skyCoverage } from "@/lib/astronomy/coverage";
import type { Project } from "@/lib/data/projects";

export default async function Preview({
  params,
}: {
  params: Promise<{ revision: string }>;
}) {
  const jwt = await owner();
  if (!jwt) notFound();
  const { revision } = await params;
  const { revisions, solutions } = await snapshot(jwt);
  const r = revisions.find((row) => row.id === revision);
  const sol = solutions.find(
    (s) => s.id === r?.solution_id && s.asset_id === r.asset_id,
  );
  if (!r || !sol) notFound();
  const image = "/media/" + r.asset_id + "/atlas.jpg?preview";
  const project: Project = {
    title: r.data.title || "Private preview",
    slug: "preview",
    aliases: "",
    tags: "Private alignment check",
    alt: r.data.alt,
    story: "",
    image,
    thumb: "/media/" + r.asset_id + "/thumb.webp?preview",
    overlay: { image, wcs: sol.wcs, references: [] },
  };
  return (
    <Atlas
      projects={[project]}
      demo={false}
      coverage={skyCoverage([sol.wcs])}
      initial="preview"
      suffix=""
      preview
    />
  );
}
