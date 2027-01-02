import fs from "node:fs";
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import sharp from "sharp";
import { parseEnv } from "node:util";
const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:3000";
const env = {
  ...(fs.existsSync(".env.local")
    ? parseEnv(fs.readFileSync(".env.local", "utf8"))
    : {}),
  ...process.env,
};
const privateValues = Object.entries(env)
  .filter(
    ([k, v]) =>
      /^(DATABASE_URL|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|DIRECT_URL)$/.test(
        k,
      ) && v?.length > 10,
  )
  .map(([, v]) => v);
function inspect(content, label) {
  if (
    /orion-wide|orion-core|Synthetic alignment test|\/sample\/|sb_secret_|postgres(?:ql)?:\/\/|BEGIN PRIVATE KEY|SUPABASE_SERVICE_ROLE_KEY|SIMPLE  = +T/.test(
      content,
    ) ||
    privateValues.some((v) => content.includes(v))
  )
    throw Error("Public content check failed in " + label);
}
const assets = fs
  .readdirSync(".next/static", { recursive: true })
  .filter((f) => /\.(js|css|map)$/.test(f));
for (const f of assets)
  inspect(fs.readFileSync(".next/static/" + f, "utf8"), f);
console.log("Checked browser assets", assets.length);
let count = 0;
for (const f of fs
  .readdirSync("public", { recursive: true })
  .filter((f) => /\.(jpg|webp)$/.test(f))) {
  const meta = await sharp("public/" + f).metadata();
  if (meta.exif || meta.xmp || meta.iptc)
    throw Error("Check embedded metadata " + f);
  count++;
}
console.log("Checked photos", count);
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    hasTouch: true,
  });
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.name));
  const sitemap = await (await p.request.get(origin + "/sitemap.xml")).text();
  expect(sitemap).not.toMatch(/\/admin|\/sample\/|\?preview/);
  const routes = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  );
  const images = new Set();
  for (const path of routes) {
    const res = await p.request.get(origin + path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
    expect(res.headers()["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    const html = await res.text();
    inspect(html, path);
    for (const [src] of html.matchAll(
      /\/media\/[0-9a-f-]{36}\/(?:display\.webp|social\.jpg|atlas\.jpg)/g,
    ))
      images.add(src);
    if (
      /draft_id|owner_id|project_revisions|source\.(jpg|png)|\?preview|verified_at|storage\/v1|site_owners/.test(
        html,
      )
    )
      throw Error("Unexpected private fields " + path);
  }
  console.log("Public routes", routes.length);
  for (const path of images) {
    const res = await p.request.get(origin + path);
    expect(res.status()).toBe(200);
    const meta = await sharp(await res.body()).metadata();
    if (meta.exif || meta.xmp || meta.iptc || meta.space !== "srgb")
      throw Error("Check delivered photo metadata");
    console.log(
      "Checked delivered",
      path.split("/").pop(),
      meta.width,
      meta.height,
    );
    expect((await p.request.get(origin + path + "?preview")).status()).toBe(
      404,
    );
  }
  const notices = await p.request.get(origin + "/notices.txt");
  expect(notices.status()).toBe(200);
  expect(await notices.text()).toContain("GNU LESSER GENERAL PUBLIC LICENSE");
  expect(
    (await p.request.get(origin + "/admin")).headers()["x-robots-tag"],
  ).toContain("noindex");
  expect((await p.request.get(origin + "/admin/export")).status()).toBe(401);
  expect((await p.request.get(origin + "/admin/backup")).status()).toBe(401);
  const violations = [];
  for (const path of [
    "/",
    "/gallery",
    "/gallery/orion",
    "/gallery/sky?project=orion",
    "/guides",
    "/about",
    "/admin",
  ]) {
    await p.goto(origin + path);
    if (path.includes("/sky"))
      await expect(p.locator(".chart")).toHaveAttribute("data-photo", "ready", {
        timeout: 25000,
      });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(700);
    if (path === "/") {
      console.log(
        "Initial image payload",
        await p.evaluate(() =>
          performance
            .getEntriesByType("resource")
            .filter((r) => r.initiatorType === "img")
            .reduce((n, r) => n + r.encodedBodySize, 0),
        ),
      );
      await expect(p.locator(".hero .negative img")).toHaveCount(1);
      await p.keyboard.press("ArrowRight");
      await expect(p.locator(".current img")).toHaveJSProperty(
        "complete",
        true,
      );
      await expect(p.locator(".hero .negative img")).toHaveCount(2);
    }
    const report = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    for (const v of report.violations)
      violations.push([
        path,
        v.id,
        v.nodes.length,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]);
  }
  console.log("Accessibility", JSON.stringify(violations));
  expect(violations.length).toBe(0);
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
