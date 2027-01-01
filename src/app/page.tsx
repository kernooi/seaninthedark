import { projects } from "@/lib/data/projects";
import Showcase from "./showcase";
import Gallery from "./gallery/gallery";
export const dynamic = "force-dynamic";

export default async function Home() {
  const items = await projects.list();
  return (
    <>
      <Showcase items={items.slice(0, 6)} />
      <Gallery items={items} initialQuery="" initialType="all" home />
    </>
  );
}
