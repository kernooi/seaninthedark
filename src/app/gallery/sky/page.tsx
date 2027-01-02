import { galleryState, galleryParams } from "@/lib/data/gallery";
import { projects, demo } from "@/lib/data/projects";
import { calibrated } from "@/lib/data/calibrated";
import { skyCoverage } from "@/lib/astronomy/coverage";
import { origin } from "@/features/writing/server";
import Atlas from "../../atlas/viewer";
import "../../atlas/atlas.css";
export const metadata = {
  title: "Sky Gallery",
  alternates: { canonical: origin() + "/gallery/sky" },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[]>>;
}) {
  const params = await searchParams;
  const query = galleryParams(galleryState(params));
  const items = await projects.list();
  const data = (demo ? items : await Promise.all(items.map(calibrated))).filter(
    (p) => p.overlay,
  );
  if (!data.length)
    return (
      <section className="wrap py-20">
        <h1>Sky Gallery</h1>
        <p>No calibrated photographs available.</p>
      </section>
    );
  return (
    <Atlas
      projects={data}
      demo={demo}
      coverage={skyCoverage(data.map((p) => p.overlay!.wcs))}
      initial={typeof params.project === "string" ? params.project : ""}
      suffix={query.size ? "?" + query : ""}
    />
  );
}
