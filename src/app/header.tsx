"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Images, Orbit, FlaskConical } from "lucide-react";
export default function Header({ demo }: { demo: boolean }) {
  const atlas = usePathname() === "/atlas";
  return (
    <header>
      <div className="wrap bar">
        <Link className="brand" href="/">
          <svg
            aria-hidden="true"
            width="40"
            height="40"
            viewBox="0 0 44 44"
            fill="none"
            stroke="currentColor"
          >
            <ellipse
              cx="22"
              cy="22"
              rx="22"
              ry="10"
              transform="rotate(-37 22 22)"
            />
            <path
              fill="currentColor"
              stroke="none"
              d="M22 2Q23 20 36 22Q23 23 22 42Q20 24 8 22Q21 20 22 2"
            />
            <circle cx="35" cy="9" r="2" fill="currentColor" />
            <circle cx="7" cy="13" r="1.3" fill="currentColor" />
          </svg>
          Personal Sky Atlas
        </Link>
        <nav>
          <Link href="/gallery" aria-current={!atlas ? "page" : undefined}>
            <Images />
            Gallery
          </Link>
          <Link
            prefetch={false}
            href="/atlas"
            aria-current={atlas ? "page" : undefined}
          >
            <Orbit />
            Sky Atlas
          </Link>
        </nav>
        {process.env.NODE_ENV !== "production" && demo && (
          <span className="demo">
            <FlaskConical />
            Synthetic alignment test
          </span>
        )}
      </div>
    </header>
  );
}
