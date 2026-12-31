import { projects } from "@/lib/data/projects";
import Showcase from "./showcase";
import Gallery from "./gallery/gallery";

export default async function Home() {
  const items = await projects.list();
  return (
    <>
      <Showcase items={items} />
      <Gallery items={items} initialQuery="" initialType="all" home />
    </>
  );
}
