import { projects } from "@/lib/data/projects";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  pages,
  selected,
  type PublicRow,
  type PageId,
  type Picture,
} from "./model";
import { library, meta, origin, originals, sections } from "./server";
import Story from "./story";
export async function pictures(): Promise<Picture[]> {
  return (await projects.list()).map(
    ({ slug, title, alt, thumb, image, former, mapped, overlay }) => ({
      slug,
      title,
      alt,
      thumb,
      image,
      former,
      mapped: !!(mapped || overlay),
    }),
  );
}
export async function pageMeta(id: PageId) {
  const row = (await library()).find((row) => row.id === id);
  const [label, path] = pages[id];
  if (!row) return { title: label, alternates: { canonical: origin() + path } };
  const c = row.live;
  return meta(
    path,
    c.title,
    c.summary || c.body.slice(0, 155),
    selected(c, await pictures())[0]?.image,
  );
}
export async function Editable({
  id,
  children,
}: {
  id: PageId;
  children?: React.ReactNode;
}) {
  const rows = await library();
  const item = rows.find((r) => r.id === id)?.live;
  const rigs = rows.filter((r) => r.live.type === "equipment");
  if (!item && !sections(rows, false, false).includes(pages[id][1])) notFound();
  const fallback = originals ? (
    children
  ) : (
    <section className="wrap archive">
      <h1>{pages[id][0]}</h1>
      {id === "about" &&
        (["journey", "rig"] as const).map(
          (k) =>
            sections(rows, false, false).includes(pages[k][1]) && (
              <Link key={k} className="btn" href={pages[k][1]}>
                {pages[k][0]}
              </Link>
            ),
        )}
    </section>
  );
  const photos = item || (id === "rig" && rigs.length) ? await pictures() : [];
  return (
    <>
      {item ? (
        <article className="wrap detail">
          <Story item={item} photos={photos} rigs={rigs} />
        </article>
      ) : (
        fallback
      )}
      {id === "about" && rows.some((r) => r.id === "contact") && (
        <div className="wrap pb-10">
          <Link className="btn" href="/contact">
            Get in touch ↗
          </Link>
        </div>
      )}
      {id === "rig" && rigs.length > 0 && (
        <div className="wrap pb-10">
          {[...rigs]
            .sort((a, b) => Number(!!a.live.end) - Number(!!b.live.end))
            .map((r) => (
              <Equipment key={r.id} row={r} photos={photos} />
            ))}
        </div>
      )}
    </>
  );
}
function Equipment({ row, photos }: { row: PublicRow; photos: Picture[] }) {
  const c = row.live;
  return (
    <section id={"rig-" + row.id} className="gear-note">
      <div className="eyebrow">
        {c.end ? "Previous setup" : "Current setup"}{" "}
        {[c.start, c.end].filter(Boolean).join(" – ")}
      </div>

      <Story item={c} photos={photos} />
    </section>
  );
}
export function structured(
  type: "Article" | "ImageObject",
  title: string,
  description: string,
  url: string,
  image?: string,
  date?: string,
) {
  const src = image && new URL(image, origin()).href;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": type,
          name: title,
          headline: type === "Article" ? title : undefined,
          description,
          url: origin() + url,
          image: src,
          contentUrl: type === "ImageObject" ? src : undefined,
          datePublished: date,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
