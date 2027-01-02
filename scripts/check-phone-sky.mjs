import { webkit, devices, expect } from "@playwright/test";
import fs from "node:fs";
const dir = ".cache/phone";
fs.mkdirSync(dir, { recursive: true });
const browser = await webkit.launch();
try {
  const p = await browser.newPage({
    ...devices["iPhone 13"],
    deviceScaleFactor: 1,
    baseURL: process.env.TEST_ORIGIN || "http://127.0.0.1:3000",
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().includes("hips2fits")) console.log("survey", r.status());
  });
  const map = p.locator(".mobile-sky");
  await p.goto("/gallery/sky?project=orion");
  await expect(map).toBeVisible({ timeout: 15000 });
  for (const [name, width, height] of [
    ["portrait", 390, 844],
    ["landscape", 844, 390],
  ]) {
    const previous = await map
      .locator(".survey-cutout")
      .first()
      .getAttribute("src", { timeout: 100 })
      .catch(() => null);
    await p.setViewportSize({ width, height });
    await expect(p.locator(".chart")).toHaveAttribute("data-photo", "ready", {
      timeout: 15000,
    });
    await expect(map.locator(".survey-cutout")).toHaveCount(1, {
      timeout: 24000,
    });
    if (previous)
      await expect(map.locator(".survey-cutout")).not.toHaveAttribute(
        "src",
        previous,
        { timeout: 22000 },
      );
    await p.waitForTimeout(500);
    const corners = await map
      .locator('img[src="/sky/orion.jpg"]')
      .evaluate((el) => {
        const m = new DOMMatrix(el.style.transform),
          w = el.width,
          h = el.height;
        return [
          [0, 0],
          [w, 0],
          [w, h],
          [0, h],
        ].map(([x, y]) => {
          const a = m.transformPoint(new DOMPoint(x, y));
          return [a.x / a.w, a.y / a.w];
        });
      });
    fs.writeFileSync(dir + "/" + name + ".json", JSON.stringify({ corners }));
    await p.screenshot({ path: dir + "/" + name + "-page.png" });
    const style = await p.addStyleTag({
      content: ".sky-gallery .chart > :not(.host){visibility:hidden!important}",
    });
    for (const value of ["0", "100"]) {
      await p.getByLabel("Photo opacity", { exact: true }).fill(value);
      await p.waitForTimeout(250);
      await map.screenshot({ path: dir + "/" + name + "-" + value + ".png" });
    }
    await style.evaluate((el) => el.remove());
    const box = await map.boundingBox();
    for (const [x, y] of corners)
      expect(
        x >= 0 && y >= 0 && x <= box.width && y <= box.height,
      ).toBeTruthy();
    console.log(name, "fitted");
  }
  await p.route("**/hips2fits?*", (r) => r.abort());
  for (let i = 0; i < 24; i++) {
    const shots = p.locator(".sky-dock button[aria-pressed]");
    await shots.nth(i % 6).tap();
    await expect(p.locator(".chart")).toHaveAttribute("data-photo", "ready", {
      timeout: 10000,
    });
    await p.getByTitle("Zoom in", { exact: true }).tap();
    await p.getByTitle("Zoom out", { exact: true }).tap();
    if (i % 6 === 0)
      await p.setViewportSize(
        i % 12 ? { width: 844, height: 390 } : { width: 390, height: 844 },
      );
    expect(await map.locator("img").count()).toBeLessThanOrEqual(4);
  }
  expect(errors).toEqual([]);
  await expect(p.locator("iframe")).toHaveCount(0);
  console.log("24 photo switches, rotation and zoom cycles passed");
} finally {
  await browser.close();
}
