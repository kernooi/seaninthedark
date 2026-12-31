import { Photo } from "../../lightbox";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Crosshair } from "lucide-react";
import { projects } from "@/lib/data/projects";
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
  const p = await projects.find((await params).slug);
  if (!p) notFound();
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
          {p.date && (
            <dl>
              <dt>Simulated date</dt>
              <dd>{p.date}</dd>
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
                "/gallery/sky?project=" + p.slug + (query.size ? "&" + query : "")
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
