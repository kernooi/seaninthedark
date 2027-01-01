import { test, expect } from "@playwright/test";

test.use({ hasTouch: true });
test("full view supports repeated wheel zoom, drag, pinch, keyboard and focus return", async ({
  page,
}) => {
  await page.goto("/gallery");
  await page.locator(".entry").first().click();
  const opener = page.getByRole("button", {
    name: "Open full view",
    exact: true,
  });
  await opener.click();
  const photo = page.locator(".pan img"),
    stage = page.locator(".pan");
  const box = async () => (await photo.boundingBox())!;
  const initial = await box();
  const panel = (await stage.boundingBox())!;
  const x = panel.x + panel.width * 0.6,
    y = panel.y + panel.height * 0.5;
  await page.mouse.move(x, y);
  const anchor = (x - initial.x) / initial.width;
  for (let i = 0; i < 5; i++) {
    const prev = await box();
    await page.mouse.wheel(0, -120);
    await expect
      .poll(async () => (await box()).width)
      .toBeGreaterThan(prev.width);
  }
  const enlarged = await box();
  expect((x - enlarged.x) / enlarged.width).toBeCloseTo(anchor, 2);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 60, { steps: 5 });
  await page.mouse.up();
  expect((await box()).x - enlarged.x).toBeCloseTo(90, 0);
  expect((await box()).y - enlarged.y).toBeCloseTo(60, 0);
  await page.keyboard.press("0");
  await expect(page.locator(".lightbox output")).toHaveText("100%");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(300);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", d: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: d
        ? [
            { x: 180 - d, y: 380, id: 1 },
            { x: 180 + d, y: 380, id: 2 },
          ]
        : [],
    });
  await touch("touchStart", 40);
  await touch("touchMove", 80);
  await touch("touchEnd", 0);
  await expect(page.locator(".lightbox output")).toHaveText("200%");
  await page.getByLabel("Fit to screen").click();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});
