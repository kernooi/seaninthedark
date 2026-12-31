import { expect, test, type Page } from "@playwright/test";
import { PNG } from "pngjs";
import { mkdirSync, writeFileSync } from "node:fs";
const dir = process.env.EVIDENCE ? "docs/evidence" : "test-results";
const local = "/atlas?project=orion-wide";

test.beforeEach(async ({ page }) => {
  if (!process.env.LIVE_SURVEY) {
    await page.route("https://alasky.cds.unistra.fr/**", (route) =>
      route.abort(),
    );
  }
});

async function settle(page: Page) {
  await expect(page.locator(".chart")).toHaveAttribute("data-photo", "ready");
  await expect(
    page.frameLocator("iframe").locator("[data-reference]"),
  ).toHaveCount(6);
  await page.waitForTimeout(650);
}
async function measure(page: Page, label: string) {
  await settle(page);
  const marks = await page
    .frameLocator("iframe")
    .locator("[data-reference]")
    .evaluateAll((nodes) =>
      nodes.map((el) => [
        Number(el.getAttribute("cx")),
        Number(el.getAttribute("cy")),
      ]),
    );
  if (label === "atlas-desktop") {
    const box = await page.locator("iframe").boundingBox();
    if (!box) throw Error("Missing viewer");
    for (const [index, name] of [
      [0, "centre"],
      [2, "edge"],
    ] as const) {
      const [x, y] = marks[index];
      await page.screenshot({
        path: dir + "/" + name + ".png",
        clip: {
          x: Math.round(box.x + x) - 48,
          y: Math.round(box.y + y) - 48,
          width: 96,
          height: 96,
        },
      });
    }
  }
  const data = PNG.sync.read(await page.locator("iframe").screenshot());
  // Estimate the PSF centroid in screenshot pixels without using the ring (radius 10).
  const stats = marks.map(([x, y]) => {
    let sx = 0,
      sy = 0,
      weight = 0;
    for (let j = Math.floor(y) - 7; j <= y + 7; j++)
      for (let i = Math.floor(x) - 7; i <= x + 7; i++) {
        const dx = i + 0.5 - x,
          dy = j + 0.5 - y;
        if (Math.hypot(dx, dy) > 7) continue;
        const k = (j * data.width + i) * 4;
        const flux = Math.max(
          0,
          Math.min(data.data[k], data.data[k + 1], data.data[k + 2]) - 110,
        );
        sx += dx * flux;
        sy += dy * flux;
        weight += flux;
      }
    expect(weight).toBeGreaterThan(100);
    const dx = sx / weight,
      dy = sy / weight;
    return [dx, dy, Math.hypot(dx, dy)].map((v) => +v.toFixed(3));
  });
  console.log(label, stats);
  await page.screenshot({ path: dir + "/" + label + ".png" });
  return { label, view: await page.locator(".coords").innerText(), stats };
}
test("A03 independent reference stars, zoom, pan and parity", async ({
  page,
}) => {
  mkdirSync(dir, { recursive: true });
  await page.goto(local);
  const results = [await measure(page, "atlas-desktop")];
  await page.getByTitle("Zoom in").click();
  await page.waitForTimeout(500);
  const zoom = await page.locator(".coords").innerText();
  expect(zoom).not.toEqual(results[0].view);
  await page.mouse.move(500, 450);
  await page.mouse.down();
  await page.mouse.move(531, 443, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  results.push(await measure(page, "atlas-zoom"));
  await page.getByRole("button", { name: /Orion Nebula/ }).click();
  results.push(await measure(page, "mirrored"));
  expect(results[1].view).not.toEqual(zoom);
  expect(results[1].view).not.toEqual(results[0].view);
  writeFileSync(
    dir + "/residuals.json",
    JSON.stringify(results, null, 2) + "\n",
  );
  for (const r of results)
    for (const [, , err] of r.stats) expect(err).toBeLessThan(1);
});
test("live DSS2 access", async ({ page }) => {
  test.skip(!process.env.LIVE_SURVEY, "Opt-in network check");
  const tiles: string[] = [];
  page.on("response", (r) => {
    if (r.ok() && r.url().includes("DSSColor/") && r.url().endsWith(".jpg"))
      tiles.push(r.url());
  });
  await page.goto(local);
  await settle(page);
  await expect(page.getByLabel("Live DSS2")).toBeChecked();
  await expect(page.locator(".chart")).toHaveAttribute("data-tiles", "ready", {
    timeout: 30000,
  });
  await settle(page);
  await page.getByRole("slider").press("Home");
  await page.waitForTimeout(3500);
  console.log(tiles.length, tiles.slice(-2));
  expect(tiles.length).toBeGreaterThan(0);
  const shot = PNG.sync.read(await page.locator("iframe").screenshot());
  let lit = 0;
  for (let k = 0; k < shot.data.length; k += 4) if (shot.data[k] > 35) lit++;
  expect(lit).toBeGreaterThan(shot.width * shot.height * 0.06);
});

test("A02 delayed close-up cannot replace the most recent wide field", async ({
  page,
}) => {
  await page.goto(local);
  await settle(page);
  const original = await page.locator("iframe").screenshot();
  let release!: () => void;
  const delayed = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/sample/orion-core.jpg*", async (route) => {
    await delayed;
    await route.continue();
  });
  const pending = page.waitForRequest((r) =>
    r.url().includes("/orion-core.jpg"),
  );
  await page.getByRole("button", { name: /Orion Nebula/ }).click();
  await pending;
  await page.getByRole("button", { name: /Orion Wide Field/ }).click();
  release();
  await settle(page);
  await page.waitForTimeout(1000);
  const final = await page.locator("iframe").screenshot();
  // Compare visible pixels away from the animated Aladin logo.
  function difference(a: Buffer, b: Buffer) {
    const before = PNG.sync.read(a),
      after = PNG.sync.read(b);
    let diff = 0;
    for (let i = 0; i < (before.height - 60) * before.width * 4; i += 4)
      if (Math.abs(before.data[i] - after.data[i]) > 10) diff++;
    return diff;
  }
  expect(difference(original, final)).toBeLessThan(1200);
  await page.getByRole("slider").press("Home");
  await page.waitForTimeout(300);
  expect(
    difference(final, await page.locator("iframe").screenshot()),
  ).toBeGreaterThan(20000);
});
