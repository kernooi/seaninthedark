import { projects } from "@/lib/data/projects";
import Gallery from "./gallery";
export const metadata = { title: "Gallery" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const items = await projects.list();
  const { q, type } = await searchParams;
  if (!items.length)
    return (
      <div className="wrap py-20">
        <h1>Gallery</h1>
        <p>No public observations yet.</p>
      </div>
    );
  return (
    <Gallery
      items={items}
      initialQuery={typeof q === "string" ? q : ""}
      initialType={type === "mapped" || type === "landscape" ? type : "all"}
    />
  );
}
