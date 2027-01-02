import Image from "next/image";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Archive,
  BookOpen,
  ChevronRight,
  FilePenLine,
  Globe,
  Images,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  X,
  Orbit,
} from "lucide-react";
import type { Snapshot } from "@/features/studio/model";

export type Original = { title: string; slug: string; thumb: string };
const sections = [
  ["Overview", LayoutDashboard],
  ["All photos", Images],
  ["Drafts", FilePenLine],
  ["Published", Globe],
  ["Archived", Archive],
  ["How to use Studio", BookOpen],
] as const;
type Section = (typeof sections)[number][0];

export function Brand() {
  return (
    <div className="studio-brand">
      <Orbit />
      <div>
        Photo Studio<small>Sean in the Dark</small>
      </div>
    </div>
  );
}

export function Workspace({
  notice,
  state,
  originals,
  choose,
  logout,
  children,
  busy,
}: {
  notice: ReactNode;
  state: Snapshot;
  originals: Original[];
  choose: (id: string) => boolean;
  logout: () => void;
  children: ReactNode;
  busy: boolean;
}) {
  const [page, setPage] = useState<Section>("Overview");
  const [query, search] = useState("");
  const [open, toggle] = useState(false);
  const overview = page === "Overview";
  const revisions = new Map(state.revisions.map((r) => [r.id, r]));
  const photos = state.projects.map((p) => {
    const shown = revisions.get(
      page === "Published" && p.live_id ? p.live_id : p.draft_id,
    );
    return {
      id: p.id,
      title: shown?.data.title || "Untitled photograph",
      thumb: shown?.asset_id
        ? "/media/" + shown.asset_id + "/thumb.webp?preview"
        : "",
      archived: !!p.archived_at,
      live: !!p.live_id,
      draft: p.draft_id !== p.live_id,
    };
  });
  const active = photos.filter((p) => !p.archived);
  const drafts = active.filter((p) => p.draft);
  const archived = photos.filter((p) => p.archived);
  const published = active.filter((p) => p.live);
  const counts: Partial<Record<Section, number>> = {
    "All photos": active.length + originals.length,
    Drafts: drafts.length,
    Published: published.length + originals.length,
    Archived: archived.length,
  };
  const list =
    page === "Archived"
      ? archived
      : page === "Drafts"
        ? drafts
        : page === "Published"
          ? published
          : active;
  const matches = (p: { title: string }) =>
    p.title.toLowerCase().includes(query.toLowerCase().trim());
  const cards = list.filter(matches).map((p) => (
    <button className="photo-card" key={p.id} onClick={() => choose(p.id)}>
      <span>
        {p.thumb ? (
          <Image src={p.thumb} alt="" width={600} height={400} unoptimized />
        ) : (
          <Images />
        )}
        <small>
          {p.archived
            ? "Archived"
            : p.live
              ? p.draft
                ? "Live · Draft changes"
                : "Published"
              : "Draft"}
        </small>
      </span>
      <strong>
        {p.title}
        <ChevronRight />
      </strong>
    </button>
  ));
  const builtIn = (page === "Archived" || page === "Drafts" ? [] : originals)
    .filter(matches)
    .map((p) => (
      <a
        key={p.slug}
        className="photo-card"
        href={"/gallery/" + p.slug}
        target="_blank"
        rel="noreferrer"
      >
        <span>
          <Image src={p.thumb} alt="" width={600} height={400} unoptimized />
          <small>Original · View only</small>
        </span>
        <strong>
          {p.title}
          <ArrowUpRight />
        </strong>
      </a>
    ));
  const visible = overview
    ? [...cards, ...builtIn].slice(0, 3)
    : [...cards, ...builtIn];
  function visit(next: Section) {
    if (choose("")) {
      setPage(next);
      search("");
      toggle(false);
      window.scrollTo(0, 0);
    }
  }
  const add = (
    <button
      className="btn primary"
      disabled={busy}
      onClick={() => choose("new")}
    >
      <Plus />
      Add photo
    </button>
  );
  return (
    <section className="studio dashboard">
      <aside className={open ? "expanded" : ""}>
        <div className="studio-line">
          <Brand />
          <button
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            className="studio-menu"
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav aria-label="Studio">
          {sections.map(([label, Icon]) => (
            <button
              key={label}
              disabled={busy}
              aria-current={page === label && !children ? "page" : undefined}
              onClick={() => visit(label)}
            >
              <Icon />
              {label}
              {counts[label] !== undefined && <span>{counts[label]}</span>}
            </button>
          ))}
          <a href="/admin/writing">
            <FilePenLine />
            Writing &amp; equipment
          </a>
          <a href="/" target="_blank" rel="noreferrer">
            <ArrowUpRight />
            View website
          </a>
          <button disabled={busy} onClick={logout}>
            <LogOut />
            Sign out
          </button>
        </nav>
      </aside>
      <div className="studio-main">
        <div className="studio-line studio-bar">
          {children ? (
            <button onClick={() => choose("")} disabled={busy}>
              ← Back to {page.toLowerCase()}
            </button>
          ) : (
            <strong>{page}</strong>
          )}
          <a href="/" target="_blank" rel="noreferrer">
            View website <ArrowUpRight />
          </a>
        </div>
        <div className="studio-content" key={children ? "editor" : page}>
          {notice}
          {children ||
            (page === "How to use Studio" ? (
              <div className="studio-help">
                <h1>How to use Studio</h1>
                <h3>1. Add a photo</h3>
                <p>
                  Choose a finished JPEG or PNG. Give it a title and a short
                  caption. Describe what you see in the image for people using a
                  screen reader.
                </p>
                <h3>2. Save a private draft</h3>
                <p>
                  Save your work before leaving. Find it again in Drafts. When
                  you edit a published photo, visitors still see the previous
                  version until you publish again.
                </p>
                <h3>3. Review and publish</h3>
                <p>
                  Open Review, check the preview and publish to the gallery.
                  Studio checks the stars when you save a photo. A match lets
                  you publish to both galleries. If the match is uncertain, you
                  can still publish in the regular gallery.
                </p>
                <h3>Changing your mind</h3>
                <p>
                  Open a photo and choose Review. Unpublish keeps a private
                  draft. Archive takes the photo off the website and moves it to
                  Archived. You can restore it there. Choose Delete photo only
                  if you want to erase all saved versions permanently.
                </p>
                {!!originals.length && (
                  <p>
                    Photos marked Original are built into the website. You can
                    open their public pages here. Studio edits are available for
                    photos added through Studio.
                  </p>
                )}
                {add}
              </div>
            ) : (
              <>
                {overview ? (
                  <div className="studio-welcome">
                    <h1>
                      Welcome back, <em>Sean</em>
                    </h1>
                    <p>
                      {drafts.length
                        ? "You have " +
                          drafts.length +
                          (drafts.length === 1 ? " draft" : " drafts") +
                          " waiting for you."
                        : "Add your next photograph. It stays private until you publish."}
                    </p>
                    <div className="row flex-wrap">
                      {add}
                      {drafts.length > 0 ? (
                        <button onClick={() => visit("Drafts")}>
                          View drafts <ArrowRight />
                        </button>
                      ) : (
                        <button onClick={() => visit("How to use Studio")}>
                          How it works <ArrowRight />
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="studio-line">
                    <h1>{page}</h1>
                    {add}
                  </div>
                )}
                <div className="studio-line library-head">
                  {overview ? (
                    <>
                      <h3>
                        {active.length ? "Recently updated" : "On your website"}
                      </h3>
                      <button onClick={() => visit("All photos")}>
                        All photos <ArrowRight />
                      </button>
                    </>
                  ) : (
                    <label className="studio-search">
                      <Search />
                      <input
                        type="search"
                        aria-label="Search photos"
                        placeholder="Search by title"
                        value={query}
                        onChange={(e) => search(e.target.value)}
                      />
                    </label>
                  )}
                </div>
                {page === "Drafts" && (
                  <p>
                    Private photos and unpublished edits. If a photo is live,
                    visitors still see the last published version.
                  </p>
                )}
                {page === "Published" && (
                  <p>
                    These photos are on your website. Open a Studio photo to
                    edit it or take it down.
                  </p>
                )}
                {visible.length ? (
                  <div className="studio-library">{visible}</div>
                ) : (
                  <div className="studio-empty">
                    <ImagePlus />
                    <h3>
                      {query ? "No matching photos" : "No photos here yet"}
                    </h3>
                    <p>
                      {query
                        ? "Try another title."
                        : page === "Archived"
                          ? "Photos you archive will appear here for you to restore."
                          : "Add a photo and save a draft to get started."}
                    </p>
                  </div>
                )}
                {builtIn.length > 0 && (
                  <p className="studio-muted">
                    Original photos are built into the website. You can edit
                    photos you add through Studio.
                  </p>
                )}
              </>
            ))}
        </div>
      </div>
    </section>
  );
}
