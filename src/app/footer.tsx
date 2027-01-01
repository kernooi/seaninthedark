"use client";

import { ArrowUp } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer({ year }: { year: number }) {
  if (usePathname() === "/admin") return null;
  return (
    <footer className="wrap site-footer">
      <div className="footer-rule" aria-hidden="true">
        ✦
      </div>
      <small>© {year} Sean in the Dark</small>
      <nav aria-label="Footer">
        <Link href="/gallery">Gallery</Link>
        <Link href="/gallery/sky" prefetch={false}>
          Sky Gallery
        </Link>
        <Link href="/guides">Guides</Link>
        <Link href="/about">About</Link>
      </nav>
      <button
        type="button"
        className="row back-top"
        onClick={() => {
          document
            .querySelector<HTMLElement>("header .brand")
            ?.focus({ preventScroll: true });
          window.scrollTo({
            top: 0,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
        }}
      >
        Back to top <ArrowUp />
      </button>
    </footer>
  );
}
