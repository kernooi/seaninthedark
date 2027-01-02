"use client";
import Comparison from "../comparison";
import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  Plus,
  ArrowUpRight,
  UploadCloud,
  Save,
  Orbit,
  Check,
  Trash2,
} from "lucide-react";
import {
  blank,
  automaticSolver,
  fields,
  missing,
  integration,
  duration,
  type Fields,
  type Snapshot,
  type Entry,
  type Revision,
} from "@/features/studio/model";

import { Brand, Workspace, type Original } from "./workspace";
async function post(data: FormData, op = "edit") {
  const r = await fetch("/admin/action?op=" + op, {
    method: "POST",
    body: data,
  });
  if (r.status === 413)
    throw Error(
      "The upload is too large for this host. Choose a smaller image and save again.",
    );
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
    <section className="studio login">
      <form onSubmit={login}>
        <Brand />
        <h1>
          Welcome <em>back</em>
        </h1>
        <p>Sign in to manage your photographs and writing.</p>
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
        <Link href="/">← Back to website</Link>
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
const tabs = ["Photo details", "Camera settings", "Sky Gallery", "Review"];
function LocalPreview({ url }: { url: string }) {
  return (
    <Image
      src={url}
      alt="Selected photo"
      width={800}
      height={500}
      unoptimized
    />
  );
}
function idOf(d: Revision | undefined) {
  return d?.data.title || "Untitled photograph";
}
function DeletePhoto({
  title,
  live,
  busy,
  onDelete,
}: {
  title: string;
  live: boolean;
  busy: boolean;
  onDelete: () => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="delete-trigger"
        disabled={busy}
        onClick={() => dialog.current?.showModal()}
      >
        <Trash2 />
        Delete photo
      </button>
      <dialog
        ref={dialog}
        className="delete-dialog"
        aria-labelledby="delete-title"
        aria-describedby="delete-details"
      >
        <Trash2 />
        <h3 id="delete-title">Delete “{title}” permanently?</h3>
        <div id="delete-details">
          {live && (
            <p>
              This will take the published photo off your website immediately.
            </p>
          )}
          <p>
            This deletes the original upload, past versions, notes, gallery
            links and sky placement. Files used by other photos are kept.
          </p>
          <p>
            <strong>You can’t undo this.</strong> You won’t be able to restore
            the photo from Archived.
          </p>
        </div>
        <div className="studio-line">
          <button className="btn" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            className="btn delete-confirm"
            onClick={() => {
              dialog.current?.close();
              void onDelete();
            }}
          >
            Delete permanently
          </button>
        </div>
      </dialog>
    </>
  );
}
function Editor({
  uploadMiB,
  rigs,
  state,
  entry,
  fresh,
  startingTab,
  done,
  updateDirty,
  busy,
  setBusy,
}: {
  uploadMiB: number;
  rigs: string[];
  state: Snapshot;
  entry?: Entry;
  fresh: boolean;
  startingTab: number;
  done: (s: Snapshot, id: string, msg: string, tab: number) => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
  updateDirty: (value: boolean) => void;
}) {
  const history = state.revisions.filter((r) => r.project_id === entry?.id);
  const draft = history.find((r) => r.id === entry?.draft_id);
  const media = state.media.find((m) => m.id === draft?.asset_id);
  const solution = state.solutions.find((s) => s.id === draft?.solution_id);
  const automatic = solution?.solver === automaticSolver;
  const [autoMap, setAutoMap] = useState(true);
  const [data, setData] = useState<Fields>(() =>
    draft ? fields.strip().parse(draft.data) : blank,
  );
  const [tab, setTab] = useState(startingTab),
    [upload, setUpload] = useState<{ file: File; url: string }>(),
    [header, setHeader] = useState<File>(),
    [solver, setSolver] = useState(automatic ? "" : (solution?.solver ?? ""));
  const [stageFile, setStageFile] = useState<File>();
  const [stageLabel, labelStage] = useState("");
  const [stageNote, noteStage] = useState("");
  const file = upload?.file;
  useEffect(
    () => () => {
      if (upload) URL.revokeObjectURL(upload.url);
    },
    [upload],
  );
  const [mapped, setMapped] = useState(!!draft?.mapped),
    [verified, setVerified] = useState(!!draft?.verified_at);
  const [error, setError] = useState(""),
    [phone, setPhone] = useState(false);
  const [dirty, change] = useState(false);
  const [deleting, setDeleting] = useState(false);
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
  function checkUpload(input: HTMLInputElement) {
    const selected = input.files?.[0];
    if (selected && selected.size > uploadMiB * 1024 ** 2) {
      input.value = "";
      setError(
        "This host accepts photos up to " +
          uploadMiB +
          " MiB. Choose a smaller JPEG or PNG. Your draft is unchanged.",
      );
      window.scrollTo(0, 0);
      return;
    }
    setError("");
    return selected;
  }
  const seconds = integration(data.sessions);
  async function send(op: string, revision = entry?.draft_id, nextTab = tab) {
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
    window.scrollTo(0, 0);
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
          autoMap,
          mapped,
          verified,
        }),
      );
      if (stageFile && op === "save") {
        if (!stageLabel.trim())
          throw Error("Give the new processing stage a name in Photo details.");
        form.set("stage", stageFile);
        form.set("stageLabel", stageLabel);
        form.set("stageNote", stageNote);
      }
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
      if (op === "save" && file && autoMap) {
        const saved = result.projects.find((p) => p.id === project);
        messages.save = result.revisions.find((r) => r.id === saved?.draft_id)
          ?.mapped
          ? "Draft saved. Stars matched and Sky Gallery is ready."
          : "Draft saved. No reliable star match. You can still publish in the gallery.";
      }
      done(result, project, messages[op], nextTab);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const errors = missing(
    fields.safeParse(data).data ?? data,
    !!media || !!file,
  );
  const archived = entry?.archived_at;
  const remove = entry && (
    <DeletePhoto
      title={idOf(draft)}
      live={!!entry.live_id}
      busy={busy}
      onDelete={async () => {
        if (busy) return;
        setDeleting(true);
        setBusy(true);
        setError("");
        window.scrollTo(0, 0);
        try {
          const form = new FormData();
          form.set("project", entry.id);
          form.set("version", String(entry.version));
          form.set("confirmation", "permanent");
          const next = await post(form, "delete");
          done(
            next,
            "",
            next.pendingDeletion ? "" : "Photo permanently deleted.",
            0,
          );
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setDeleting(false);
          setBusy(false);
        }
      }}
    />
  );
  if (archived)
    return (
      <div>
        <h2>{idOf(draft)}</h2>
        <p>This photo is archived. Restore it to continue editing privately.</p>
        <div className="studio-line archive-actions">
          <button
            className="btn"
            disabled={busy}
            onClick={() => send("reopen")}
          >
            {deleting ? "Deleting…" : "Restore project"}
          </button>
          {remove}
        </div>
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
          {deleting
            ? "Deleting…"
            : busy
              ? file && autoMap
                ? "Matching stars…"
                : "Working…"
              : "Save draft"}
        </button>
      </div>
      <div className="studio-line">
        <p className="studio-muted">
          {dirty
            ? "Unsaved changes"
            : entry?.live_id
              ? entry.live_id === entry.draft_id
                ? "Published"
                : "Private edits · Previous version still live"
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
        {remove}
      </div>
      <div className="studio-tabs">
        {tabs.map((t, i) => (
          <button
            key={t}
            aria-pressed={tab === i}
            onClick={() => {
              setTab(i);
              window.scrollTo(0, 0);
              setError("");
            }}
          >
            {t}
            {(i === 1 || i === 2) && <small aria-hidden="true">Optional</small>}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={busy}>
        {tab === 0 && (
          <>
            <p>
              Choose a photo and fill in the three fields below. Save a private
              draft when you’re ready.
            </p>
            <div className="studio-image">
              {upload ? (
                <LocalPreview url={upload.url} />
              ) : media ? (
                <Image
                  unoptimized
                  src={path + "small.webp?preview"}
                  alt={data.alt}
                  width={media.width}
                  height={media.height}
                />
              ) : (
                <UploadCloud />
              )}
              <div>
                <label>
                  {media ? "Replace photo" : "Choose photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={(e) => {
                      const selected = checkUpload(e.target);
                      if (!selected) return;
                      mark();
                      setUpload({
                        file: selected,
                        url: URL.createObjectURL(selected),
                      });
                      setStageFile(undefined);
                      update("stages", []);
                      setHeader(undefined);
                      setVerified(false);
                      setMapped(false);
                    }}
                  />
                </label>
                <small>
                  {file
                    ? file.name + " · Ready to save"
                    : "JPEG or PNG · Up to " +
                      uploadMiB +
                      " MiB and 50 megapixels."}
                </small>
              </div>
            </div>

            {file && (
              <label className="studio-check">
                <input
                  type="checkbox"
                  checked={autoMap}
                  onChange={(e) => setAutoMap(e.target.checked)}
                />{" "}
                Automatically place this photo in Sky Gallery if the stars match
              </label>
            )}
            <label>
              Title
              <input
                maxLength={120}
                placeholder="The Pleiades"
                value={data.title}
                onChange={(e) => {
                  const title = e.target.value;
                  mark();
                  setData({
                    ...data,
                    title,
                    slug:
                      !data.slug ||
                      (!entry?.live_id &&
                        !draft?.data.slug &&
                        data.slug === toSlug(data.title))
                        ? toSlug(title)
                        : data.slug,
                  });
                }}
              />
            </label>
            <label>
              Caption
              <textarea
                rows={2}
                placeholder="A short introduction for gallery visitors"
                maxLength={320}
                value={data.caption}
                onChange={(e) => update("caption", e.target.value)}
              />
            </label>
            <label>
              Image description
              <textarea
                rows={2}
                maxLength={600}
                placeholder="Blue stars surrounded by wisps of silver dust"
                value={data.alt}
                onChange={(e) => update("alt", e.target.value)}
              />
            </label>
            <small className="studio-hint">
              Describe what’s visible for people using screen readers.
            </small>
            {media && !file && (
              <details className="studio-options">
                <summary>Processing stages · {data.stages.length} of 8</summary>
                <div>
                  <p>
                    Add earlier versions one at a time. Save each stage, then
                    confirm matching stars and framing to enable the comparison
                    slider. Otherwise visitors can switch between separate
                    images.
                  </p>
                  {data.stages.map((stage, i) => {
                    const edit = (patch: Partial<typeof stage>) =>
                      update(
                        "stages",
                        data.stages.map((item, j) =>
                          i === j ? { ...item, ...patch } : item,
                        ),
                      );
                    const reorder = (step: number) => {
                      const next = [...data.stages];
                      next.splice(i, 1);
                      next.splice(i + step, 0, stage);
                      update("stages", next);
                    };
                    return (
                      <div className="studio-session" key={stage.file}>
                        <Image
                          unoptimized
                          src={path + stage.file + "?preview"}
                          alt={stage.label}
                          width={240}
                          height={160}
                        />
                        <label>
                          Stage {i + 1} name
                          <input
                            maxLength={60}
                            value={stage.label}
                            onChange={(e) => edit({ label: e.target.value })}
                          />
                        </label>
                        <label>
                          Explanation
                          <textarea
                            maxLength={800}
                            value={stage.note}
                            onChange={(e) => edit({ note: e.target.value })}
                          />
                        </label>
                        {media.width === stage.width &&
                        media.height === stage.height ? (
                          <label className="studio-check">
                            <input
                              type="checkbox"
                              checked={stage.aligned}
                              onChange={(e) =>
                                edit({ aligned: e.target.checked })
                              }
                            />
                            I checked that the stars and framing match the final
                            photo. Enable comparison.
                          </label>
                        ) : (
                          <small>
                            Different dimensions. Visitors can switch between
                            the images.
                          </small>
                        )}
                        <div className="studio-line">
                          <button disabled={!i} onClick={() => reorder(-1)}>
                            Move up
                          </button>
                          <button
                            disabled={i === data.stages.length - 1}
                            onClick={() => reorder(1)}
                          >
                            Move down
                          </button>
                          <button
                            onClick={() =>
                              update(
                                "stages",
                                data.stages.filter((_, j) => i !== j),
                              )
                            }
                          >
                            Remove stage
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {data.stages.length < 8 && (
                    <>
                      <label>
                        Add earlier image
                        <input
                          type="file"
                          accept="image/png,image/jpeg"
                          onChange={(e) => {
                            const selected = checkUpload(e.target);
                            if (!selected) return;
                            mark();
                            setStageFile(selected);
                          }}
                        />
                      </label>
                      {stageFile && (
                        <>
                          <small>
                            {stageFile.name} · Save draft to add this image
                          </small>
                          <label>
                            New stage name
                            <input
                              placeholder="Stacked image"
                              value={stageLabel}
                              maxLength={60}
                              onChange={(e) => labelStage(e.target.value)}
                            />
                          </label>
                          <label>
                            Processing explanation
                            <textarea
                              maxLength={800}
                              value={stageNote}
                              onChange={(e) => noteStage(e.target.value)}
                            />
                          </label>
                        </>
                      )}
                    </>
                  )}
                </div>
              </details>
            )}
            <details className="studio-options">
              <summary>More details and gallery settings</summary>
              <div>
                <label>
                  Gallery address
                  <input
                    placeholder="pleiades"
                    maxLength={80}
                    value={data.slug}
                    onChange={(e) => update("slug", e.target.value)}
                  />
                </label>
                <small>
                  Public link · /gallery/{data.slug || "your-photo-title"}
                </small>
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
              </div>
            </details>
            <div className="studio-line">
              <small>
                {errors.length
                  ? "You can finish this later."
                  : "Ready to review."}
              </small>
              <button
                className="btn primary"
                onClick={() => {
                  if (dirty && !errors.length)
                    return send("save", entry?.draft_id, 3);
                  setTab(3);
                  setError("");
                  window.scrollTo(0, 0);
                }}
              >
                {dirty && !errors.length ? "Save and review" : "Review photo"}{" "}
                <ArrowUpRight />
              </button>
            </div>
          </>
        )}
        {tab === 1 && (
          <>
            <div className="studio-line">
              <h3>Imaging sessions</h3>
              <p>
                Total exposure ·{" "}
                {seconds === null ? "Unknown" : duration(seconds)}
              </p>
            </div>
            <p>
              Optional. Add a night to record your equipment and calculate total
              exposure time. Accepted means the frames you kept. Seconds is the
              length of each frame.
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
                    {!!rigs.length && (
                      <small>
                        Pick a saved setup or type your own. This session keeps
                        its own copy.
                      </small>
                    )}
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
              {rigs.map((rig) => (
                <option key={rig} value={rig} />
              ))}
              {!rigs.length && (
                <option value="Canon EOS R6 · 70–200mm f/2.8 · Star Adventurer 2i" />
              )}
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
              Add night
            </button>
          </>
        )}
        {tab === 2 && (
          <>
            <h3>Sky Gallery</h3>
            {!media || file ? (
              <p>
                {file && !autoMap
                  ? "You chose gallery only. Turn on automatic placement in Photo details to match the stars."
                  : "When you save a new photo, Studio looks for matching stars and works out its position, size and rotation. You can skip this tab."}
              </p>
            ) : (
              <>
                {!header &&
                  (!solution ? (
                    <p>
                      There’s no verified position for this photo. You can
                      publish it in the gallery, or replace it with a sharper
                      image to try again.
                    </p>
                  ) : automatic ? (
                    <p>
                      Studio matched the stars and checked the alignment
                      automatically. Publish when you’re ready.
                    </p>
                  ) : null)}
                <details className="studio-options">
                  <summary>Advanced · Import a manual alignment</summary>
                  <div>
                    <p>
                      Download the image below. Open it in a tool like Siril or
                      ASTAP and use plate solving to identify the stars. Upload
                      the resulting coordinate file here and save the draft.
                    </p>
                    <a
                      className="btn"
                      href={path + "atlas.jpg?preview"}
                      download={media.id + ".jpg"}
                    >
                      Download image for alignment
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
                    <details>
                      <summary>Alignment file requirements</summary>
                      <p>
                        Use the original {media.width} × {media.height} download
                        without cropping or rotating. Export an undistorted ICRS
                        TAN header in degrees, up to 128 KiB.
                      </p>
                    </details>
                  </div>
                </details>{" "}
                {header ? (
                  <p>Save the draft to check {header.name}.</p>
                ) : solution && draft ? (
                  <>
                    <details>
                      <summary>Position and scale</summary>
                      <p>
                        Centre {solution.geometry.center.ra.toFixed(4)}° /{" "}
                        {solution.geometry.center.dec.toFixed(4)}° · Field{" "}
                        {solution.geometry.width.toFixed(2)}° ×{" "}
                        {solution.geometry.height.toFixed(2)}° · Up{" "}
                        {solution.geometry.angle.toFixed(1)}° east of north ·{" "}
                        {solution.wcs.det < 0 ? "Normal" : "Mirrored"} parity
                      </p>
                    </details>
                    <a
                      href={"/admin/map/" + draft.id}
                      target="_blank"
                      rel="noreferrer"
                      className="btn"
                    >
                      <Orbit />
                      Compare with DSS2 <ArrowUpRight />
                    </a>
                    {!automatic && (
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
                    )}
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
                ) : null}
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
                Save your draft before publishing. Your changes are still
                private.
              </p>
            )}
            <div className={"studio-preview " + (phone ? "is-phone" : "")}>
              {upload ? (
                <LocalPreview url={upload.url} />
              ) : (
                media && (
                  <Image
                    src={path + "display.webp?preview"}
                    width={media.width}
                    height={media.height}
                    alt={data.alt}
                    unoptimized
                  />
                )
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
            {media && !file && data.stages.length > 0 && (
              <Comparison
                stages={data.stages}
                title={data.title}
                image={path + "display.webp?preview"}
                preview
              />
            )}
            {errors.length > 0 && (
              <div className="studio-todo">
                <strong>Before you publish</strong>
                {errors.map((msg) => (
                  <p key={msg}>{msg}</p>
                ))}
                <button
                  onClick={() => {
                    setTab(0);
                    window.scrollTo(0, 0);
                  }}
                >
                  Finish photo details →
                </button>
              </div>
            )}
            {automatic && verified && !file && !header && (
              <div className="studio-line">
                <label className="studio-check">
                  <input
                    type="checkbox"
                    checked={mapped}
                    onChange={(e) => {
                      mark();
                      setMapped(e.target.checked);
                    }}
                  />
                  Include in Sky Gallery
                </label>
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={"/admin/map/" + draft?.id}
                >
                  Preview on map ↗
                </a>
              </div>
            )}
            {media && !file && (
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
              {file && autoMap
                ? "Save the draft to check for a sky match."
                : mapped
                  ? "This photo will appear in both Gallery and Sky Gallery."
                  : history.find((r) => r.id === entry?.live_id)?.mapped
                    ? "Publishing will remove the previous sky map placement. The photo will stay in the gallery."
                    : "Your photo will appear in the gallery. You can add it to the sky map later."}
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
                {mapped ? "Publish to both galleries" : "Publish gallery only"}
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
                <details className="studio-options">
                  <summary>Past versions and archive</summary>
                  <div>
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
                        Archive photo
                      </button>
                    </div>
                  </div>
                </details>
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
    .slice(0, 80)
    .replace(/^-|-$/g, "");
}
export default function Studio({
  uploadMiB,
  rigs,
  initial,
  originals,
}: {
  uploadMiB: number;
  rigs: string[];
  initial: Snapshot | null;
  originals: Original[];
}) {
  const [busy, setBusy] = useState(false);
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
    if (busy) return false;
    if (value === id) return true;
    if (!dirty || confirm("Leave without saving your changes?")) {
      setDirty(false);
      startAt(0);
      notify("");
      select(value);
      window.scrollTo(0, 0);
      return true;
    }
    return false;
  };
  return (
    <Workspace
      notice={
        !id && (
          <>
            {message && (
              <p className="studio-message" role="status">
                {message}
              </p>
            )}
            {state.pendingDeletion && (
              <div className="studio-line studio-message" role="alert">
                <p>
                  Photo removed from Studio. Some files still need to be deleted
                  from storage.
                </p>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const next = await post(
                        new FormData(),
                        "finish-deletions",
                      );
                      setState(next);
                      notify(
                        next.pendingDeletion
                          ? "File cleanup is incomplete. Please retry."
                          : "File deletion complete.",
                      );
                    } catch (e) {
                      notify((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy ? "Deleting…" : "Retry file deletion"}
                </button>
              </div>
            )}
          </>
        )
      }
      state={state}
      originals={originals}
      choose={choose}
      busy={busy}
      logout={async () => {
        if (dirty && !confirm("Sign out without saving?")) return;
        try {
          await post(new FormData(), "logout");
          setDirty(false);
          setState(null);
        } catch {
          alert("Could not sign out. Please try again.");
        }
      }}
    >
      {id ? (
        <>
          {message && !dirty && (
            <p className="studio-message" role="status">
              {message}
            </p>
          )}

          <Editor
            uploadMiB={uploadMiB}
            rigs={rigs}
            busy={busy}
            setBusy={setBusy}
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
        </>
      ) : null}
    </Workspace>
  );
}
