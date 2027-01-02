import { galleryState } from "@/lib/data/gallery";
import { projects } from "@/lib/data/projects";
import { origin } from "@/features/writing/server";
import Gallery from "./gallery";
export const metadata = {
  title: "Gallery",
  alternates: { canonical: origin() + "/gallery" },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[]>>;
}) {
  const items = await projects.list();
  const initial = galleryState(await searchParams);
  if (!items.length)
    return (
      <div className="wrap py-20">
        <h1>Gallery</h1>
        <p>No public observations yet.</p>
      </div>
    );
  return <Gallery items={items} initial={initial} />;
}
