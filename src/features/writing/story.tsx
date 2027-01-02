import Markdown from "react-markdown";
import Image from "next/image";
import Link from "next/link";
import {
  safeUrl,
  selected,
  type Picture,
  type Content,
  type PublicRow,
} from "./model";
export default function Story({
  item,
  photos,
  rigs = [],
}: {
  item: Content;
  photos: Picture[];
  rigs?: PublicRow[];
}) {
  const images = selected(item, photos);
  const cover = images[0];
  return (
    <div className="reading">
      {item.type !== "equipment" && (
        <div className="eyebrow">
          {item.type === "article" ? item.category : "Sean in the Dark"}
        </div>
      )}
      {item.type === "equipment" ? (
        <>
          <h2>{item.title}</h2>
          <ul>
            {item.parts.filter(Boolean).map((part, i) => (
              <li key={i}>{part}</li>
            ))}
          </ul>
        </>
      ) : (
        <h1>{item.title}</h1>
      )}
      {item.summary && <p className="standfirst">{item.summary}</p>}
      {cover && (
        <Link href={"/gallery/" + cover.slug}>
          <Image
            className="cover-plate"
            width={1500}
            height={950}
            src={cover.image}
            unoptimized
            alt={cover.alt}
          />
        </Link>
      )}
      <div className="prose">
        <Markdown
          skipHtml
          urlTransform={safeUrl}
          disallowedElements={["img"]}
          components={{
            h1: "h2",
            a: ({ href, children }) =>
              href ? (
                <a href={href} rel="noopener noreferrer">
                  {children}
                </a>
              ) : (
                <>{children}</>
              ),
          }}
        >
          {item.body}
        </Markdown>
      </div>
      {item.rigs.map((id) => {
        const rig = rigs.find((r) => r.id === id);
        return (
          rig && (
            <Link key={id} className="btn" href={"/about/my-rig#rig-" + id}>
              {rig.live.title} ↗
            </Link>
          )
        );
      })}
      {images.length > 0 && (
        <section className="story-images">
          <h2>Photographs</h2>
          {images.map((p) => (
            <div key={p.slug}>
              <Link href={"/gallery/" + p.slug}>
                <Image
                  unoptimized
                  src={p.thumb}
                  width={112}
                  height={76}
                  alt={p.alt}
                />
                {p.title}
              </Link>
              {p.mapped && (
                <Link href={"/gallery/sky?project=" + p.slug}>
                  Sky Gallery ↗
                </Link>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
