import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ScanLine } from "lucide-react";
import type { Project } from "@/lib/data/projects";
export function PhotoCard({
  photo,
  suffix,
  onClick,
  eager = false,
}: {
  photo: Project;
  suffix: string;
  onClick?: () => void;
  eager?: boolean;
}) {
  return (
    <article>
      <Link
        className="entry"
        href={"/gallery/" + photo.slug + suffix}
        onClick={onClick}
      >
        <div className="thumb">
          <Image
            unoptimized
            loading={eager ? "eager" : "lazy"}
            src={photo.thumb}
            alt={photo.alt}
            width={540}
            height={360}
          />
          {(photo.overlay || photo.mapped) && (
            <span title="In Sky Gallery">
              <ScanLine />
            </span>
          )}
        </div>
        <div className="row justify-between">
          <h3>{photo.title}</h3>
          <ArrowUpRight />
        </div>
        <p>{photo.tags}</p>
      </Link>
    </article>
  );
}
