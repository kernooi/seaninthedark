import { Photo } from "../../lightbox";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { duration } from "@/features/studio/model";
import { ArrowLeft, Crosshair } from "lucide-react";
import { projects, demo } from "@/lib/data/projects";
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string>>;
};
export async function generateMetadata({ params }: Props) {
  return {
    title: (await projects.find((await params).slug))?.title ?? "Unavailable",
  };
}
export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const p = await projects.find(slug);
  if (!p) notFound();
  if (p.slug !== slug) redirect("/gallery/" + p.slug);
  const { q, type } = await searchParams;
  const query = new URLSearchParams();
  if (typeof q === "string" && q) query.set("q", q);
  if (type === "mapped" || type === "landscape") query.set("type", type);
  const suffix = query.size ? "?" + query : "";
  return (
    <article className="wrap detail">
      <Link href={"/gallery" + suffix} className="row">
        <ArrowLeft />
        Gallery
      </Link>
      <div className="detailGrid">
        <Photo photo={p} />
        <div>
          <div className="eyebrow">{p.tags}</div>
          <h1>{p.title}</h1>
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
    </article>
  );
}
