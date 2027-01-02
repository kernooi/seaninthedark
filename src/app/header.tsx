"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Search,
  X,
  ChevronDown,
  BookOpen,
  Camera,
  Images,
  SlidersHorizontal,
  Telescope,
  Orbit,
  ArrowUpRight,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const sections = [
  {
    label: "Gallery",
    href: "/gallery",
    links: [
      {
        label: "Gallery",
        href: "/gallery",
        hint: "Browse photographs",
        icon: Images,
      },
      {
        label: "Sky Gallery",
        href: "/gallery/sky",
        hint: "See photos on the sky",
        icon: Orbit,
      },
    ],
  },
  {
    label: "Guides",
    href: "/guides",
    links: [
      {
        label: "Imaging Guide",
        href: "/guides/imaging",
        hint: "Framing, focus and tracking",
        icon: Camera,
      },
      {
        label: "Processing Guide",
        href: "/guides/processing",
        hint: "Stacking, light and colour",
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    label: "About",
    href: "/about",
    links: [
      {
        label: "My Journey",
        href: "/about/my-journey",
        hint: "How I got into the night sky",
        icon: BookOpen,
      },
      {
        label: "My Rig",
        href: "/about/my-rig",
        hint: "Camera, lens and tracker",
        icon: Telescope,
      },
    ],
  },
];

function Navigation({
  paths,
  path,
  open,
  close,
}: {
  paths: string[];
  path: string;
  open: boolean;
  close: () => void;
}) {
  const [active, setActive] = useState<{
    href: string;
    pinned: boolean;
  } | null>(null);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!active) return;
    function dismiss(e: PointerEvent) {
      if (!nav.current?.contains(e.target as Node)) setActive(null);
    }
    window.addEventListener("pointerdown", dismiss);
    return () => window.removeEventListener("pointerdown", dismiss);
  }, [active]);

  function choose() {
    setActive(null);
    close();
  }

  return (
    <nav
      ref={nav}
      id="navigation"
      className={open ? "open" : ""}
      aria-label="Main"
    >
      <Link
        href="/"
        onClick={choose}
        aria-current={path === "/" ? "page" : undefined}
      >
        Home
      </Link>
      {paths.includes("/journal") && (
        <Link
          href="/journal"
          onClick={choose}
          aria-current={path.startsWith("/journal") ? "page" : undefined}
        >
          Journal
        </Link>
      )}
      {sections
        .filter((s) => paths.includes(s.href))
        .map(({ label, href, links: all }) => {
          const links = all.filter((l) => paths.includes(l.href));
          if (!links.length)
            return (
              <Link key={href} href={href} onClick={choose}>
                {label}
              </Link>
            );
          const expanded = active?.href === href;
          const id = href.slice(1) + "-views";
          return (
            <div
              key={href}
              className="nav-group"
              onPointerEnter={(e) => {
                if (
                  e.pointerType === "mouse" &&
                  matchMedia("(min-width:761px)").matches
                ) {
                  setActive({ href, pinned: false });
                }
              }}
              onPointerLeave={(e) => {
                if (
                  expanded &&
                  e.pointerType === "mouse" &&
                  !e.currentTarget.contains(document.activeElement)
                ) {
                  setActive(null);
                }
              }}
              onBlur={(e) => {
                // Collapsing a mobile section on blur moves the next button before its tap completes.
                if (
                  !open &&
                  expanded &&
                  !e.currentTarget.contains(e.relatedTarget)
                )
                  setActive(null);
              }}
              onKeyDown={(e) => {
                const group = e.currentTarget;
                if (e.key === "Escape" && expanded) {
                  e.stopPropagation();
                  setActive(null);
                  group.querySelector("button")?.focus();
                }
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault();
                  const items = Array.from(
                    group.querySelectorAll<HTMLAnchorElement>(".nav-options a"),
                  );
                  const index = items.findIndex(
                    (item) => item === document.activeElement,
                  );
                  const next =
                    e.key === "ArrowDown"
                      ? (index + 1) % items.length
                      : index <= 0
                        ? items.length - 1
                        : index - 1;
                  setActive({ href, pinned: true });
                  requestAnimationFrame(() => items[next].focus());
                }
              }}
            >
              <Link
                href={href}
                onClick={choose}
                aria-current={
                  path === href
                    ? "page"
                    : path.startsWith(href + "/")
                      ? "true"
                      : undefined
                }
              >
                {label}
              </Link>
              <button
                type="button"
                aria-label={label + " views"}
                aria-expanded={expanded}
                aria-controls={id}
                onClick={() =>
                  setActive(
                    expanded && active.pinned ? null : { href, pinned: true },
                  )
                }
              >
                <ChevronDown />
              </button>
              <div id={id} className="nav-options" inert={!expanded}>
                {links.map(({ label: title, href: url, hint, icon: Icon }) => (
                  <Link
                    key={url}
                    href={url}
                    aria-label={title}
                    prefetch={url === "/gallery/sky" ? false : undefined}
                    onClick={choose}
                    aria-current={path === url ? "page" : undefined}
                  >
                    <Icon />
                    <span>
                      {title}
                      <small>{hint}</small>
                    </span>
                    <ArrowUpRight />
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
    </nav>
  );
}

export default function Header({
  demo,
  paths,
}: {
  demo: boolean;
  paths: string[];
}) {
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  return <PublicHeader paths={paths} demo={demo} path={path} />;
}
function PublicHeader({
  demo,
  path,
  paths,
}: {
  demo: boolean;
  path: string;
  paths: string[];
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    if (!open) return;
    function dismiss(e: Event) {
      if (e.target instanceof Element && !e.target.closest("header")) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        if (open || searching) menu.current?.focus();
        setOpen(false);
        setSearching(false);
        input.current?.blur();
      }
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        setOpen(false);
        setSearching(true);
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, searching]);

  return (
    <header className={path === "/" ? "over-photo" : ""}>
      <div className="wrap bar">
        <Link className="brand" href="/" onClick={() => setOpen(false)}>
          <svg aria-hidden="true" viewBox="0 0 52 52" fill="currentColor">
            <circle
              cx="26"
              cy="26"
              r="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeDasharray="56 9 39 10"
              transform="rotate(-23 26 26)"
            />
            <ellipse
              cx="26"
              cy="26"
              rx="27"
              ry="7"
              fill="none"
              stroke="currentColor"
              transform="rotate(-36 26 26)"
            />
            <path d="M26 4Q27 24 39 26Q27 27 26 48Q25 27 13 26Q25 24 26 4" />
            <circle cx="11" cy="10" r="1.7" />
            <path d="m43 34 1 3 3 1-3 1-1 4-1-4-3-1 3-1z" />
          </svg>
          Sean in the Dark
        </Link>
        <Navigation
          paths={paths}
          key={path + open}
          path={path}
          open={open}
          close={() => setOpen(false)}
        />
        <div className="row actions">
          {process.env.NODE_ENV !== "production" && demo && (
            <span className="demo">Synthetic alignment test</span>
          )}
          {paths.includes("/gallery") && (
            <form
              role="search"
              className={searching ? "quick searching" : "quick"}
              action="/gallery"
              onSubmit={(e) => {
                e.preventDefault();
                const q = input.current?.value.trim();
                setSearching(false);
                input.current?.blur();
                e.currentTarget.reset();
                router.push(
                  q ? "/gallery?q=" + encodeURIComponent(q) : "/gallery",
                );
              }}
            >
              <button
                type="button"
                aria-label="Open search"
                onClick={() => {
                  setOpen(false);
                  setSearching(true);
                  input.current?.focus();
                }}
              >
                <Search />
              </button>
              <input
                ref={input}
                name="q"
                aria-label="Find a photograph"
                placeholder="Search"
                autoComplete="off"
                onBlur={() => setSearching(false)}
              />
              <kbd>/</kbd>
            </form>
          )}
          <button
            ref={menu}
            className="menu"
            aria-label="Menu"
            aria-controls="navigation"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
