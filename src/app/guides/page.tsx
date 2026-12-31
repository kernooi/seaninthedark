import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const metadata = { title: "Guides" };

export default function Guides() {
  return (
    <section className="wrap archive">
      <div className="eyebrow">Astrophotography</div>
      <h1 className="mt-4 mb-10">Guides</h1>
      <div className="grid gap-10 md:grid-cols-2">
        <Link className="entry" href="/guides/imaging">
          <div className="thumb">
            <Image
              unoptimized
              src="/photos/orion.webp"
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
              src="/photos/pleiades.webp"
              width={1440}
              height={2560}
              alt="Wisps of blue dust around the Pleiades"
            />
          </div>
          <h2 className="row justify-between">
            Processing Guide <ArrowUpRight />
          </h2>
          <p>
            Stack your frames and bring out the faint dust around the Pleiades.
          </p>
        </Link>
      </div>
    </section>
  );
}
