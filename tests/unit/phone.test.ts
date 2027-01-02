import { it, expect } from "vitest";
import { camera, projection } from "../../src/features/atlas/plane";
import { sky, pixel } from "../../src/lib/astronomy/tan";
import { portfolio } from "../../src/lib/data/portfolio";
import { calibrated } from "../../src/lib/data/calibrated";
for (const project of portfolio) {
  it(
    "matches the projected centre and corners on a phone for " + project.title,
    async () => {
      const w = (await calibrated(project)).overlay!.wcs;
      for (const [width, height] of [
        [390, 620],
        [844, 260],
      ]) {
        const target = camera(
          { ra: w.ra + 0.7, dec: w.dec - 0.5, fov: 7 },
          width,
          height,
        );
        const m = projection(w, target);
        for (const [x, y] of [
          [0, 0],
          [w.width, 0],
          [w.width, w.height],
          [0, w.height],
          [w.width / 2, w.height / 2],
        ]) {
          const expected = pixel(target, sky(w, x - 0.5, y - 0.5))!;
          const depth = m[3] * x + m[7] * y + m[15];
          expect((m[0] * x + m[4] * y + m[12]) / depth).toBeCloseTo(
            expected.x + 0.5,
            6,
          );
          expect((m[1] * x + m[5] * y + m[13]) / depth).toBeCloseTo(
            expected.y + 0.5,
            6,
          );
        }
      }
    },
  );
}
