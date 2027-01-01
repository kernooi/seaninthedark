import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { render, limit } from "../../src/features/studio/media";
import {
  fields,
  blank,
  duration,
  integration,
  missing,
} from "../../src/features/studio/model";
import {
  parseSolution,
  describe as footprint,
} from "../../src/features/studio/solution";
import samples from "../fixtures/fields.json";
import { sky } from "../../src/lib/astronomy/tan";

const { wcs, asset } = samples["orion-wide"];
const cards = Object.entries(wcs).map(
  ([k, v]) => k.padEnd(8) + "= " + (typeof v === "string" ? "'" + v + "'" : v),
);
describe("Studio plate imports", () => {
  it("reads text and packed FITS cards with one-based reference pixels", () => {
    const expected = parseSolution(JSON.stringify({ wcs, asset }), asset);
    expect(parseSolution(cards.join("\n"), asset)).toEqual(expected);
    expect(
      parseSolution(cards.map((c) => c.padEnd(80)).join("") + "END", asset),
    ).toEqual(expected);
    expect(footprint(expected).boundary).toHaveLength(96);
    const point = samples["orion-wide"].references[0];
    expect(sky(expected, point.x, point.y).ra).toBeCloseTo(point.ra, 7);
    expect(footprint(expected).center).toEqual(
      sky(expected, (asset.width - 1) / 2, (asset.height - 1) / 2),
    );
  });
  it("rejects invalid alignment and stale image binding", () => {
    for (const extra of [
      "A_ORDER = 2",
      "PV1_3 = 0",
      "CRPIX2 = 1",
      "CROTA2 = 4",
      "CPDIS1 = 'LOOKUP'",
    ])
      expect(() =>
        parseSolution([...cards, extra].join("\n"), asset),
      ).toThrow();
    expect(() =>
      parseSolution(JSON.stringify({ asset, wcs }), { ...asset, id: "new" }),
    ).toThrow(/changed/);
    expect(() =>
      parseSolution(JSON.stringify({ ...wcs, NAXIS1: 42 }), asset),
    ).toThrow(/changed/);
    expect(() => parseSolution("bad header", asset)).toThrow();
  });
});
const group = { accepted: 60, captured: 60, seconds: 60, filter: "" };
const session = { date: "", rig: "", groups: [group] };
describe("Studio capture", () => {
  it("keeps unknown sessions distinct from zero and excludes rejected subs", () => {
    expect(integration([])).toBeNull();
    expect(integration([session, { ...session, groups: [] }])).toBeNull();
    const total = integration([
      session,
      { ...session, groups: [{ ...group, accepted: 30, seconds: 120 }] },
    ]);
    expect(total).toBe(7200);
    expect(duration(total!)).toBe("2 h");
    expect(
      integration([{ ...session, groups: [{ ...group, accepted: 0 }] }]),
    ).toBe(0);
  });
  it("rejects invalid groups and allows incomplete drafts", () => {
    for (const value of [
      { accepted: 61 },
      { accepted: 1.2 },
      { accepted: -1 },
      { seconds: 0 },
    ])
      expect(() =>
        fields.parse({
          ...blank,
          sessions: [{ ...session, groups: [{ ...group, ...value }] }],
        }),
      ).toThrow();
    expect(missing(fields.parse(blank), false)).toHaveLength(5);
  });
});
describe("Studio media", () => {
  it("rejects disguised and oversized files", async () => {
    for (const bytes of [
      Buffer.from("<svg/>"),
      Buffer.from("not a photo"),
      Buffer.alloc(limit + 1),
    ])
      await expect(render(bytes)).rejects.toThrow();
  });
  it("applies orientation once and strips private metadata from all derivatives", async () => {
    const photo = await sharp({
      create: { width: 720, height: 480, channels: 3, background: "#5849b6" },
    })
      .withMetadata({ orientation: 6 })
      .withExif({ IFD0: { Artist: "Private sample" } })
      .jpeg()
      .toBuffer();
    const { outputs, manifest } = await render(photo);
    expect(manifest["atlas.jpg"]).toMatchObject({ width: 480, height: 720 });
    expect(outputs["source.jpg"]).toBe(photo);
    for (const name of Object.keys(manifest)) {
      const info = await sharp(outputs[name]).metadata();
      expect(
        info.exif ?? info.xmp ?? info.iptc ?? info.orientation,
      ).toBeUndefined();
      expect(info.space).toBe("srgb");
      expect(info.width).toBeLessThanOrEqual(480);
      expect(info.height).toBeLessThanOrEqual(720);
    }
  });
});
