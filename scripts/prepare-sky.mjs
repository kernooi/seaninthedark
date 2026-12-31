// Reproject the calibrated public renditions onto distortion-free TAN grids.
// Each calibration belongs to one exact input. Replacing a photo requires a new solve.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import plates from "./plates.json" with { type: "json" };

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
await mkdir("public/sky", { recursive: true });
const solutions = {};
for (const [slug, plate] of Object.entries(plates)) {
  const input = await readFile("public/photos/" + slug + ".webp");
  if (digest(input) !== plate.source) throw Error("Source changed for " + slug);
  const {
    data,
    info: { width, height },
  } = await sharp(input)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cx = (width - 1) / 2,
    cy = (height - 1) / 2,
    norm = Math.max(width, height) / 2;
  const [k1, k2, p1, p2] = plate.distortion;
  // Forward radial and tangential lens model. Both image axes here are top-left based.
  function source(x, y, scale) {
    const u = ((x - cx) * scale) / norm,
      v = ((y - cy) * scale) / norm,
      r = u * u + v * v;
    const radial = 1 + r * (k1 + r * k2);
    return [
      cx + norm * (u * radial + p1 * (r + 2 * u * u) + 2 * p2 * u * v),
      cy + norm * (v * radial + p2 * (r + 2 * v * v) + 2 * p1 * u * v),
    ];
  }
  // Find the largest centred rectangle whose complete perimeter is on the sensor.
  function inside(x, y, scale) {
    const [u, v] = source(x, y, scale);
    return u >= 0 && v >= 0 && u < width - 1 && v < height - 1;
  }
  function fits(scale) {
    for (let x = 0; x < width; x++)
      if (!inside(x, 0, scale) || !inside(x, height - 1, scale)) return false;
    for (let y = 0; y < height; y++)
      if (!inside(0, y, scale) || !inside(width - 1, y, scale)) return false;
    return true;
  }
  let scale = 0,
    high = 1.1;
  for (let i = 0; i < 24; i++) {
    const mid = (scale + high) / 2;
    if (fits(mid)) scale = mid;
    else high = mid;
  }
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [u, v] = source(x, y, scale),
        i = Math.floor(u),
        j = Math.floor(v);
      const dx = u - i,
        dy = v - j;
      for (let channel = 0; channel < 3; channel++) {
        const a = (i + width * j) * 3 + channel,
          b = a + 3 * width;
        pixels[(x + y * width) * 3 + channel] = Math.round(
          (1 - dy) * ((1 - dx) * data[a] + dx * data[a + 3]) +
            dy * ((1 - dx) * data[b] + dx * data[b + 3]),
        );
      }
    }
  const jpg = await sharp(pixels, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 94, chromaSubsampling: "4:4:4" })
    .toBuffer();
  await writeFile("public/sky/" + slug + ".jpg", jpg);
  // Invert the fitted pixel/degree matrix and flip y for one-based FITS axes.
  const [a, b, c, d] = plate.pixelsPerDegree;
  const factor = scale / (a * d - b * c);
  solutions[slug] = {
    asset: { id: slug, digest: digest(jpg), width, height },
    wcs: {
      NAXIS: 2,
      NAXIS1: width,
      NAXIS2: height,
      CTYPE1: "RA---TAN",
      CTYPE2: "DEC--TAN",
      CUNIT1: "deg",
      CUNIT2: "deg",
      RADESYS: "ICRS",
      CRPIX1: cx + 1,
      CRPIX2: cy + 1,
      CRVAL1: plate.center[0],
      CRVAL2: plate.center[1],
      CD1_1: d * factor,
      CD1_2: c * factor,
      CD2_1: -b * factor,
      CD2_2: -a * factor,
    },
  };
  console.log(slug, scale, jpg.length);
}
await writeFile(
  "src/lib/data/sky.json",
  JSON.stringify(solutions, null, 2) + "\n",
);
