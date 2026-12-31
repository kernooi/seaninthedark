import { z } from "zod";

export type SkyPoint = { ra: number; dec: number };
export type View = SkyPoint & { fov: number };
export type Pixel = { x: number; y: number };
const dimension = z.int().positive();
const number = z.number();
const asset = z.strictObject({
  id: z.string().min(1),
  digest: z.string().regex(/^[0-9a-f]{64}$/),
  width: dimension,
  height: dimension,
});
export type Asset = z.infer<typeof asset>;

const axes = z.strictObject({
  NAXIS: z.literal(2),
  NAXIS1: dimension.optional(),
  NAXIS2: dimension.optional(),
  RADESYS: z.literal("ICRS"),
  CTYPE1: z.literal("RA---TAN"),
  CTYPE2: z.literal("DEC--TAN"),
  CUNIT1: z.literal("deg"),
  CUNIT2: z.literal("deg"),
  CRVAL1: number.min(0).lt(360),
  CRVAL2: number.min(-90).max(90),
  CRPIX1: number,
  CRPIX2: number,
});
const cd = { CD1_1: number, CD1_2: number, CD2_1: number, CD2_2: number };
const pc = {
  CDELT1: number,
  CDELT2: number,
  PC1_1: number,
  PC1_2: number,
  PC2_1: number,
  PC2_2: number,
};
const schema = z.union([axes.extend(cd), axes.extend(pc)]);
export type Tan = ReturnType<typeof validate>;
export function validate(input: unknown, binding: Asset, decoded: Asset) {
  const match = schema.safeParse(input);
  if (!match.success)
    throw Error(
      "Unsupported solution. Use undistorted ICRS TAN in degrees with one complete CD or PC matrix.",
    );
  const h = match.data;
  const original = asset.parse(binding);
  const { id, digest, width, height } = asset.parse(decoded);
  if (
    id !== original.id ||
    digest !== original.digest ||
    width !== original.width ||
    height !== original.height ||
    (h.NAXIS1 ?? width) !== width ||
    (h.NAXIS2 ?? height) !== height
  )
    throw Error("Image changed. Solve the exact atlas rendition again.");
  const [a, b, c, d] =
    "CD1_1" in h
      ? [h.CD1_1, h.CD1_2, h.CD2_1, h.CD2_2]
      : [
          h.CDELT1 * h.PC1_1,
          h.CDELT1 * h.PC1_2,
          h.CDELT2 * h.PC2_1,
          h.CDELT2 * h.PC2_2,
        ];
  const det = a * d - b * c;
  if (
    !Number.isFinite(det) ||
    Math.abs(det) <= 1e-12 * Math.max(a * a + b * b, c * c + d * d)
  )
    throw Error("Singular WCS matrix.");
  return {
    width,
    height,
    ra: h.CRVAL1,
    dec: h.CRVAL2,
    x: h.CRPIX1,
    y: h.CRPIX2,
    a,
    b,
    c,
    d,
    det,
  };
}
const rad = Math.PI / 180;
export const wrap = (ra: number) => ((ra % 360) + 360) % 360;
// Inverse gnomonic projection. Pixel centres are zero-based from the top left.
export function sky(w: Tan, x: number, y: number): SkyPoint {
  const i = x + 1 - w.x,
    j = w.height - y - w.y;
  const u = (w.a * i + w.b * j) * rad,
    v = (w.c * i + w.d * j) * rad;
  const s = Math.sin(w.dec * rad),
    c = Math.cos(w.dec * rad);
  return {
    ra: wrap(w.ra + Math.atan2(u, c - v * s) / rad),
    dec: Math.atan2(s + v * c, Math.hypot(u, c - v * s)) / rad,
  };
}
export function pixel(w: Tan, p: SkyPoint): Pixel | null {
  const delta = (p.ra - w.ra) * rad,
    lat = p.dec * rad,
    s = Math.sin(w.dec * rad),
    c = Math.cos(w.dec * rad);
  const along = Math.cos(lat) * Math.cos(delta),
    depth = s * Math.sin(lat) + c * along;
  if (depth <= 0) return null;
  const u = (Math.cos(lat) * Math.sin(delta)) / (depth * rad),
    v = (c * Math.sin(lat) - s * along) / (depth * rad);
  return {
    x: (u * w.d - v * w.b) / w.det + w.x - 1,
    y: w.height - w.y - (v * w.a - u * w.c) / w.det,
  };
}
export function contains(w: Tan, p: SkyPoint) {
  const q = pixel(w, p);
  return (
    !!q &&
    q.x >= -0.5 &&
    q.x <= w.width - 0.5 &&
    q.y >= -0.5 &&
    q.y <= w.height - 0.5
  );
}
export function geometry(w: Tan) {
  const { width: x, height: y } = w;
  const corners = [
    [0, 0],
    [x, 0],
    [x, y],
    [0, y],
    [0, 0],
  ];
  const boundary = corners
    .slice(0, 4)
    .flatMap(([a, b], i) =>
      Array.from({ length: 24 }, (_, k) =>
        sky(
          w,
          a + ((corners[i + 1][0] - a) * k) / 24 - 0.5,
          b + ((corners[i + 1][1] - b) * k) / 24 - 0.5,
        ),
      ),
    );
  const center = sky(w, (x - 1) / 2, (y - 1) / 2);
  return { center, boundary };
}
export function fit(w: Tan, aspect: number, stereographic = false): View {
  const { center, boundary } = geometry(w);
  // Match the viewer's projection so rotated frames fit in both orientations.
  let radius = 0;
  for (const p of boundary) {
    const d = (p.ra - center.ra) * rad,
      l = p.dec * rad,
      t = center.dec * rad;
    const x = Math.cos(l) * Math.sin(d),
      y = Math.cos(t) * Math.sin(l) - Math.sin(t) * Math.cos(l) * Math.cos(d);
    const depth =
      Math.sin(t) * Math.sin(l) + Math.cos(t) * Math.cos(l) * Math.cos(d);
    const scale = stereographic ? 2 / (1 + depth) : 1;
    radius = Math.max(
      radius,
      scale * Math.abs(x),
      scale * aspect * Math.abs(y),
    );
  }
  return {
    ...center,
    fov: stereographic
      ? Math.min(170, (4 * Math.atan((1.18 * radius) / 2)) / rad)
      : (2 * Math.asin(Math.min(0.99, 1.21 * radius))) / rad,
  };
}
export function readView(params: URLSearchParams): View | null {
  const [ra, dec, fov] = ["ra", "dec", "fov"].map((key) => {
    const raw = params.get(key)?.trim();
    return raw && /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw) ? Number(raw) : NaN;
  });
  return [ra, dec, fov].every(Number.isFinite)
    ? {
        ra: wrap(ra),
        dec: Math.max(-90, Math.min(90, dec)),
        fov: Math.max(0.25, Math.min(170, fov)),
      }
    : null;
}
