import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { library, meta } from "@/features/writing/server";
import { pictures } from "@/features/writing/public";
import { selected } from "@/features/writing/model";
export const metadata = meta(
  "/journal",
  "Journal",
  "Field reports, tutorials and notes from Sean in the Dark.",
);
export default async function Journal() {
  const articles = (await library()).filter((r) => r.live.type === "article");
  if (!articles.length) notFound();
  const photos = await pictures();
  return (
    <section className="wrap archive">
      <div className="eyebrow">Sean in the Dark</div>
      <h1 className="mt-4 mb-10">Journal</h1>
      {articles.map(({ id, live: c, published_at }) => {
        const cover = selected(c, photos)[0];
        return (
          <Link key={id} className="journal-line" href={"/journal/" + c.slug}>
            <div>
              <div className="eyebrow">
                {c.category} · {published_at?.slice(0, 10)}
              </div>
              <h2>{c.title} ↗</h2>
              <p>{c.summary}</p>
            </div>
            {cover && (
              <Image
                unoptimized
                width={540}
                height={360}
                src={cover.thumb}
                alt={cover.alt}
              />
            )}
          </Link>
        );
      })}
    </section>
  );
}
