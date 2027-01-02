import { chromium, expect } from "@playwright/test";
import fs from "node:fs";
const dir = ".cache/survey";
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    hasTouch: false,
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
  });
  const tiles = new Set();
  p.on("response", (r) => {
    if (r.ok() && r.url().includes("/DSSColor/") && r.url().endsWith(".jpg"))
      tiles.add(r.url());
  });
  await p.goto(
    (process.env.TEST_ORIGIN || "http://127.0.0.1:3000") +
      "/gallery/sky?project=orion&edges=1",
  );
  await expect(p.locator(".chart")).toHaveAttribute("data-photo", "ready", {
    timeout: 30000,
  });
  await expect.poll(() => tiles.size, { timeout: 30000 }).toBeGreaterThan(2);
  const frame = p.locator("iframe");
  const outline = p
    .frameLocator("iframe")
    .locator('polygon[stroke-dasharray="none"]');
  await expect(outline).toHaveCount(1);
  for (const [name, width, height] of [
    ["desktop", 1440, 900],
    ["portrait", 390, 844],
    ["landscape", 844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(2800);
    const points = await outline.evaluate((el) =>
      Array.from(el.points, (pt) => [pt.x, pt.y]),
    );
    const box = await frame.boundingBox();
    const corners = [0, 24, 48, 72].map((i) => points[i]);
    console.log(
      name,
      box.width,
      box.height,
      corners.map((x) => x.map(Math.round)),
      tiles.size,
    );
    fs.writeFileSync(
      dir + "/" + name + ".json",
      JSON.stringify({ box, corners, tiles: tiles.size }),
    );
    await p.screenshot({ path: dir + "/" + name + "-page.png" });
    // Remove controls from the measurement, leave the projection and viewport intact.
    const style = await p.addStyleTag({
      content:
        ".sky-gallery *:not(iframe):not(:has(iframe)){visibility:hidden!important}",
    });
    for (const amount of [0, 100]) {
      await p
        .getByLabel("Photo opacity", { exact: true })
        .evaluate((el, value) => {
          Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
          ).set.call(el, String(value));
          el.dispatchEvent(new Event("input", { bubbles: true }));
        }, amount);
      await p.waitForTimeout(1400);
      await frame.screenshot({
        path: dir + "/" + name + "-" + amount + ".png",
      });
    }
    await style.evaluate((el) => el.remove());
    for (const [x, y] of corners)
      expect(
        x >= 0 && y >= 0 && x <= box.width && y <= box.height,
      ).toBeTruthy();
  }
} finally {
  await browser.close();
}
