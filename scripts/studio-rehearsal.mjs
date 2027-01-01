import { chromium, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { ownerFile, base, anon, admin, password } from "./local-stack.mjs";
import assert from "node:assert/strict";
import sharp from "sharp";

const origin = "http://127.0.0.1:3000";
process.loadEnvFile(".env.local");
if (
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.STUDIO_URL !== base
) {
  throw Error(
    "The disposable rehearsal requires the local Supabase stack. Hosted projects are excluded.",
  );
}
const credentials = JSON.parse(readFileSync(ownerFile, "utf8"));
const id = randomUUID();
const title = "Pleiades · Synthetic rehearsal";
const slug = "test-" + id;
const secret = "private-" + id;
const nonowner = { email: "test-" + id + "@example.com", password: password() };
const files = new Set();
const auth = async (token, path, init = {}) =>
  fetch(base + path, {
    ...init,
    headers: {
      apikey: anon,
      Authorization: "Bearer " + token,
      ...init.headers,
    },
  });
const stranger = await admin("/auth/v1/admin/users", "POST", {
  ...nonowner,
  email_confirm: true,
});
const browser = await chromium.launch({
  channel:
    process.env.PW_CHANNEL ||
    (process.platform === "win32" ? "chrome" : undefined),
  args: ["--enable-unsafe-swiftshader"],
});
let project;
try {
  const user = await (
    await auth(anon, "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nonowner),
    })
  ).json();
  assert(user.access_token);
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    baseURL: origin,
  });
  const p = await context.newPage();
  p.on("pageerror", (e) => console.error(e.message.slice(0, 200)));
  p.setDefaultTimeout(9000);
  p.on("dialog", (d) => d.accept());
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const field = (name) => p.getByLabel(name, { exact: true });
  const visit = async (path) => fetch(origin + path, { redirect: "manual" });
  const denied = await fetch(origin + "/admin/action", {
    method: "POST",
    headers: { origin },
    body: "test",
  });
  assert.equal(denied.status, 401);
  const nonOwnerLogin = new FormData();
  nonOwnerLogin.set("email", nonowner.email);
  nonOwnerLogin.set("password", nonowner.password);
  assert.equal(
    (
      await fetch(origin + "/admin/action?op=login", {
        method: "POST",
        headers: { origin },
        body: nonOwnerLogin,
      })
    ).status,
    401,
  );
  await p.goto("/admin");
  await field("Email").fill(credentials.email);
  await field("Password").fill(credentials.password);
  await btn("Sign in").click();
  await btn("Add photo").click();
  await field("Title").fill(title);
  await p.getByText("More details and gallery settings").click();
  await field("Gallery address").fill(slug);
  await field("Caption").fill(
    "Synthetic fixture for a local publishing rehearsal.",
  );
  await field("Image description").fill(
    "Simulated Orion field with six synthetic reference stars.",
  );
  await field("Objects and aliases").fill("M45 · test");
  await field("Private notes").fill(secret);
  await p.getByLabel(/Display order/).fill("1");
  await field("Choose photo").setInputFiles("tests/fixtures/orion-wide.jpg");
  await btn("Camera settings").click();
  await btn("Add night").click();
  await field("Rig").fill("Simulated setup");
  await btn("Add exposure group").click();
  await field("Seconds").fill("60");
  await field("Accepted").fill("60");
  await btn("Add exposure group").click();
  await field("Seconds").last().fill("120");
  await field("Accepted").last().fill("30");
  await expect(p.getByText("Total exposure · 2 h")).toBeVisible();
  async function action(button, expected = 200) {
    const wait = p.waitForResponse((r) => r.url().includes("admin/action"));
    await button.click();
    const res = await wait;
    const body = await res.json();
    if (res.status() !== expected)
      throw Error("Unexpected " + res.status() + " " + (body.error || ""));
    if (expected !== 200) return;
    const draft = body.revisions.find((r) => r.data.notes === secret);
    assert(draft);
    project = draft.project_id;
    for (const r of body.revisions)
      if (r.project_id === project && r.asset_id) files.add(r.asset_id);
    const current = body.projects.find((x) => x.id === project);
    await p.waitForTimeout(220);
    return body.revisions.find((r) => r.id === current.draft_id);
  }
  const save = () => action(btn("Save draft"));
  const publish = async (name = "Publish gallery only") => {
    await btn("Review").click();
    return action(btn(name));
  };
  const first = await save();
  const media = "/media/" + first.asset_id + "/";
  assert.equal((await visit(media + "display.webp")).status, 404);
  const privatePage = await visit("/gallery/" + slug);
  assert.equal(privatePage.status, 404);
  assert(!(await privatePage.text()).includes(title));
  for (const token of [anon, user.access_token]) {
    for (const table of [
      "site_owners",
      "projects",
      "project_revisions",
      "sky_solutions",
      "media_assets",
    ]) {
      const r = await auth(token, "/rest/v1/" + table);
      assert(
        [401, 403].includes(r.status) ||
          (r.ok && (await r.json()).length === 0),
        table,
      );
    }
    for (const table of ["site_owners", "projects", "rpc/studio_commit"]) {
      const payload =
        table === "site_owners"
          ? { user_id: stranger.id }
          : table === "projects"
            ? { id: randomUUID() }
            : { project, expected: 1, op: "publish" };
      const r = await auth(token, "/rest/v1/" + table, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      assert(!r.ok, table);
    }
    for (const file of ["display.webp", "source.jpg"]) {
      assert(
        !(
          await auth(
            token,
            "/storage/v1/object/authenticated/studio/" +
              first.asset_id +
              "/" +
              file,
          )
        ).ok,
      );
    }
    const upload = await auth(
      token,
      "/storage/v1/object/studio/" + randomUUID() + "/source.jpg",
      {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: readFileSync("tests/fixtures/orion-wide-small.jpg"),
      },
    );
    assert(!upload.ok);
  }
  console.log("Anonymous and non-owner policy checks passed");
  await expect(p.getByText(/Draft saved/)).toBeVisible();
  await btn("Review").click();
  await p.locator(".studio-preview img").evaluate((img) => img.decode());
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(400);
  await p.screenshot({ path: ".cache/studio-draft.jpg", quality: 86 });
  await p.setViewportSize({ width: 390, height: 844 });
  await p
    .locator(".editor")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await p.waitForTimeout(400);
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await p.screenshot({ path: ".cache/studio-phone.jpg", quality: 85 });
  await p.setViewportSize({ width: 1440, height: 1000 });
  const other = await p.context().newPage();
  await other.goto(origin + "/admin");
  await other
    .locator(".studio-library button")
    .filter({ hasText: title })
    .click();
  await publish();
  await other.getByLabel("Caption").fill("Stale caption");
  await other.getByText("Save draft").click();
  await expect(other.locator("main [role=alert]")).toContainText("Another tab");
  await other.close();
  const live = await visit("/gallery/" + slug);
  assert.equal(live.status, 200);
  const html = await live.text();
  assert(
    html.includes(title) && html.includes("2 h") && !html.includes(secret),
  );
  const publicPage = await browser.newPage({ baseURL: origin });
  await publicPage.goto("/");
  await expect(publicPage.locator(".hero h1")).toHaveText(title);
  await publicPage.goto("/gallery?q=" + slug);
  await publicPage.getByRole("searchbox").fill(title);
  await expect(publicPage.getByRole("heading", { name: title })).toBeVisible();
  await publicPage.close();
  assert.equal((await visit(media + "atlas.jpg")).status, 404);
  assert.equal((await visit(media + "source.jpg")).status, 404);
  for (const file of [
    "thumb.webp",
    "medium.webp",
    "display.webp",
    "fallback.jpg",
    "social.jpg",
  ]) {
    const r = await visit(media + file);
    assert.equal(r.status, 200, file);
    const m = await sharp(Buffer.from(await r.arrayBuffer())).metadata();
    assert(!m.exif && !m.xmp && !m.iptc);
  }
  console.log(
    "Gallery publication, integration, version conflict and media checks passed",
  );
  await btn("Sky Gallery").click();
  await p.getByText("Advanced · Import a manual alignment").click();
  await field("Solving tool").fill("Synthetic TAN");
  const wcs = JSON.parse(readFileSync("tests/fixtures/fields.json", "utf8"))[
    "orion-wide"
  ].wcs;
  const header = async (h) =>
    field("Solution file").setInputFiles({
      name: "field.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(h)),
    });
  await header({ ...wcs, NAXIS1: 1 });
  await action(btn("Save draft"), 400);
  await expect(p.locator("main [role=alert]")).toContainText("Image changed");
  await header(wcs);
  const candidate = await save();
  assert(!candidate.mapped);
  const map = "/admin/map/" + candidate.id;
  assert.equal((await visit(map)).status, 404);
  const comparison = await p.context().newPage();
  await comparison.route("https://alasky.cds.unistra.fr/**", (r) => r.abort());
  await comparison.goto(origin + map);
  await expect(comparison.locator(".chart")).toHaveAttribute(
    "data-photo",
    "ready",
    { timeout: 20000 },
  );
  await comparison.getByRole("slider").fill("50");
  await comparison.close();
  await btn("Sky Gallery").click();
  await p.getByLabel(/I compared/).check();
  await p.getByLabel(/Include this photo/).check();
  await save();
  await publish("Publish to both galleries");
  assert.equal((await visit(media + "atlas.jpg")).status, 200);
  const sky = await (await visit("/gallery/sky")).text();
  assert(sky.includes(media + "atlas.jpg") && !sky.includes(secret));
  const viewer = await context.newPage();
  await viewer.route("https://alasky.cds.unistra.fr/**", (r) => r.abort());
  await viewer.goto(origin + "/gallery/sky?project=" + slug);
  await expect(viewer.locator(".chart")).toHaveAttribute(
    "data-photo",
    "ready",
    { timeout: 20000 },
  );
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [844, 390],
  ]) {
    await viewer.setViewportSize({ width, height });
    await viewer.waitForTimeout(400);
    assert.equal(
      await viewer.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  }
  await viewer.close();
  await btn("Photo details").click();
  await p
    .getByRole("textbox", { name: "Caption", exact: true })
    .fill("A revised sample caption");
  await p.getByText("More details and gallery settings").click();
  await field("Gallery address").fill(slug + "-new");
  assert((await save()).verified_at);
  await publish("Publish to both galleries");
  assert([307, 308].includes((await visit("/gallery/" + slug)).status));
  await btn("Photo details").click();
  await field("Replace photo").setInputFiles({
    name: "fake.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("disguised text"),
  });
  await action(btn("Save draft"), 400);
  assert.equal((await visit(media + "atlas.jpg")).status, 200);
  await field("Replace photo").setInputFiles("tests/fixtures/night-ridge.jpg");
  const replacement = await save();
  assert(!replacement.solution_id && !replacement.mapped);
  assert.equal((await visit(media + "atlas.jpg")).status, 200);
  await publish();
  assert.equal((await visit(media + "atlas.jpg")).status, 404);
  assert.equal((await visit(media + "display.webp")).status, 404);
  await btn("Review").click();
  await p.getByText("Past versions and archive").click();
  await action(btn("Restore as draft").first());
  await publish("Publish to both galleries");
  assert.equal((await visit(media + "atlas.jpg")).status, 200);
  await btn("Review").click();
  await action(btn("Unpublish"));
  assert.equal((await visit("/gallery/" + slug + "-new")).status, 404);
  assert.equal((await visit(media + "display.webp")).status, 404);
  await btn("Review").click();
  await p.getByText("Past versions and archive").click();
  await action(btn("Archive photo"));
  await action(btn("Restore project"));
  await btn("Sign out").click();
  await expect(btn("Sign in")).toBeVisible();
  console.log(
    "Preview, map verification, redirects, replacement, recovery, unpublish and archive checks passed",
  );
} finally {
  await browser.close();
  await admin("/auth/v1/admin/users/" + stranger.id, "DELETE");
  // Only the locally generated rehearsal project and its own test renditions.
  if (project && /^[a-f0-9-]{36}$/.test(project)) {
    const ids = [...files];
    assert(ids.every((x) => /^[a-f0-9-]{36}$/.test(x)));
    const fixtureIds = ids.map((x) => "'" + x + "'").join(",") || "null";
    const sql =
      "begin; do $$ begin if not exists(select from public.project_revisions where project_id='" +
      project +
      "' and data->>'notes'='" +
      secret +
      "') then raise exception 'Not a rehearsal'; end if; end $$; update public.projects set draft_id=null,live_id=null where id='" +
      project +
      "'; delete from public.project_slugs where project_id='" +
      project +
      "'; delete from public.project_revisions where project_id='" +
      project +
      "'; delete from public.projects where id='" +
      project +
      "'; delete from public.sky_solutions where asset_id in (" +
      fixtureIds +
      "); delete from public.media_assets where id in (" +
      fixtureIds +
      "); commit;";
    execFileSync("docker", [
      "exec",
      "supabase_db_seaninthedark",
      "psql",
      "-U",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      sql,
    ]);
    if (ids.length)
      await admin("/storage/v1/object/studio", "DELETE", {
        prefixes: ids.flatMap((x) =>
          [
            "source.jpg",
            "atlas.jpg",
            "display.webp",
            "fallback.jpg",
            "thumb.webp",
            "small.webp",
            "medium.webp",
            "social.jpg",
          ].map((f) => x + "/" + f),
        ),
      });
  }
}
