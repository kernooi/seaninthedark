import sharp from "sharp";
import {
  pixel,
  type Pixel,
  type SkyPoint,
  type Tan,
} from "../../lib/astronomy/tan";

type Pair = { point: Pixel; star: SkyPoint };

// Least squares for small corrections to translation, scale, rotation,
// radial and tangential lens distortion. Reject poorly constrained fits.
export function fitLens(w: Tan, pairs: Pair[]) {
  const cx = (w.width - 1) / 2,
    cy = (w.height - 1) / 2,
    n = Math.max(cx, cy);
  const matrix = Array.from({ length: 7 }, () => new Float64Array(8));
  function row(terms: number[], value: number) {
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 7; j++) matrix[i][j] += terms[i] * terms[j];
      matrix[i][7] += terms[i] * value;
    }
  }
  for (const { point, star } of pairs) {
    const p = pixel(w, star)!;
    const x = (p.x - cx) / n,
      y = (p.y - cy) / n,
      r = x * x + y * y;
    row([1, 0, x, -y, x * r, r + 2 * x * x, 2 * x * y], point.x - p.x);
    row([0, 1, y, x, y * r, 2 * x * y, r + 2 * y * y], point.y - p.y);
  }
  // The normal matrix is positive definite for a full rank model.
  for (let i = 0; i < 7; i++) {
    const pivot = matrix[i][i];
    if (pivot < 1e-5) return null;
    for (let k = i; k <= 7; k++) matrix[i][k] /= pivot;
    for (let j = 0; j < 7; j++) {
      if (i === j) continue;
      const factor = matrix[j][i];
      for (let k = i; k <= 7; k++) matrix[j][k] -= factor * matrix[i][k];
    }
  }
  const [dx, dy, s, t, k, a, b] = matrix.map((row) => row[7]);
  if (
    Math.max(
      Math.abs(dx),
      Math.abs(dy),
      Math.abs(s),
      Math.abs(t),
      Math.abs(k),
    ) >
      0.05 * n ||
    Math.hypot(a, b) > 0.009 * n
  )
    return null;
  return function source(px: number, py: number) {
    const x = (px - cx) / n,
      y = (py - cy) / n,
      r = x * x + y * y;
    return {
      x:
        px +
        dx +
        s * x -
        t * y +
        k * x * r +
        a * (r + 2 * x * x) +
        2 * b * x * y,
      y:
        py +
        dy +
        s * y +
        t * x +
        k * y * r +
        2 * a * x * y +
        b * (r + 2 * y * y),
    };
  };
}

// Only the sky layer is resampled. Trim the field enough to avoid black borders.
export async function rectify(
  image: Buffer,
  w: Tan,
  source: (x: number, y: number) => Pixel,
) {
  const { width, height } = w,
    cx = (width - 1) / 2,
    cy = (height - 1) / 2;
  function inside(x: number, y: number, scale: number) {
    const p = source(cx + (x - cx) * scale, cy + (y - cy) * scale);
    return p.x >= 0 && p.x < width - 1 && p.y >= 0 && p.y < height - 1;
  }
  function fits(scale: number) {
    for (let x = 0; x < width; x++)
      if (!inside(x, 0, scale) || !inside(x, height - 1, scale)) return false;
    for (let y = 0; y < height; y++)
      if (!inside(0, y, scale) || !inside(width - 1, y, scale)) return false;
    return true;
  }
  let scale = 0,
    hi = 1.06;
  for (let step = 0; step < 18; step++) {
    const mid = (hi + scale) / 2;
    if (fits(mid)) scale = mid;
    else hi = mid;
  }
  if (scale < 0.94) return null;
  const data = await sharp(image).toColourspace("srgb").raw().toBuffer();
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const p = source(cx + (x - cx) * scale, cy + (y - cy) * scale);
      const i = Math.floor(p.x),
        j = Math.floor(p.y),
        dx = p.x - i,
        dy = p.y - j;
      for (let ch = 0; ch < 3; ch++) {
        const a = (j * width + i) * 3 + ch,
          b = a + width * 3;
        pixels[(y * width + x) * 3 + ch] = Math.round(
          (1 - dy) * ((1 - dx) * data[a] + dx * data[a + 3]) +
            dy * ((1 - dx) * data[b] + dx * data[b + 3]),
        );
      }
    }
  const jpeg = await sharp(pixels, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 96, chromaSubsampling: "4:4:4" })
    .toBuffer();
  return {
    jpeg,
    wcs: {
      NAXIS: 2,
      NAXIS1: width,
      NAXIS2: height,
      RADESYS: "ICRS",
      CTYPE1: "RA---TAN",
      CTYPE2: "DEC--TAN",
      CUNIT1: "deg",
      CUNIT2: "deg",
      CRVAL1: w.ra,
      CRVAL2: w.dec,
      CRPIX1: cx + 1 + (w.x - cx - 1) / scale,
      CRPIX2: cy + 1 + (w.y - cy - 1) / scale,
      CD1_1: w.a * scale,
      CD1_2: w.b * scale,
      CD2_1: w.c * scale,
      CD2_2: w.d * scale,
    },
  };
}
