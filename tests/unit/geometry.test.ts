import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import {
  contains,
  geometry,
  pixel,
  readView,
  sky,
  validate,
} from "../../src/lib/astronomy/tan";
import fields from "../fixtures/fields.json";
const { asset, wcs } = fields["orion-wide"];
const check = (h: unknown) => validate(h, asset, asset);

describe("A04 independent Astropy references", () => {
  for (const id of ["orion-wide", "orion-core", "wrap"] as const) {
    it(id, () => {
      const f = fields[id];
      const binding = "asset" in f ? f.asset : asset;
      const w = validate(f.wcs, binding, binding);
      expect(Math.sign(w.det)).toBe(id === "orion-core" ? 1 : -1);
      const { boundary, center } = geometry(w);
      expect(boundary).toHaveLength(96);
      expect(center.ra).not.toBe(w.ra);
      expect(contains(w, center)).toBe(true);
      expect(contains(w, { ra: center.ra + 180, dec: -center.dec })).toBe(
        false,
      );
      if (id === "wrap") {
        expect(boundary.some((p) => p.ra > 340)).toBe(true);
        expect(boundary.some((p) => p.ra < 20)).toBe(true);
      }
      let roundTrip = 0,
        independent = 0;
      for (const p of f.references) {
        const calc = sky(w, p.x, p.y);
        const rt = pixel(w, calc)!,
          ref = pixel(w, p)!;
        roundTrip = Math.max(roundTrip, Math.hypot(p.x - rt.x, p.y - rt.y));
        independent = Math.max(
          independent,
          Math.hypot(p.x - ref.x, p.y - ref.y),
        );
        expect(calc.ra).toBeCloseTo(p.ra, 8);
        expect(calc.dec).toBeCloseTo(p.dec, 8);
      }
      console.log(id, { roundTrip, independent });
      expect(roundTrip).toBeLessThan(0.1);
      expect(independent).toBeLessThan(0.1);
    });
  }
  it("PC scaled by row and implicit dimensions", () => {
    const { CD1_1, CD1_2, CD2_1, CD2_2, ...axes } = wcs;
    const h = {
      ...axes,
      NAXIS1: undefined,
      NAXIS2: undefined,
      CDELT1: -0.5,
      CDELT2: 0.25,
      PC1_1: -2 * CD1_1,
      PC1_2: -2 * CD1_2,
      PC2_1: 4 * CD2_1,
      PC2_2: 4 * CD2_2,
    };
    expect(check(h)).toEqual(check(wcs));
  });
});
describe("A05 fail closed", () => {
  it.each([
    { CD1_1: Infinity },
    { CD1_2: NaN },
    { CD1_1: 0, CD1_2: 0 },
    { PC1_1: 1 },
    { NAXIS1: 1333 },
    { NAXIS2: 42 },
    { A_ORDER: 2 },
    { PV1_1: 1 },
    { CTYPE1: "RA---TAN-SIP" },
    { CTYPE2: "DEC--TPV" },
    { RADESYS: "FK4" },
    { CUNIT2: "rad" },
    { CRVAL2: 91 },
  ])("rejects %o", (patch) =>
    expect(() => check({ ...wcs, ...patch })).toThrow(),
  );
  it.each([
    { digest: "f".repeat(64) },
    { id: "replaced" },
    { width: 1 },
    { height: 1 },
  ])("rejects stale binding %o", (update) =>
    expect(() => validate(wcs, asset, { ...asset, ...update })).toThrow(
      /Solve/,
    ),
  );
  it.each(["orion-wide", "orion-core"] as const)("decodes %s", async (slug) => {
    const bytes = await readFile("tests/fixtures/" + slug + ".jpg");
    const { width, height } = await sharp(bytes).metadata();
    const digest = createHash("sha256").update(bytes).digest("hex");
    expect(fields[slug].asset).toEqual({
      width,
      height,
      digest,
      id: slug + "-v1",
    });
  });
});
it("normalises view params and refuses invalid triples", () => {
  expect(readView(new URLSearchParams("ra=-1&dec=123&fov=310"))).toEqual({
    ra: 359,
    dec: 90,
    fov: 170,
  });
  for (const q of [
    "ra=&dec=0&fov=1",
    "ra=0&dec=Infinity&fov=20",
    "ra=0",
    "ra=0&dec=1&fov=NaN",
  ])
    expect(readView(new URLSearchParams(q))).toBeNull();
});
