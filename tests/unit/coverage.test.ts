import { describe, expect, it } from "vitest";
import { skyCoverage } from "../../src/lib/astronomy/coverage";
import { pixel, validate, type Tan } from "../../src/lib/astronomy/tan";
import { calibrated } from "../../src/lib/data/calibrated";
import { portfolio } from "../../src/lib/data/portfolio";
import fields from "../../src/lib/data/sky.json";
import checks from "../fixtures/catalogue.json";

describe("sky coverage", () => {
  const { asset, wcs } = fields.orion;
  function square(ra: number, dec: number, size = 1): Tan {
    const unit = (180 / Math.PI) * size;
    return {
      ...validate(wcs, asset, asset),
      width: 2,
      height: 2,
      x: 1.5,
      y: 1.5,
      ra,
      dec,
      a: unit,
      b: 0,
      c: 0,
      d: unit,
      det: unit ** 2,
    };
  }
  it("measures a cube face across RA zero and at a pole", () => {
    expect(skyCoverage([])).toBe(0);
    expect(skyCoverage([square(0, 0)])).toBeCloseTo(100 / 6, 9);
    expect(skyCoverage([square(0, 90)])).toBeCloseTo(100 / 6, 9);
    expect(
      skyCoverage([
        square(0, 0),
        square(90, 0),
        square(180, 0),
        square(270, 0),
        square(0, 90),
        square(0, -90),
      ]),
    ).toBeCloseTo(100, 8);
  });
  it("counts overlaps once, independent of orientation and ordering", () => {
    const a = square(0, 0),
      b = square(0, 0, 0.4);
    const reversed = { ...a, a: -a.a, det: -a.det };
    expect(skyCoverage([a, a, b, reversed])).toBeCloseTo(100 / 6, 8);
    expect(skyCoverage([b, reversed])).toBeCloseTo(100 / 6, 8);
    const left = { ...a, x: 1 },
      right = { ...a, x: 2 };
    expect(skyCoverage([left, right])).toBeCloseTo(
      skyCoverage([{ ...a, width: 3, x: 2 }]),
      8,
    );
  });
});
describe("public plate calibration", () => {
  for (const p of portfolio) {
    it(p.slug + " matches its JPEG and measured star centres", async () => {
      const photo = await calibrated(p);
      const w = photo.overlay!.wcs;
      const stars = checks[p.slug as keyof typeof checks];
      expect(stars.length).toBeGreaterThanOrEqual(5);
      for (const point of stars) {
        const q = pixel(w, point)!;
        expect(Math.hypot(point.x - q.x, point.y - q.y)).toBeLessThan(1);
      }
    });
  }
});
