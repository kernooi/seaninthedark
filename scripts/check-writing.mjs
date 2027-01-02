import { chromium, expect } from "@playwright/test";
import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import next from "next";
import { unzipSync } from "fflate";
import { createHash } from "node:crypto";
const asset = randomUUID();
const testBytes = Buffer.from("storage rehearsal");
const testHash = createHash("sha256").update(testBytes).digest("hex");
const files = ["source.png", "atlas.jpg", "stage" + "a".repeat(32) + ".webp"];
const owner = randomUUID();
const records = new Map();
const empty = process.argv.includes("--empty");
process.env.CONTENT_MODE = empty ? "database" : "studio";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://studio.invalid";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "mock";
global.fetch = async (input, init = {}) => {
  const url = new URL(input.url || input);
  const table = url.pathname.split("/").at(-1);
  if (table === "media_assets" && url.searchParams.has("offset"))
    return Response.json([
      { id: asset, renditions: { "atlas.jpg": { digest: testHash } } },
    ]);
  if (url.pathname === "/storage/v1/object/list/studio")
    return Response.json(
      files.map((name) => ({ name, metadata: { size: testBytes.length } })),
    );
  if (
    url.pathname.startsWith(
      "/storage/v1/object/authenticated/studio/" + asset + "/",
    ) &&
    files.includes(table)
  )
    return new Response(testBytes);
  if (table === "user") return Response.json({ id: owner });
  if (table === "site_owners") return Response.json([{ user_id: owner }]);
  if (table === "site_content") return Response.json([...records.values()]);
  if (table === "read_content")
    return Response.json(
      [...records.values()]
        .filter((r) => r.live)
        .map(({ id, live, slugs, published_at }) => ({
          id,
          live,
          slugs,
          published_at,
        })),
    );
  if (table === "write_content") {
    const { item, action, payload, expected } = JSON.parse(init.body);
    const row = records.get(item) ?? {
      id: item,
      version: 0,
      live: null,
      slugs: [],
    };
    if (expected !== row.version)
      return new Response("Stale version", { status: 409 });
    row.version++;
    row.draft = payload;
    if (action === "publish") {
      row.live = payload;
      row.published_at = new Date().toISOString();
      if (payload.slug) row.slugs.push(payload.slug);
    }
    if (action === "withdraw") row.live = null;
    records.set(item, row);
    return Response.json(row);
  }
  return Response.json([]);
};
const app = next({ dev: false });
await app.prepare();
const server = createServer(app.getRequestHandler());
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(6000);
  await p.route("**/*", (r) =>
    r.request().url().startsWith(origin) ? r.continue() : r.abort(),
  );
  const go = (path) => p.goto(origin + path);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const fill = (name, value) => p.getByLabel(name).first().fill(value);
  const publish = async () => {
    await click("Publish");
    await expect(p.getByRole("status")).toHaveText("Published");
  };
  if (empty) {
    await go("/");
    await expect(p.locator("main")).toContainText("No public observations yet");
    await expect(p.locator("nav a:not([href='/']),main img")).toHaveCount(0);
    for (const path of [
      "/journal",
      "/contact",
      "/about/my-rig",
      "/guides/imaging",
      "/gallery/orion",
    ])
      expect((await go(path)).status()).toBe(404);
    expect((await p.request.get(origin + "/admin/export")).status()).toBe(401);
    expect((await p.request.get(origin + "/admin/backup")).status()).toBe(401);
    console.log("Empty database mode passed");
  } else {
    await go("/admin/writing");
    await expect(p).toHaveURL(origin + "/admin");
    await p
      .context()
      .addCookies([{ name: "sky-owner-hosted", value: "test", url: origin }]);
    await go("/admin/writing");
    await click("Add a rig");
    await fill("Rig name", "Travel kit");
    await fill("Components", "Test camera\nTest lens");
    await publish();
    await go("/admin/writing");
    await click("Write an article");
    await fill("Title", "Test article");
    await fill(
      "Page text",
      "## My first shoot\n\n[bad](javascript:alert(1)) ![inert](https://example.invalid/image.jpg)\n\n**Details**",
    );
    await click("Orion Complex");
    await click("The Pleiades").catch(() => click("Pleiades"));
    await click("Travel kit");
    await click("Preview");
    await expect(p.locator(".prose strong")).toHaveText("Details");
    await expect(p.locator(".prose a, .prose img")).toHaveCount(0);
    await click("Save draft");
    await expect(p.getByRole("status")).toHaveText("Draft saved");
    await publish();
    await click("Edit");
    await fill("Journal address", "renamed");
    await publish();
    await go("/journal/test-article");
    await expect(p).toHaveURL(origin + "/journal/renamed");
    await expect(p.locator(".story-images>div")).toHaveCount(2);
    await expect(p.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/journal\/renamed$/,
    );
    await expect(p.locator('meta[property="og:image"]')).toHaveCount(1);
    await p.getByRole("link", { name: /Travel kit/ }).click();
    await expect(p.locator(".gear-note")).toContainText("Test lens");
    await p.setViewportSize({ width: 375, height: 812 });
    for (const path of [
      "/admin/writing",
      "/journal",
      "/journal/renamed",
      "/about/my-rig",
    ]) {
      await go(path);
      await p.evaluate(() => document.fonts.ready);
      if (process.env.EVIDENCE) await p.waitForTimeout(1000);
      if (process.env.EVIDENCE)
        await p.screenshot({
          path: ".cache/m4" + path.replaceAll("/", "-") + ".jpg",
        });
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(375);
    }
    const response = await p.request.get(origin + "/admin/export");
    expect(response.status()).toBe(200);
    expect((await response.json()).writing).toHaveLength(2);
    const zip = await p.request.get(origin + "/admin/backup");
    expect(zip.status()).toBe(200);
    expect(zip.headers()["cache-control"]).toContain("no-store");
    const unpacked = unzipSync(new Uint8Array(await zip.body()));
    const parseFile = (name) =>
      JSON.parse(new TextDecoder().decode(unpacked[name]));
    expect(parseFile("records.json").site_content).toHaveLength(2);
    expect(parseFile("manifest.json").files).toHaveLength(files.length + 1);
    for (const name of files)
      expect(
        createHash("sha256")
          .update(unpacked["studio/" + asset + "/" + name])
          .digest("hex"),
      ).toBe(testHash);
    await go("/admin/writing");
    await p.getByRole("button", { name: /Contact/ }).click();
    await fill("Page text", "[Email me](mailto:owner@example.org)");
    await publish();
    await go("/contact");
    await expect(p.getByRole("link", { name: "Email me" })).toHaveAttribute(
      "href",
      "mailto:owner@example.org",
    );
    const xml = await (await p.request.get(origin + "/sitemap.xml")).text();
    expect(xml).toContain("/journal/renamed");
    expect(xml).not.toMatch(/\/admin|test-article/);
    console.log(
      "Studio, Markdown, two photos, equipment, renamed links, mobile layout and sitemap passed",
    );
  }
} finally {
  await browser.close();
  server.close();
  await app.close();
}
