import { Editable, pageMeta } from "@/features/writing/public";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const generateMetadata = () => pageMeta("about");
export default function Page() {
  return (
    <Editable id="about">
      <Original />
    </Editable>
  );
}
function Original() {
  return (
    <section className="wrap about detailGrid">
      <div className="about-copy">
        <div className="eyebrow">Astrophotography · Malaysia</div>
        <h1>
          Sean in <em>the Dark</em>
        </h1>
        <p>
          I photograph the night sky from Malaysia. My photographs range from
          wide views of Orion’s belt and sword to the cluster of stars at the
          heart of the Rosette Nebula.
        </p>
        <p>
          My setup starts with a Canon EOS R6, a 70–200mm f/2.8 lens and a
          Sky-Watcher Star Adventurer 2i. The tracker follows the stars as the
          Earth turns.
        </p>
        <div className="row flex-wrap">
          <Link className="btn primary" href="/about/my-journey">
            My Journey <ArrowRight />
          </Link>
          <Link className="btn" href="/about/my-rig">
            My Rig <ArrowRight />
          </Link>
        </div>
      </div>
      <Image
        unoptimized
        loading="eager"
        src="/photos/orion.webp"
        alt="The Horsehead, Flame and Orion nebulae in a single wide field"
        width={2560}
        height={1640}
      />
    </section>
  );
}
