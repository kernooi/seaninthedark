import { projects } from "@/lib/data/projects";
import Atlas from "./viewer";
import "./atlas.css";
export const metadata = { title: "Sky Atlas" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (typeof params.q === "string" && params.q) query.set("q", params.q);
  if (params.type === "mapped" || params.type === "landscape")
    query.set("type", params.type);
  const data = await projects.list();
  if (!data.length)
    return (
      <section className="wrap py-20">
        <h1>Sky Atlas</h1>
        <p>No public observations yet.</p>
      </section>
    );
  return (
    <Atlas
      projects={data.filter((p) => p.overlay)}
      initial={typeof params.project === "string" ? params.project : ""}
      suffix={query.size ? "?" + query : ""}
    />
  );
}
