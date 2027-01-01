"use client";
import Image from "next/image";
import { useState, useEffect, type FormEvent } from "react";
import { Plus, ArrowUpRight, LogOut, Save, Orbit, Check } from "lucide-react";
import {
  blank,
  fields,
  missing,
  integration,
  duration,
  type Fields,
  type Snapshot,
  type Entry,
  type Revision,
} from "@/features/studio/model";

async function post(data: FormData, op = "edit") {
  const r = await fetch("/admin/action?op=" + op, {
    method: "POST",
    body: data,
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Please try again.");
  return result as Snapshot;
}
function Login() {
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setWorking(true);
    try {
      await post(new FormData(e.currentTarget), "login");
      location.reload();
    } catch (err) {
      setError((err as Error).message);
      setWorking(false);
    }
  }
  return (
    <section className="studio wrap login">
      <form onSubmit={login}>
        <div className="eyebrow">Sean in the Dark · Private</div>
        <h1>
          Photo <em>Studio</em>
        </h1>
        <label>
          Email
          <input type="email" autoComplete="username" name="email" required />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            name="password"
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn primary" disabled={working}>
          {working ? "Signing in…" : "Sign in"} <ArrowUpRight />
        </button>
      </form>
      <Image
        src="/photos/pleiades.webp"
        width={1440}
        height={2560}
        alt=""
        unoptimized
        priority
      />
    </section>
  );
}
const tabs = ["Story & image", "Capture", "Sky Gallery", "Review"];
function idOf(d: Revision | undefined) {
  return d?.data.title || "Untitled photograph";
}
function Editor({
  state,
  entry,
  fresh,
  startingTab,
  done,
  updateDirty,
}: {
  state: Snapshot;
  entry?: Entry;
  fresh: boolean;
  startingTab: number;
  done: (s: Snapshot, id: string, msg: string, tab: number) => void;
  updateDirty: (value: boolean) => void;
}) {
  const history = state.revisions.filter((r) => r.project_id === entry?.id);
  const draft = history.find((r) => r.id === entry?.draft_id);
  const media = state.media.find((m) => m.id === draft?.asset_id);
  const solution = state.solutions.find((s) => s.id === draft?.solution_id);
  const [data, setData] = useState<Fields>(() =>
    draft ? fields.strip().parse(draft.data) : blank,
  );
  const [tab, setTab] = useState(startingTab),
    [file, setFile] = useState<File>(),
    [header, setHeader] = useState<File>(),
    [solver, setSolver] = useState(solution?.solver ?? "");
  const [mapped, setMapped] = useState(!!draft?.mapped),
    [verified, setVerified] = useState(!!draft?.verified_at);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [phone, setPhone] = useState(false);
  const [dirty, change] = useState(false);
  const [project] = useState(() => entry?.id ?? crypto.randomUUID());
  const path = "/media/" + media?.id + "/";
  function mark() {
    change(true);
    updateDirty(true);
  }
  function update<K extends keyof Fields>(key: K, val: Fields[K]) {
    mark();
    setData({ ...data, [key]: val });
  }
  function editSession(i: number, patch: Partial<Fields["sessions"][number]>) {
    update(
      "sessions",
      data.sessions.map((s, j) => (i === j ? { ...s, ...patch } : s)),
    );
  }
  const seconds = integration(data.sessions);
  async function send(op: string, revision = entry?.draft_id) {
    if (busy) return;
    if (
      ["archive", "withdraw", "discard", "restore"].includes(op) &&
      !confirm(
        op === "archive"
          ? "Archive this project and remove its public page?"
          : op === "withdraw"
            ? "Withdraw the public photo and its map layer?"
            : "Replace the current draft? Earlier versions stay in History.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set(
        "command",
        JSON.stringify({
          project,
          op,
          expected: entry?.version ?? 0,
          revision,
          data,
          solver,
          mapped,
          verified,
        }),
      );
      if (file) form.set("photo", file);
      if (header) form.set("header", header);
      const result = await post(form);
      const messages: Record<string, string> = {
        publish: "Published",
        save: "Draft saved",
        withdraw: "Withdrawn",
        discard: "Draft reset",
        restore: "Restored as draft",
        archive: "Archived",
        reopen: "Returned to drafts",
      };
      done(result, project, messages[op], tab);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const errors = missing(data, !!media);
  const archived = entry?.archived_at;
  if (archived)
    return (
      <div>
        <h2>{idOf(draft)}</h2>
        <p>This project is archived. Its history is private.</p>
        <button className="btn" onClick={() => send("reopen")}>
          Restore project
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  return (
    <div className="editor">
      <div className="studio-line">
        <h2>{fresh ? "New photograph" : idOf(draft)}</h2>
        <button
          className="btn primary"
          disabled={busy || (!dirty && !fresh)}
          onClick={() => send("save")}
        >
          <Save />
          {busy ? "Working…" : "Save draft"}
        </button>
      </div>
      <div className="studio-line">
        <p className="studio-muted">
          {dirty
            ? "Unsaved changes"
            : entry?.live_id
              ? entry.live_id === entry.draft_id
                ? "Published"
                : "Draft · Earlier revision is live"
              : "Private draft"}
        </p>
        {entry?.live_id && (
          <a
            href={
              "/gallery/" +
              history.find((r) => r.id === entry.live_id)?.data.slug
            }
            target="_blank"
            rel="noreferrer"
          >
            View live ↗
          </a>
        )}
      </div>
      <div className="studio-tabs">
        {tabs.map((t, i) => (
          <button
            key={t}
            aria-pressed={tab === i}
            onClick={() => {
              setTab(i);
              setError("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={busy}>
        {tab === 0 && (
          <>
            <div className="studio-grid">
              <label>
                Title
                <input
                  value={data.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    mark();
                    setData({
                      ...data,
                      title,
                      slug:
                        (!draft && !data.slug) ||
                        (!draft && data.slug === toSlug(data.title))
                          ? toSlug(title)
                          : data.slug,
                    });
                  }}
                />
              </label>
              <label>
                Gallery address
                <input
                  placeholder="pleiades"
                  value={data.slug}
                  onChange={(e) => update("slug", e.target.value)}
                />
              </label>
            </div>
            <label>
              Caption
              <textarea
                rows={2}
                value={data.caption}
                onChange={(e) => update("caption", e.target.value)}
              />
            </label>
            <div className="studio-grid">
              <label>
                Objects and aliases
                <input
                  placeholder="M45 · Seven Sisters · Taurus"
                  value={data.tags}
                  onChange={(e) => update("tags", e.target.value)}
                />
              </label>
              <label>
                Category
                <input
                  placeholder="Star clusters"
                  value={data.category}
                  onChange={(e) => update("category", e.target.value)}
                />
              </label>
            </div>
            <label>
              Story and processing notes
              <textarea
                rows={4}
                value={data.story}
                onChange={(e) => update("story", e.target.value)}
              />
            </label>
            <div className="studio-image">
              {media && (
                <Image
                  unoptimized
                  src={path + "small.webp?preview"}
                  alt={data.alt}
                  width={media.width}
                  height={media.height}
                />
              )}
              <div>
                <label>
                  {media ? "Replace photo" : "Final photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={(e) => {
                      mark();
                      setFile(e.target.files?.[0]);
                      setHeader(undefined);
                      setVerified(false);
                      setMapped(false);
                    }}
                  />
                </label>
                <small>
                  {file
                    ? file.name +
                      " · Save this draft before solving the new photo."
                    : "JPEG or PNG · 24 MiB and 50 MP maximum. A replacement needs a new sky alignment."}
                </small>
              </div>
            </div>
            <label>
              Alt text
              <textarea
                rows={2}
                value={data.alt}
                onChange={(e) => update("alt", e.target.value)}
              />
            </label>
            <div className="studio-grid">
              <label>
                Photo credit
                <input
                  value={data.credit}
                  onChange={(e) => update("credit", e.target.value)}
                />
              </label>
              <label>
                Display order
                <input
                  type="number"
                  min="0"
                  max="9999"
                  value={data.order}
                  onChange={(e) => update("order", Number(e.target.value))}
                />
                <small>
                  Lower numbers come first. The first six appear on Home.
                  Existing photographs rank 50.
                </small>
              </label>
            </div>
            <label>
              Private notes
              <textarea
                value={data.notes}
                onChange={(e) => update("notes", e.target.value)}
              />
            </label>
          </>
        )}
        {tab === 1 && (
          <>
            <div className="studio-line">
              <h3>Imaging sessions</h3>
              <p>
                Integration · {seconds === null ? "Unknown" : duration(seconds)}
              </p>
            </div>
            <p>
              Enter accepted light frames only. Leave a night without groups if
              its exposure time is unknown.
            </p>
            {data.sessions.map((s, i) => (
              <div key={i} className="studio-session">
                <div className="studio-line">
                  <strong>Night {i + 1}</strong>
                  <button
                    onClick={() =>
                      update(
                        "sessions",
                        data.sessions.filter((_, j) => j !== i),
                      )
                    }
                  >
                    Remove night
                  </button>
                </div>
                <div className="studio-grid">
                  <label>
                    Observation date
                    <input
                      type="date"
                      value={s.date}
                      onChange={(e) => editSession(i, { date: e.target.value })}
                    />
                  </label>
                  <label>
                    Rig
                    <input
                      list="rigs"
                      value={s.rig}
                      onChange={(e) => editSession(i, { rig: e.target.value })}
                    />
                  </label>
                </div>
                {s.groups.map((g, k) => (
                  <div className="studio-group" key={k}>
                    {(
                      ["accepted", "seconds", "captured", "filter"] as const
                    ).map((field) => (
                      <label key={field}>
                        {
                          {
                            accepted: "Accepted",
                            seconds: "Seconds",
                            captured: "Captured",
                            filter: "Filter",
                          }[field]
                        }
                        <input
                          type={field === "filter" ? "text" : "number"}
                          min="0"
                          step={field === "seconds" ? "any" : "1"}
                          value={g[field] ?? ""}
                          onChange={(e) =>
                            editSession(i, {
                              groups: s.groups.map((row, j) =>
                                k !== j
                                  ? row
                                  : {
                                      ...row,
                                      [field]:
                                        field === "filter"
                                          ? e.target.value
                                          : field === "captured" &&
                                              !e.target.value
                                            ? null
                                            : Number(e.target.value),
                                    },
                              ),
                            })
                          }
                        />
                      </label>
                    ))}
                    <button
                      onClick={() =>
                        editSession(i, {
                          groups: s.groups.filter((_, j) => k !== j),
                        })
                      }
                    >
                      Remove group
                    </button>
                  </div>
                ))}
                <button
                  className="btn"
                  onClick={() =>
                    editSession(i, {
                      groups: [
                        ...s.groups,
                        { seconds: 1, accepted: 0, captured: null, filter: "" },
                      ],
                    })
                  }
                >
                  <Plus />
                  Add exposure group
                </button>
              </div>
            ))}
            <datalist id="rigs">
              <option value="Canon EOS R6 · 70–200mm f/2.8 · Star Adventurer 2i" />
            </datalist>
            <button
              className="btn"
              onClick={() =>
                update("sessions", [
                  ...data.sessions,
                  { date: "", rig: "", groups: [] },
                ])
              }
            >
              <Plus />
              Add session
            </button>
          </>
        )}
        {tab === 2 && (
          <>
            <h3>Align with DSS2</h3>
            {!media || file ? (
              <p>
                Save a draft with a photo to prepare the exact JPEG for plate
                solving.
              </p>
            ) : (
              <>
                <p>
                  Download this {media.width} × {media.height} JPEG and solve it
                  locally without resizing, rotating or cropping. Import an
                  undistorted ICRS TAN header in degrees.
                </p>
                <a
                  className="btn"
                  href={path + "atlas.jpg?preview"}
                  download={media.id + ".jpg"}
                >
                  Download image to plate solve
                </a>
                <div className="studio-grid">
                  <label>
                    Solving tool
                    <input
                      value={solver}
                      onChange={(e) => {
                        mark();
                        setSolver(e.target.value);
                      }}
                      placeholder="Siril or ASTAP"
                    />
                  </label>
                  <label>
                    Solution file
                    <input
                      type="file"
                      accept=".json,.txt,.wcs,.hdr,.head"
                      onChange={(e) => {
                        mark();
                        setHeader(e.target.files?.[0]);
                        setVerified(false);
                        setMapped(false);
                      }}
                    />
                  </label>
                </div>
                {header ? (
                  <p>Save the draft to check {header.name}.</p>
                ) : solution && draft ? (
                  <>
                    <p>
                      Centre {solution.geometry.center.ra.toFixed(4)}° /{" "}
                      {solution.geometry.center.dec.toFixed(4)}° · Field{" "}
                      {solution.geometry.width.toFixed(2)}° ×{" "}
                      {solution.geometry.height.toFixed(2)}° · Up{" "}
                      {solution.geometry.angle.toFixed(1)}° east of north ·{" "}
                      {solution.wcs.det < 0 ? "Normal" : "Mirrored"} parity
                    </p>
                    <a
                      href={"/admin/map/" + draft.id}
                      target="_blank"
                      rel="noreferrer"
                      className="btn"
                    >
                      <Orbit />
                      Compare with DSS2 <ArrowUpRight />
                    </a>
                    <label className="studio-check">
                      <input
                        type="checkbox"
                        checked={verified}
                        onChange={(e) => {
                          mark();
                          setVerified(e.target.checked);
                          if (!e.target.checked) setMapped(false);
                        }}
                      />
                      I compared the centre and all four corners at different
                      opacities and confirm the stars align.
                    </label>
                    <label className="studio-check">
                      <input
                        type="checkbox"
                        disabled={!verified}
                        checked={mapped}
                        onChange={(e) => {
                          mark();
                          setMapped(e.target.checked);
                        }}
                      />
                      Include this photo in Sky Gallery
                    </label>
                  </>
                ) : (
                  <p>Gallery only. You can publish before adding a solution.</p>
                )}
              </>
            )}
          </>
        )}
        {tab === 3 && (
          <>
            <div className="studio-line">
              <h3>Draft preview</h3>
              <button onClick={() => setPhone(!phone)}>
                {phone ? "Desktop preview" : "Phone preview"}
              </button>
            </div>
            {dirty && (
              <p>
                Save changes before publishing. The preview shows the last saved
                image.
              </p>
            )}
            <div className={"studio-preview " + (phone ? "is-phone" : "")}>
              {media && (
                <Image
                  src={path + "display.webp?preview"}
                  width={media.width}
                  height={media.height}
                  alt={data.alt}
                  unoptimized
                />
              )}
              <div>
                <span className="eyebrow">{data.tags}</span>
                <h3>{data.title}</h3>
                <p>{data.story || data.caption}</p>
                <small>
                  {data.credit} {seconds !== null && duration(seconds)}
                </small>
              </div>
            </div>
            {errors.map((msg) => (
              <p key={msg}>{msg}</p>
            ))}
            {media && (
              <details>
                <summary>Check social crop</summary>
                <Image
                  unoptimized
                  src={path + "social.jpg?preview"}
                  alt=""
                  width={600}
                  height={315}
                />
                <small>
                  Centre crop preview only. This image is not attached to social
                  metadata.
                </small>
              </details>
            )}
            <p>
              {mapped
                ? "This publishes the verified sky layer and the gallery story."
                : "Only the gallery story and photo will be public. Any earlier sky layer will be removed."}
            </p>
            <div className="row flex-wrap">
              <button
                className="btn primary"
                disabled={
                  dirty ||
                  !draft ||
                  !!errors.length ||
                  draft.id === entry?.live_id
                }
                onClick={() => send("publish")}
              >
                <Check />
                {mapped ? "Publish with sky layer" : "Publish gallery only"}
              </button>
              {entry?.live_id && (
                <button
                  className="btn"
                  disabled={dirty}
                  onClick={() => send("withdraw")}
                >
                  Unpublish
                </button>
              )}
            </div>
            {entry && (
              <>
                <h3>Revision history</h3>
                {history.map((r, i) => (
                  <div className="studio-line" key={r.id}>
                    <span>
                      {history.length - i} · {idOf(r)} ·{" "}
                      {new Date(r.created_at)
                        .toISOString()
                        .slice(0, 16)
                        .replace("T", " ")}{" "}
                      UTC {r.id === entry.live_id ? "· Live" : ""}
                    </span>
                    {r.id === entry.draft_id ? (
                      <small>Current</small>
                    ) : (
                      <button
                        disabled={dirty}
                        onClick={() => send("restore", r.id)}
                      >
                        Restore as draft
                      </button>
                    )}
                  </div>
                ))}
                <div className="row flex-wrap">
                  {entry.live_id && entry.draft_id !== entry.live_id && (
                    <button
                      className="btn"
                      disabled={dirty}
                      onClick={() => send("discard")}
                    >
                      Discard draft
                    </button>
                  )}
                  <button
                    className="btn"
                    disabled={dirty}
                    onClick={() => send("archive")}
                  >
                    Archive
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </fieldset>
    </div>
  );
}
function toSlug(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
export default function Studio({ initial }: { initial: Snapshot | null }) {
  const [startingTab, startAt] = useState(0);
  const [state, setState] = useState(initial),
    [id, select] = useState(""),
    [dirty, setDirty] = useState(false),
    [message, notify] = useState("");
  useEffect(() => {
    if (!dirty) return;
    const before = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    const click = (e: MouseEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest("a:not([target]):not([download])") &&
        !confirm("Leave without saving your changes?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", before);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", before);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  if (!state) return <Login />;
  const entry = state.projects.find((p) => p.id === id);
  const choose = (value: string) => {
    if (value === id) return;
    if (!dirty || confirm("Leave without saving your changes?")) {
      setDirty(false);
      startAt(0);
      notify("");
      select(value);
    }
  };
  return (
    <section className="wrap studio dashboard">
      <div className="studio-line">
        <div>
          <div className="eyebrow">Owner access</div>
          <h1>
            Photo <em>Studio</em>
          </h1>
        </div>
        <button
          className="row"
          onClick={async () => {
            if (dirty && !confirm("Sign out without saving?")) return;
            await post(new FormData(), "logout");
            location.replace("/admin");
          }}
        >
          <LogOut />
          Sign out
        </button>
      </div>
      <div className="studio-workspace">
        <div className="studio-library">
          <button className="btn" onClick={() => choose("new")}>
            <Plus />
            New project
          </button>
          {state.projects.map((p) => {
            const d = state.revisions.find((r) => r.id === p.draft_id);
            return (
              <button
                key={p.id}
                aria-pressed={p.id === id}
                onClick={() => choose(p.id)}
              >
                {idOf(d)}
                <small>
                  {p.archived_at
                    ? "Archived"
                    : p.live_id === p.draft_id
                      ? "Published"
                      : p.live_id
                        ? "Unpublished changes"
                        : "Draft"}
                  {!d?.data.alt ? " · Missing alt text" : ""}
                  {d?.solution_id && !d.verified_at ? " · Check alignment" : ""}
                </small>
              </button>
            );
          })}
        </div>
        <div>
          {message && !dirty && (
            <p className="studio-message" role="status">
              {message}
            </p>
          )}
          {id ? (
            <Editor
              key={id + "-" + entry?.version}
              entry={entry}
              fresh={!entry}
              startingTab={startingTab}
              state={state}
              updateDirty={setDirty}
              done={(next, key, msg, tab) => {
                setState(next);
                startAt(tab);
                select(key);
                setDirty(false);
                notify(msg);
              }}
            />
          ) : (
            <div className="studio-start">
              <h2>
                {state.projects.length
                  ? "Continue a project"
                  : "Your next photograph"}
              </h2>
              <p>
                {state.projects.length
                  ? "Choose a project to edit its draft or review past versions."
                  : "Start with a final JPEG or PNG. Drafts stay private until you publish. You can add a sky alignment at any time."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
