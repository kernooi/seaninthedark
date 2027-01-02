import { expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  command,
  empty,
  snapshotName,
  safeUrl,
  selected,
} from "../../src/features/writing/model";
it("rejects unsafe links and remote-relative URLs", () => {
  for (const link of [
    "data:text/html,<svg>",
    "javascript:alert(1)",
    "//external.invalid",
    "/\\external.invalid",
    "file:///private",
    "http://example.invalid",
  ])
    expect(safeUrl(link)).toBe("");
  for (const link of [
    "https://example.org",
    "mailto:hello@example.org",
    "/gallery/orion",
  ])
    expect(safeUrl(link)).toBe(link);
});
it("allows incomplete drafts and requires a stable address for publication", () => {
  const edit = {
    item: randomUUID(),
    action: "save",
    expected: 0,
    payload: empty("article"),
  };
  expect(command.safeParse(edit).success).toBe(true);
  edit.action = "publish";
  edit.payload.body = "Notes";
  edit.payload.title = "Field notes";
  expect(command.safeParse(edit).success).toBe(false);
  edit.payload.slug = "field-notes";
  expect(command.safeParse(edit).success).toBe(true);
  expect(command.safeParse({ ...edit, item: "privacy" }).success).toBe(false);
});
it("keeps the capture snapshot when components change and checks retirement dates", () => {
  const payload = empty("equipment", "Travel");
  payload.parts = ["Camera", "Lens"];
  const name = snapshotName(payload);
  payload.parts[0] = "New camera";
  expect(name).toBe("Travel · Camera · Lens");
  payload.start = "2026-10-01";
  payload.end = "2025-01-01";
  expect(
    command.safeParse({
      item: randomUUID(),
      action: "publish",
      expected: 1,
      payload,
    }).success,
  ).toBe(false);
});
it("keeps photo order after renames and skips withdrawn photos", () => {
  const doc = empty("article");
  doc.photos = ["old", "missing", "second"];
  const picture = {
    slug: "new",
    former: ["old"],
    title: "Field",
    alt: "Field",
    image: "",
    thumb: "",
  };
  expect(
    selected(doc, [{ ...picture, slug: "second", former: [] }, picture]).map(
      (p) => p.slug,
    ),
  ).toEqual(["new", "second"]);
});
