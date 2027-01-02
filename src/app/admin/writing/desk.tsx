"use client";
import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Plus, Download, Check } from "lucide-react";
import {
  empty,
  pages,
  pathFor,
  categories,
  command,
  type Content,
  type Picture,
  type Row,
  type PageId,
  type PublicRow,
} from "@/features/writing/model";
import defaults from "@/features/writing/defaults.json";
import Story from "@/features/writing/story";
function fresh(
  originals: boolean,
  type: Content["type"],
  id: string = crypto.randomUUID(),
): Row {
  const draft = empty(type, type === "page" ? pages[id as PageId][0] : "");
  if (type === "page" && originals && Object.hasOwn(defaults, id))
    Object.assign(draft, defaults[id as keyof typeof defaults]);
  return { id, version: 0, draft, live: null, slugs: [], published_at: null };
}
const groups = [
  ["article", "Journal", "Write an article"],
  ["equipment", "Equipment", "Add a rig"],
  ["page", "Website pages", ""],
] as const;
export default function Desk({
  initial,
  photos,
  originals,
}: {
  initial: Row[];
  photos: Picture[];
  originals: boolean;
}) {
  const [rows, setRows] = useState(initial);
  const [current, open] = useState<Row>();
  const [dirty, change] = useState(false);
  const [busy, wait] = useState(false);
  const [message, say] = useState("");
  const [preview, show] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const d = current?.draft;
  const rigs = rows.filter(
    (r): r is PublicRow & Row => r.live?.type === "equipment",
  );
  useEffect(() => {
    if (!dirty && !busy) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty, busy]);
  function switchTo(row?: Row) {
    if (busy || (dirty && !confirm("Leave without saving these changes?")))
      return;
    open(row);
    say("");
    change(false);
    show(false);
    window.scrollTo(0, 0);
  }
  function patch(fields: Partial<Content>) {
    if (!current) return;
    open({ ...current, draft: { ...current.draft, ...fields } });
    change(true);
    say("");
  }
  function insert(start: string, finish = "", example = "") {
    const field = editor.current;
    if (!field || !d) return;
    const a = field.selectionStart,
      b = field.selectionEnd;
    const text = d.body.slice(a, b) || example;
    patch({
      body: d.body.slice(0, a) + start + text + finish + d.body.slice(b),
    });
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(a + start.length, a + start.length + text.length);
    });
  }
  async function submit(action: "publish" | "save" | "withdraw") {
    if (!current || busy) return;
    if (
      action === "withdraw" &&
      !confirm(
        "Take this off the website? Your saved draft will stay in Studio.",
      )
    )
      return;
    const check = command.safeParse({
      action,
      item: current.id,
      expected: current.version,
      payload: current.draft,
    });
    if (!check.success) {
      say(check.error.issues[0].message);
      return;
    }
    wait(true);
    say("");
    try {
      const res = await fetch("/admin/action?op=writing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(check.data),
      });
      const saved = await res.json();
      if (!res.ok) throw Error(saved.error || "Please try again.");
      setRows([saved, ...rows.filter((r) => r.id !== saved.id)]);
      open(saved);
      change(false);
      say(
        action === "save"
          ? "Draft saved"
          : action === "publish"
            ? "Published"
            : "Taken offline",
      );
    } catch (err) {
      say((err as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="studio desk wrap">
      {!current || !d ? (
        <>
          <a className="row" href="/admin">
            <ArrowLeft />
            Photo Studio
          </a>
          <h1>
            Writing &amp; <em>equipment</em>
          </h1>
          <p>
            Choose a page to edit, share a story or save the setup you used for
            a shoot.
          </p>
          {groups.map(([type, label, button]) => (
            <section key={type}>
              <div className="studio-line">
                <h2>{label}</h2>
                {button && (
                  <button
                    className="btn primary"
                    onClick={() => switchTo(fresh(originals, type))}
                  >
                    <Plus />
                    {button}
                  </button>
                )}
              </div>
              {(type === "page"
                ? Object.keys(pages).map(
                    (id) =>
                      rows.find((r) => r.id === id) ??
                      fresh(originals, type, id),
                  )
                : rows.filter((r) => r.draft.type === type)
              ).map((row) => (
                <button
                  className="desk-item"
                  key={row.id}
                  onClick={() => switchTo(row)}
                >
                  {type === "page"
                    ? pages[row.id as PageId][0]
                    : row.draft.title || "Untitled"}
                  <small>
                    {row.live
                      ? JSON.stringify(row.live) === JSON.stringify(row.draft)
                        ? "Published"
                        : "Published · Draft changes"
                      : row.version
                        ? "Draft"
                        : originals && Object.hasOwn(defaults, row.id)
                          ? "Original text"
                          : "Hidden"}{" "}
                    →
                  </small>
                </button>
              ))}
            </section>
          ))}
          <section>
            <h2>Keep a copy</h2>
            <p>
              The private ZIP includes Studio uploads, processing stages, photo
              records, writing and private notes. Finish saving before you
              download it. Store it securely. For a smaller copy, download just
              the records.
            </p>
            <a className="btn primary" href="/admin/backup" download>
              <Download />
              Download private ZIP
            </a>{" "}
            <a className="btn" href="/admin/export" download>
              <Download />
              Download records
            </a>
          </section>
        </>
      ) : (
        <>
          <button className="row" onClick={() => switchTo()}>
            <ArrowLeft />
            Writing &amp; equipment
          </button>
          <div className="desk-actions">
            <button
              className="btn"
              aria-pressed={preview}
              onClick={() => {
                show(!preview);
                window.scrollTo(0, 0);
              }}
            >
              {preview ? "Edit" : "Preview"}
            </button>
            <button
              className="btn"
              disabled={busy}
              onClick={() => submit("save")}
            >
              Save draft
            </button>
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => submit("publish")}
            >
              <Check />
              Publish
            </button>
            <div role="status">
              {message || (dirty ? "Unsaved changes" : "")}
            </div>
          </div>
          {preview ? (
            <>
              <small>Private preview</small>

              <Story item={d} photos={photos} rigs={rigs} />
            </>
          ) : (
            <fieldset disabled={busy}>
              <div className="eyebrow">
                {d.type === "page"
                  ? pages[current.id as PageId][0]
                  : d.type === "article"
                    ? "Journal"
                    : "Equipment"}
              </div>
              <label>
                {d.type === "equipment" ? "Rig name" : "Title"}
                <input
                  maxLength={120}
                  value={d.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    const slug = (s: string) =>
                      s
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .slice(0, 100)
                        .replace(/^-|-$/g, "");
                    patch({
                      title,
                      ...(d.type === "article" &&
                      !current.version &&
                      d.slug === slug(d.title)
                        ? { slug: slug(title) }
                        : {}),
                    });
                  }}
                />
              </label>
              {d.type === "article" && (
                <>
                  <label>
                    Article type
                    <select
                      value={d.category}
                      onChange={(e) =>
                        patch({
                          category: e.target.value as Content["category"],
                        })
                      }
                    >
                      {categories.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Journal address
                    <small>
                      Use lowercase letters, numbers and hyphens. Old links will
                      follow a published rename.
                    </small>
                    <input
                      value={d.slug}
                      placeholder="processing-the-pleiades"
                      onChange={(e) => patch({ slug: e.target.value })}
                    />
                  </label>
                </>
              )}
              {d.type === "equipment" && (
                <>
                  <label>
                    Components
                    <small>
                      One item per line. Include the camera, optics and mount.
                      Each photo session keeps a copy of this setup.
                    </small>
                    <textarea
                      rows={4}
                      value={d.parts.join("\n")}
                      onChange={(e) =>
                        patch({ parts: e.target.value.split("\n") })
                      }
                    />
                  </label>
                  <label>
                    In use since
                    <input
                      type="date"
                      value={d.start}
                      onChange={(e) => patch({ start: e.target.value })}
                    />
                  </label>
                  <label>
                    Retired on<small>Leave blank for current equipment.</small>
                    <input
                      type="date"
                      value={d.end}
                      onChange={(e) => patch({ end: e.target.value })}
                    />
                  </label>
                </>
              )}
              <label>
                Short introduction
                <input
                  value={d.summary}
                  maxLength={320}
                  onChange={(e) => patch({ summary: e.target.value })}
                />
              </label>
              <div>
                <div className="desk-tools">
                  <button onClick={() => insert("\n## ", "\n", "Heading")}>
                    Heading
                  </button>
                  <button onClick={() => insert("**", "**", "Bold text")}>
                    <b>Bold</b>
                  </button>
                  <button onClick={() => insert("*", "*", "Italic text")}>
                    <i>Italic</i>
                  </button>
                  <button onClick={() => insert("\n- ", "", "List item")}>
                    List
                  </button>
                  <button
                    onClick={() => {
                      const url = prompt(
                        "Enter an https:// or mailto: address",
                      );
                      if (url) insert("[", "](" + url + ")", "Link text");
                    }}
                  >
                    Link
                  </button>
                </div>
                <label>
                  {d.type === "equipment" ? "Practical notes" : "Page text"}
                  <textarea
                    ref={editor}
                    rows={12}
                    maxLength={50000}
                    value={d.body}
                    onChange={(e) => patch({ body: e.target.value })}
                  />
                </label>
                <small>
                  Use the buttons to format selected words. For contact details,
                  use Link with mailto: followed by your public email.
                </small>
              </div>
              <div>
                <h3>Linked photographs</h3>
                <small>
                  The first selection is the cover. Choose again to remove it.
                </small>
                <div className="desk-tools">
                  {photos.map((photo) => {
                    const existing = d.photos.find(
                      (k) => photo.slug === k || photo.former?.includes(k),
                    );
                    return (
                      <button
                        key={photo.slug}
                        aria-pressed={!!existing}
                        onClick={() =>
                          patch({
                            photos: existing
                              ? d.photos.filter((x) => x !== existing)
                              : [...d.photos, photo.slug],
                          })
                        }
                      >
                        {existing ? d.photos.indexOf(existing) + 1 + ". " : ""}
                        {photo.title}
                      </button>
                    );
                  })}
                </div>
              </div>
              {d.type !== "equipment" && !!rigs.length && (
                <div>
                  <h3>Related equipment</h3>
                  <div className="desk-tools">
                    {rigs.map((r) => (
                      <button
                        key={r.id}
                        aria-pressed={d.rigs.includes(r.id)}
                        onClick={() =>
                          patch({
                            rigs: d.rigs.includes(r.id)
                              ? d.rigs.filter((x) => x !== r.id)
                              : [...d.rigs, r.id],
                          })
                        }
                      >
                        {r.live.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </fieldset>
          )}
          {current.live && (
            <div className="studio-line">
              <a
                href={pathFor(current.id, current.live)}
                target="_blank"
                rel="noreferrer"
              >
                Open published page ↗
              </a>
              <button
                className="btn"
                disabled={busy || dirty}
                onClick={() => submit("withdraw")}
              >
                {originals && Object.hasOwn(defaults, current.id)
                  ? "Restore original page"
                  : "Take offline"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
