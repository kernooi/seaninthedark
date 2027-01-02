import { webkit, devices, expect } from "@playwright/test";
const browser = await webkit.launch();
try {
  const page = await browser.newPage({
    ...devices["iPhone 13"],
    baseURL: process.env.TEST_ORIGIN || "http://127.0.0.1:3000",
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.name));
  page.setDefaultTimeout(15000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function fits() {
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      )
      .toBeLessThanOrEqual(0);
  }
  await page.goto("/gallery");
  await fits();
  const search = page.getByRole("searchbox", { name: "Search gallery" });
  await search.fill("Orion Complex");
  await page
    .locator(".entry")
    .filter({ hasText: "Orion Complex" })
    .first()
    .tap();
  await expect(
    page.getByRole("heading", { name: "Orion Complex", level: 1 }),
  ).toBeVisible();
  await fits();
  const opener = button("Open full view");
  await opener.focus();
  await opener.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Orion Complex" });
  await expect(dialog).toBeVisible();
  const tree = await dialog.ariaSnapshot();
  for (const item of [
    "Zoom in",
    "Zoom out",
    "Fit to screen",
    "Close full view",
    "Zoom relative to fit",
  ])
    expect(tree).toContain(item);
  await button("Zoom in").tap();
  await button("Zoom in").tap();
  await expect(dialog.locator("output")).toHaveText("169%");
  await page.setViewportSize({ width: 844, height: 390 });
  await fits();
  await button("Fit to screen").tap();
  await expect(dialog.locator("output")).toHaveText("100%");
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  console.log(
    "WebKit gallery, viewer labels, zoom, rotation and focus recovery passed",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/gallery/sky?project=orion");
  await fits();
  await button("Find a photograph").tap();
  const sky = page.getByRole("searchbox", { name: "Search my archive" });
  await expect(sky).toBeFocused();
  await sky.fill("m 31");
  const detail = page.getByRole("link", { name: "Read Andromeda Galaxy" });
  await expect(detail).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await fits();
  await detail.tap();
  await expect(
    page.getByRole("heading", { name: "Andromeda Galaxy", level: 1 }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  console.log("WebKit Sky Gallery HTML navigation passed");
} finally {
  await browser.close();
}
