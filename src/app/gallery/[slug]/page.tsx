import Comparison from "../../comparison";
import { galleryState, galleryParams } from "@/lib/data/gallery";
import { cache } from "react";
import { PhotoCard } from "../photo-card";
import { Photo, SharePhoto } from "../../lightbox";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { duration } from "@/features/studio/model";
import { ArrowLeft, Crosshair } from "lucide-react";
import { projects, demo } from "@/lib/data/projects";
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[]>>;
};
const collection = cache(() => projects.list());
const detail = cache(async (slug: string) => {
  const all = await collection();
  return (
    all.find((p) => p.slug === slug) ??
    all.find((p) => p.former?.includes(slug))
  );
});
export async function generateMetadata({ params }: Props) {
  return {
    title: (await detail((await params).slug))?.title ?? "Unavailable",
  };
}
export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const p = await detail(slug);
  if (!p) notFound();
  if (p.slug !== slug) redirect("/gallery/" + p.slug);
  const all = await collection();
  const others = all.filter((item) => item.slug !== slug);
  const similar = others.filter(
    (item) => p.category && item.category === p.category,
  );
  const related = (similar.length >= 2 ? similar : others).slice(0, 3);
  const query = galleryParams(galleryState(await searchParams));
  const suffix = query.size ? "?" + query : "";
  return (
    <article className="wrap detail">
      <div className="project-tools">
        <Link href={"/gallery" + suffix} className="row">
          <ArrowLeft />
          Gallery
        </Link>
        <SharePhoto title={p.title} />
      </div>
      <div className="detailGrid">
        <Photo photo={p} />
        <div>
          <div className="eyebrow">{p.tags}</div>
          <h1>{p.title}</h1>
          {p.caption && p.story !== p.caption && <p>{p.caption}</p>}
          <p>{p.story}</p>
          {p.credit && <p>{p.credit}</p>}
          {(p.date || p.integration != null) && (
            <dl>
              {p.date && (
                <>
                  <dt>{demo ? "Simulated date" : "First session"}</dt>
                  <dd>{p.date}</dd>
                </>
              )}
              {p.integration != null && (
                <>
                  <dt>Integration</dt>
                  <dd>{duration(p.integration)}</dd>
                </>
              )}
              {p.lens && (
                <>
                  <dt>Simulated focal length</dt>
                  <dd>{p.lens}</dd>
                </>
              )}
            </dl>
          )}
          {p.warning && <p>{p.warning}</p>}
          {p.overlay || p.mapped ? (
            <Link
              href={
                "/gallery/sky?project=" +
                p.slug +
                (query.size ? "&" + query : "")
              }
              prefetch={false}
              className="btn primary"
            >
              <Crosshair />
              {p.mapped ? "View in Sky Gallery" : "View on sky"}
            </Link>
          ) : (
            <span className="only">Gallery only</span>
          )}
        </div>
      </div>
      {!!p.stages?.length && (
        <Comparison stages={p.stages} image={p.image} title={p.title} />
      )}
      {related.length > 0 && (
        <section className="more-photos" aria-labelledby="more-title">
          <h2 id="more-title">
            More{" "}
            <em>
              {similar.length >= 2 ? p.category?.toLowerCase() : "photographs"}
            </em>
          </h2>
          <div className="collection">
            {related.map((photo) => (
              <PhotoCard key={photo.slug} photo={photo} suffix={suffix} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
