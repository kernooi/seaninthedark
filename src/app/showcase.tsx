"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Crosshair,
  Maximize,
} from "lucide-react";
import type { Project } from "@/lib/data/projects";
import Lightbox from "./lightbox";

const number = (n: number) => String(n).padStart(2, "0");
// Position within the uncropped photo, so the leader follows the subject at every size.
const marks: Record<string, [number, number]> = {
  "rho-ophiuchi": [55.88, 66.98],
  orion: [68, 51],
  andromeda: [50.4, 52.1],
  lagoon: [61.96, 52.24],
  pleiades: [51.82, 50.44],
  rosette: [50.53, 49.89],
};

export default function Showcase({ items }: { items: Project[] }) {
  const [index, setIndex] = useState(0);
  const [visited, setVisited] = useState<number[]>([0]);
  const [full, setFull] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const section = useRef<HTMLElement>(null);
  const p = items[index];
  const count = items.length;
  const choose = useCallback((i: number) => {
    setVisited((v) => (v.includes(i) ? v : [...v, i]));
    setIndex(i);
  }, []);
  function step(amount: number) {
    choose((index + amount + count) % count);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        full ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        (section.current?.getBoundingClientRect().bottom ?? 0) < innerHeight / 2
      )
        return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        choose((index + (e.key === "ArrowLeft" ? -1 : 1) + count) % count);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [count, full, choose, index]);
  if (!p) return null;
  const [first, ...rest] = p.title.split(" ");
  return (
    <section
      ref={section}
      className="hero"
      aria-label="Featured projects"
      aria-roledescription="carousel"
      onTouchStart={(e) => {
        const t = e.touches[0];
        start.current =
          e.touches.length === 1 && !full
            ? { x: t.clientX, y: t.clientY }
            : null;
      }}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const t = e.changedTouches[0],
          dx = t.clientX - start.current.x,
          dy = t.clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5)
          step(dx < 0 ? 1 : -1);
      }}
    >
      {items.map((item, i) => {
        const point = marks[item.slug];
        return (
          <div
            key={item.slug}
            aria-hidden={index !== i}
            className={`exposure ${index === i ? "current" : ""}`}
            data-photo={item.slug}
            data-portrait={
              item.size && item.size[1] > item.size[0] ? "" : undefined
            }
          >
            {visited.includes(i) && (
              <div
                className="negative"
                style={{ aspectRatio: item.size?.join("/") ?? "3/2" }}
              >
                <picture>
                  {item.thumbnail && (
                    <source media="(max-width: 700px)" srcSet={item.thumb} />
                  )}
                  <Image
                    fill
                    unoptimized
                    loading="eager"
                    fetchPriority={index === i ? "high" : "low"}
                    src={item.image}
                    alt={item.alt}
                  />
                </picture>
                {point && item.target && (
                  <span
                    className="annotation"
                    style={{ left: point[0] + "%", top: point[1] + "%" }}
                  >
                    <i />
                    <span>{item.target.name}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div className="wrap hero-inner">
        <div className="intro">
          <div className="eyebrow">
            <span className="ornament" aria-hidden>
              ✦
            </span>{" "}
            Featured photograph
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div key={p.slug} className="legend">
              <h1>
                {first} <em>{rest.join(" ")}</em>
              </h1>
              <p>{p.caption ?? p.tags}</p>
            </div>
          </div>
          <div className="row">
            <Link href={"/gallery/" + p.slug} className="btn primary">
              View project <ArrowRight />
            </Link>
            {p.overlay ? (
              <Link
                href={"/gallery/sky?project=" + p.slug}
                className="btn"
                prefetch={false}
              >
                <Crosshair />
                View on sky
              </Link>
            ) : (
              <button className="btn" onClick={() => setFull(true)}>
                <Maximize /> Full view
              </button>
            )}
          </div>
        </div>
        <div className="controls">
          <div className="stepper row">
            <button
              className="icon"
              aria-label="Previous project"
              onClick={() => step(-1)}
            >
              <ArrowLeft />
            </button>
            <button
              className="icon"
              aria-label="Next project"
              onClick={() => step(1)}
            >
              <ArrowRight />
            </button>
            <span className="counter">
              <b>{number(index + 1)}</b>
              <i />
              {number(count)}
            </span>
          </div>
          <div className="strip" aria-label="Choose a photograph">
            {items.map((item, i) => (
              <button
                key={item.slug}
                onClick={() => choose(i)}
                aria-label={"Show " + item.title}
                aria-pressed={i === index}
              >
                <Image
                  unoptimized
                  fill
                  src={item.thumbnail ?? item.thumb}
                  alt=""
                />
              </button>
            ))}
          </div>
          <a
            className="scroll"
            href="#collection"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById("collection")?.scrollIntoView({
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              });
            }}
          >
            Scroll <ChevronDown />
          </a>
        </div>
      </div>
      {full && <Lightbox photo={p} onClose={() => setFull(false)} />}
    </section>
  );
}
