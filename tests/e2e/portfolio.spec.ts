import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });
test("Sky Gallery search, fallback and shared framing", async ({ page }) => {
  await page.route("https://alasky.cds.unistra.fr/**", (r) => r.abort());
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.shared = text;
        },
      },
    });
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const chart = page.locator(".chart");
  const plates = new Set<string>();
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/sky/") && path.endsWith(".jpg")) plates.add(path);
  });
  await page.goto("/gallery/sky?project=orion&category=Nebulae");
  test.skip(
    !(await page.locator(".sky-gallery").count()),
    "Requires the public portfolio",
  );
  await expect(chart).toHaveAttribute("data-photo", "ready");
  expect(plates.has("/sky/orion.jpg")).toBeTruthy();
  expect(plates.has("/sky/andromeda.jpg")).toBeFalsy();
  await button("Use star chart").tap();
  await expect(chart).toHaveAttribute("data-photo", "ready");
  await button("Find a photograph").tap();
  const search = page.getByRole("searchbox", { name: "Search my archive" });
  await expect(search).toBeFocused();
  await search.fill("m 31");
  await expect(page.locator(".observation")).toHaveCount(1);
  await search.press("Enter");
  await expect(page.locator(".sky-caption")).toContainText("Andromeda Galaxy");
  await expect(chart).toHaveAttribute("data-photo", "ready");
  await expect(page.locator(".coords")).toContainText("10.74");
  await page.getByLabel("Photo opacity", { exact: true }).fill("48");
  await button("Projects and layers").tap();
  await page.getByLabel("Grid", { exact: true }).check();
  await button("Share view").tap();
  const shared = async () =>
    new URL((await page.locator("body").getAttribute("data-shared"))!);
  await expect(page.locator("body")).toHaveAttribute(
    "data-shared",
    /project=andromeda/,
  );
  const link = await shared();
  expect(link.searchParams.has("fov")).toBeFalsy();
  expect(link.searchParams.has("category")).toBeFalsy();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(link.href);
  await expect(chart).toHaveAttribute("data-photo", "ready");
  await expect(page.getByLabel("Photo opacity", { exact: true })).toHaveValue(
    "48",
  );
  await page.getByTitle("Zoom in", { exact: true }).click();
  await expect(page).toHaveURL(/fov=/);
  await button("Projects and layers").click();
  await expect(page.getByLabel("Grid", { exact: true })).toBeChecked();
  await button("Share view").click();
  await expect(page.locator("body")).toHaveAttribute("data-shared", /fov=/);
  await page.keyboard.press("Escape");
  await expect(button("Projects and layers")).toBeFocused();
});
