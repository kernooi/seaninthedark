import { notFound } from "next/navigation";
import { library, originals, sections } from "@/features/writing/server";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const metadata = { title: "Guides" };

export default async function Guides() {
  const rows = await library();
  const available = sections(rows, false, false);
  if (!available.includes("/guides")) notFound();
  const tutorials = rows.filter(
    (r) => r.live.type === "article" && r.live.category === "Tutorial",
  );
  return (
    <section className="wrap archive">
      <div className="eyebrow">Astrophotography</div>
      <h1 className="mt-4 mb-10">Guides</h1>
      {originals ? (
        <div className="grid gap-10 md:grid-cols-2">
          <Link className="entry" href="/guides/imaging">
            <div className="thumb">
              <Image
                unoptimized
                loading="eager"
                src="/photos/orion-small.webp"
                width={2560}
                height={1640}
                alt="Orion’s belt and sword in a single frame"
              />
            </div>
            <h2 className="row justify-between">
              Imaging Guide <ArrowUpRight />
            </h2>
            <p>
              Plan a composition, focus on a star and check your first exposure.
            </p>
          </Link>
          <Link className="entry" href="/guides/processing">
            <div className="thumb">
              <Image
                unoptimized
                loading="eager"
                src="/photos/pleiades-small.webp"
                width={1440}
                height={2560}
                alt="Wisps of blue dust around the Pleiades"
              />
            </div>
            <h2 className="row justify-between">
              Processing Guide <ArrowUpRight />
            </h2>
            <p>
              Stack your frames and bring out the faint dust around the
              Pleiades.
            </p>
          </Link>
        </div>
      ) : (
        rows
          .filter((r) => r.id === "imaging" || r.id === "processing")
          .map((r) => (
            <Link className="journal-line" key={r.id} href={"/guides/" + r.id}>
              {r.live.title}
            </Link>
          ))
      )}
      {tutorials.map(({ id, live }) => (
        <Link className="journal-line" key={id} href={"/journal/" + live.slug}>
          <h2>{live.title} ↗</h2>
        </Link>
      ))}
    </section>
  );
}
