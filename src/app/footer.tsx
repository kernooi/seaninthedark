"use client";

import { ArrowUp } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer({
  year,
  links,
}: {
  year: number;
  links: [string, string][];
}) {
  if (usePathname().startsWith("/admin")) return null;
  return (
    <footer className="wrap site-footer">
      <div className="footer-rule" aria-hidden="true">
        ✦
      </div>
      <small>
        © {year} Sean in the Dark
        <br />
        <a href="/notices.txt">Sources and licences</a>
      </small>
      <nav aria-label="Footer">
        {links.map(([label, path]) => (
          <Link
            key={path}
            href={path}
            prefetch={path === "/gallery/sky" ? false : undefined}
          >
            {label}
          </Link>
        ))}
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
