import { expect, test } from "@playwright/test";
test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  reducedMotion: "reduce",
});
test("Phone Sky Gallery survives repeated pinches, pans and rotation", async ({
  page,
}) => {
  await page.route("**/hips2fits?*", (route) => route.abort());
  await page.goto("/gallery/sky?project=orion");
  test.skip(
    !(await page.locator(".sky-gallery").count()),
    "Needs the public portfolio",
  );
  const map = page.locator(".mobile-sky");
  await expect(map).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.locator(".chart")).toHaveAttribute("data-photo", "ready");
  const client = await page.context().newCDPSession(page);
  const coords = page.locator(".coords");
  const fov = async () =>
    Number((await coords.innerText()).match(/FoV\s+([\d.]+)/)?.[1]);
  for (let run = 0; run < 10; run++) {
    const box = (await map.boundingBox())!;
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      d: number,
      dx = 0,
    ) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: d
          ? [
              { x: x - d + dx, y, id: 1 },
              { x: x + d + dx, y, id: 2 },
            ]
          : [],
      });
    const start = await fov();
    await touch("touchStart", 36);
    await touch("touchMove", 52, 5);
    await touch("touchMove", 72, 10);
    await touch("touchEnd", 0);
    await expect.poll(fov).toBeLessThan(start * 0.7);
    await touch("touchStart", 72);
    await touch("touchMove", 36, -10);
    await touch("touchEnd", 0);
    await expect.poll(fov).toBeGreaterThan(start * 0.85);
    if (run === 3 || run === 7)
      await page.setViewportSize(
        run === 3 ? { width: 844, height: 390 } : { width: 390, height: 844 },
      );
  }
  await expect(
    page.getByRole("button", { name: "Use star chart" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Use star chart" }).tap();
  await expect(page.locator(".chart")).toHaveAttribute("data-photo", "ready");
  await expect(map.locator("img")).toHaveCount(1);
});
