import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { demo } from "@/lib/data/projects";
import { portfolio } from "@/lib/data/portfolio";
import styles from "./feature.module.css";

type FeatureProps = {
  section: "Guides" | "About";
  title: string;
  intro: string;
  photo: string;
  sections: [heading: string, text: string][];
  next: { href: string; label: string };
};

export default function Feature({
  section,
  title,
  intro,
  photo,
  sections,
  next,
}: FeatureProps) {
  const image = portfolio.find((item) => item.slug === photo);
  if (!image?.size) throw new Error(`Missing feature photograph: ${photo}`);
  const [first, last] = title.split(" ");
  return (
    <article className="wrap detail">
      <Link className="row" href={section === "Guides" ? "/guides" : "/about"}>
        <ArrowLeft /> {section}
      </Link>
      <div className={styles.content}>
        <div className={styles.lead}>
          <h1>
            {first} <em>{last}</em>
          </h1>
          <p>{intro}</p>
        </div>
        <figure className={styles.plate}>
          <Image
            unoptimized
            loading="eager"
            src={image.image}
            alt={image.alt}
            width={image.size[0]}
            height={image.size[1]}
          />
          <figcaption>
            <Link
              className="row"
              href={demo ? "/gallery" : "/gallery/" + photo}
            >
              {image.title} <ArrowUpRight />
            </Link>
            <span>{image.tags}</span>
          </figcaption>
        </figure>
        <div className={styles.copy}>
          {sections.map(([heading, text], index) => (
            <section key={heading}>
              {section === "Guides" && (
                <span aria-hidden="true">0{index + 1}</span>
              )}
              <div>
                <h2>{heading}</h2>
                <p>{text}</p>
              </div>
            </section>
          ))}
          <Link className="btn" href={next.href}>
            {next.label} <ArrowRight />
          </Link>
        </div>
      </div>
    </article>
  );
}
