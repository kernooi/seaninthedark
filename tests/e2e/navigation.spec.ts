import { expect, test } from "@playwright/test";

test.use({ hasTouch: true });

test("Guides and About dropdowns support keyboard and touch", async ({
  page,
}) => {
  await page.goto("/guides");
  const nav = page.getByRole("navigation", { name: "Main" });
  const guides = nav.getByRole("button", { name: "Guides views" });
  await guides.press("ArrowDown");
  await expect(nav.getByRole("link", { name: "Imaging Guide" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(
    nav.getByRole("link", { name: "Processing Guide" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(guides).toBeFocused();
  await expect(guides).toHaveAttribute("aria-expanded", "false");

  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.tap();
  await guides.tap();
  await nav.getByRole("button", { name: "About views" }).tap();
  await expect(guides).toHaveAttribute("aria-expanded", "false");
  await nav.getByRole("link", { name: "My Journey" }).tap();
  await expect(page.locator("h1")).toHaveText("My Journey");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("main").getByRole("link", { name: "My Rig" }).tap();
  await expect(page.locator("h1")).toHaveText("My Rig");
});
