import { projects } from "@/lib/data/projects";
import { origin } from "@/features/writing/server";
export const metadata = { alternates: { canonical: origin() + "/" } };
import Showcase from "./showcase";
import Gallery from "./gallery/gallery";
export const dynamic = "force-dynamic";

export default async function Home() {
  const items = await projects.list();
  if (!items.length)
    return (
      <section className="wrap archive">
        <h1>Sean in the Dark</h1>
        <p>No public observations yet.</p>
      </section>
    );
  return (
    <>
      <Showcase items={items.slice(0, 6)} />
      <Gallery items={items} home />
    </>
  );
}
