import { expect, test, type Page } from "@playwright/test";
const dir = process.env.EVIDENCE ? "docs/evidence" : "test-results";
const url = "/atlas?project=orion-wide";
test.beforeEach(async ({ page }) => {
  await page.route("https://alasky.cds.unistra.fr/**", (route) =>
    route.abort(),
  );
});
const ready = async (page: Page) => {
  await expect(page.locator(".chart")).toHaveAttribute("data-photo", "ready");
  await expect(
    page.frameLocator("iframe").locator("[data-reference]"),
  ).toHaveCount(6);
  await page.waitForTimeout(600);
};
test("A01 gallery, story, sky, story and original results", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto("/gallery");
  await page
    .getByRole("heading", { name: "Orion Wide Field" })
    .first()
    .waitFor();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: dir + "/gallery-desktop.png", fullPage: true });
  await page.getByRole("searchbox").fill("m 42");
  await page
    .getByRole("combobox", { name: "Project type" })
    .selectOption("mapped");
  await expect(page.locator("article")).toHaveCount(2);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(0);
  await page.locator("article").first().getByRole("link").click();
  await expect(page.getByText("Simulated date")).toBeVisible();
  expect(requests.filter((r) => /aladin|DSSColor|\.wasm/.test(r))).toEqual([]);
  await page.screenshot({ path: dir + "/story.png" });
  await page.getByText("View on sky").click();
  await ready(page);
  await page.getByText("View project").click();
  await page.locator("article").getByText("Gallery").click();
  await expect(page.getByRole("searchbox")).toHaveValue("m 42");
  await expect(
    page.getByRole("combobox", { name: "Project type" }),
  ).toHaveValue("mapped");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
  await page.getByText("Reset filters").click();
  await page.getByRole("link", { name: /Nightfall/ }).click();
  await expect(page.locator("article").getByText("Gallery only")).toBeVisible();
  await expect(page.getByText("View on sky")).toHaveCount(0);
});
test("A02 overlapping selection, Back, repeated navigation and explicit camera", async ({
  page,
}) => {
  await page.goto(url + "&ra=84&dec=-3.3&fov=14");
  await ready(page);
  await expect(page.locator(".coords")).toContainText("14.00°");
  const mid = page.frameLocator("iframe").locator("polygon").nth(1);
  const box = await mid.boundingBox();
  if (!box) throw Error("Missing footprint");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.32);
  await expect(page.getByText("Choose a frame")).toBeVisible();
  await page.getByRole("button", { name: /Orion Nebula/ }).click();
  await ready(page);
  await expect(page).toHaveURL(/project=orion-core/);
  await page.goBack();
  await ready(page);
  await expect(
    page.getByRole("heading", { name: "Orion Wide Field" }),
  ).toBeVisible();
  await expect(page.locator(".coords")).toContainText("14.00°");
  await page.getByLabel("Footprints").uncheck();
  await expect(mid).toHaveCount(0);
  await page.getByRole("slider").press("Home");
  await expect(page.getByText("0%", { exact: true })).toBeVisible();
  await page.getByRole("slider").press("End");
  for (let k = 0; k < 2; k++) {
    await page.getByText("View project").click();
    await page.getByText("View on sky").click();
    await ready(page);
    await expect(page.locator("iframe")).toHaveCount(1);
  }
});
test("A06 missing WebGL retains HTML archive", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        if (type === "webgl2") return null;
        return Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto(url);
  await expect(page.getByText(/WebGL 2 unavailable/)).toBeVisible();
  await page.getByRole("searchbox").fill("NGC 1976");
  await expect(page.locator(".observation")).toHaveCount(1);
  await page.getByRole("link", { name: "Read Orion Nebula" }).click();
  await expect(page.getByText("Simulated date")).toBeVisible();
});
test("A06 blocked survey retains local projection", async ({ page }) => {
  await page.goto(url);
  await ready(page);
  const live = page.getByLabel("Live DSS2");
  await expect(live).toBeChecked();
  await expect(page.getByText(/Survey tiles unavailable/)).toBeVisible();
  await live.uncheck();
  await expect(page.getByText(/Survey tiles unavailable/)).toHaveCount(0);
  await ready(page);
});
test("A06 missing image retains footprint and can retry", async ({ page }) => {
  await page.route("**/sample/orion-wide.jpg*", (r) => r.abort());
  await page.goto(url);
  await expect(page.getByText(/Image unavailable/)).toBeVisible();
  await expect(page.frameLocator("iframe").locator("polygon")).toHaveCount(2);
  await page.unroute("**/sample/orion-wide.jpg*");
  await page.getByText("Retry").click();
  await ready(page);
});
test("mobile and landscape layout and sheet", async ({ page }) => {
  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [768, 1024],
    [1280, 800],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByText("View project")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    if (width === 390) {
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: dir + "/gallery-phone.png" });
    }
    await page.getByText("View on sky").click();
    await ready(page);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const chart = await page.locator(".chart").boundingBox();
    const field = await page
      .frameLocator("iframe")
      .locator("polygon")
      .first()
      .boundingBox();
    if (!chart || !field) throw Error("Missing sky map");
    expect(field.width).toBeLessThan(chart.width);
    expect(field.height).toBeLessThan(chart.height);
    if (width === 390) {
      await page.screenshot({ path: dir + "/atlas-phone.png" });
      await page.getByText("Projects & layers").click();
      await page.getByRole("button", { name: /Orion Nebula/ }).click();
      await ready(page);
      await expect(
        page.getByRole("heading", { name: "Orion Nebula" }),
      ).toBeVisible();
    }
  }
});
