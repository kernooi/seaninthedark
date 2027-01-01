import { fitLens, rectify } from "./lens";
import { readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  pixel,
  sky,
  type Pixel,
  type SkyPoint,
  type Tan,
} from "../../lib/astronomy/tan";

const count = 110000;
let cached: Buffer | undefined;
function catalogue() {
  const bytes = (cached ??= readFileSync(
    path.join(process.cwd(), "data/hyg.bin"),
  ));
  const positions = new Float32Array(bytes.buffer, bytes.byteOffset, count * 2);
  const bins = new Uint32Array(
    bytes.buffer,
    bytes.byteOffset + count * 8,
    90001,
  );
  const triangles = bytes.subarray(count * 8 + 90001 * 4);
  function star(id: number) {
    return { ra: positions[id * 2], dec: positions[id * 2 + 1] };
  }
  return { star, bins, triangles };
}
type Catalogue = ReturnType<typeof catalogue>;
const distance = (a: Pixel, b: Pixel) => Math.hypot(a.x - b.x, a.y - b.y);

async function detect(image: Buffer) {
  const mono = sharp(image, { limitInputPixels: 2560 ** 2 }).greyscale();
  const {
    data: l,
    info: { width: w, height: h },
  } = await mono.clone().blur(2).raw().toBuffer({ resolveWithObject: true });
  const background = await mono.blur(7).raw().toBuffer();
  const diff = new Int16Array(l.length);
  for (let i = 0; i < l.length; i++) diff[i] = l[i] - background[i];
  const peaks = [];
  for (let y = 6; y < h - 6; y++) {
    scan: for (let x = 6; x < w - 6; x++) {
      const i = y * w + x,
        v = diff[i];
      if (v < 5) continue;
      for (let dy = -6; dy <= 6; dy++)
        for (let dx = -6; dx <= 6; dx++) {
          const j = i + dy * w + dx;
          if (diff[j] > v || (diff[j] === v && j < i)) continue scan;
        }
      let sx = 0,
        sy = 0,
        sum = 0;
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) {
          const value = Math.max(0, diff[i + dy * w + dx] - 0.18 * v);
          sum += value;
          sx += value * dx;
          sy += value * dy;
        }
      peaks.push({ x: x + sx / sum, y: y + sy / sum, v });
    }
  }
  return {
    stars: peaks.sort((a, b) => b.v - a.v).slice(0, 1800),
    width: w,
    height: h,
  };
}

// A matching triangle votes for each corresponding image/catalogue star pair.
// Ordering vertices by opposite side length handles rotations and reflections.
function identify(
  points: Pixel[],
  { star, bins, triangles }: Catalogue,
  cx: number,
  cy: number,
) {
  const xyz = new Float64Array(count * 3);
  for (let i = 0; i < count; i++) {
    const p = star(i),
      a = (p.ra * Math.PI) / 180,
      d = (p.dec * Math.PI) / 180;
    xyz[i * 3] = Math.cos(a) * Math.cos(d);
    xyz[i * 3 + 1] = Math.sin(a) * Math.cos(d);
    xyz[i * 3 + 2] = Math.sin(d);
  }
  // A mild lens correction helps seed wide fields. The final model uses
  // original centroids and estimates distortion from each exposure.
  const raw = points;
  points = raw.map(({ x, y }) => {
    const s = (0.01 * ((x - cx) ** 2 + (y - cy) ** 2)) / Math.max(cx, cy) ** 2;
    return { x: x - (x - cx) * s, y: y - (y - cy) * s };
  });
  const cells = new Uint16Array(1 << 24);
  const groups = new Map<number, Map<number, number>>();
  for (let i = 0; i < points.length; i++)
    for (let j = 0; j < i; j++)
      for (let k = 0; k < j; k++) {
        const [a, b, c] = [i, j, k]
          .map((id, n, ids) => ({
            id,
            len: distance(points[ids[(n + 1) % 3]], points[ids[(n + 2) % 3]]),
          }))
          .sort((a, b) => a.len - b.len);
        if (c.len < 60 || a.len < 0.18 * c.len || a.len + b.len < 1.06 * c.len)
          continue;
        const x = Math.floor((300 * a.len) / c.len),
          y = Math.min(299, Math.floor((300 * b.len) / c.len));
        const A = points[a.id],
          B = points[b.id],
          C = points[c.id];
        // Barycentric coordinates of the frame centre in this triangle.
        const det = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y);
        const u = ((B.y - C.y) * (cx - C.x) + (C.x - B.x) * (cy - C.y)) / det;
        const v = ((C.y - A.y) * (cx - C.x) + (A.x - C.x) * (cy - C.y)) / det;
        const w = 1 - u - v;
        if (Math.max(Math.abs(u), Math.abs(v), Math.abs(w)) > 16) continue;
        for (let row = x - 1; row <= Math.min(x + 1, 299); row++) {
          const start = bins[row * 300 + y - 1] * 9,
            end = bins[row * 300 + Math.min(300, y + 2)] * 9;
          for (let p = start; p < end; p += 9) {
            const i = triangles.readUIntLE(p, 3) * 3,
              j = triangles.readUIntLE(p + 3, 3) * 3,
              k = triangles.readUIntLE(p + 6, 3) * 3;
            const chord =
              (xyz[i] - xyz[j]) ** 2 +
              (xyz[i + 1] - xyz[j + 1]) ** 2 +
              (xyz[i + 2] - xyz[j + 2]) ** 2;
            const scale = (chord * (cx * cx + cy * cy)) / (c.len * c.len);
            if (scale < 0.00022 || scale > 0.035) continue;
            const band = Math.round(Math.sqrt(scale) * 80);
            const px = u * xyz[i] + v * xyz[j] + w * xyz[k],
              py = u * xyz[i + 1] + v * xyz[j + 1] + w * xyz[k + 1],
              pz = u * xyz[i + 2] + v * xyz[j + 2] + w * xyz[k + 2];
            const factor = 175 / Math.sqrt(px * px + py * py + pz * pz);
            const X = Math.round(factor * px),
              Y = Math.round(factor * py),
              Z = Math.round(factor * pz);
            const dz1 = xyz[i + 2] - xyz[k + 2],
              dz2 = xyz[j + 2] - xyz[k + 2],
              norm = (3 * c.len) / (det * Math.sqrt(chord));
            const gx = Math.round(
                norm * ((B.y - C.y) * dz1 - (A.y - C.y) * dz2),
              ),
              gy = Math.round(norm * ((C.x - B.x) * dz1 + (A.x - C.x) * dz2));
            // Group by approximate sky direction, angular scale and the
            // gradient of celestial north. Collisions only propose seeds.
            const key =
              (Math.imul(X, 73856093) ^
                Math.imul(Y, 19349663) ^
                Math.imul(Z, 83492791) ^
                Math.imul(band, 2654435761) ^
                Math.imul(gx, 4250147) ^
                Math.imul(gy, 374761393)) &
              (cells.length - 1);
            if (++cells[key] < 4) continue;
            let group = groups.get(key);
            if (!group) {
              group = new Map();
              groups.set(key, group);
            }
            for (const pair of [
              a.id * count + i / 3,
              b.id * count + j / 3,
              c.id * count + k / 3,
            ])
              group.set(pair, (group.get(pair) ?? 0) + 1);
          }
        }
      }
  return Array.from(groups.values())
    .filter((group) => group.size >= 6)
    .map((g) => ({
      g,
      n: Array.from(g.values()).reduce((a, b) => a + b * b, 0),
    }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 60)
    .map((o) => o.g)
    .map((group) =>
      Array.from(group, ([id, score]) => ({
        point: raw[Math.floor(id / count)],
        id: id % count,
        score,
      }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 16),
    );
}

type Pair = { point: Pixel; star: SkyPoint };
// Fit a uniform scale and rotation in a tangent plane. Re-centre on the
// optical axis between passes to minimise off-axis projection error.
function fit(
  pairs: Pair[],
  center: SkyPoint,
  width: number,
  height: number,
  sign: number,
): Tan | null {
  const unit = {
    width,
    height,
    ...center,
    x: 1,
    y: height,
    a: 1,
    b: 0,
    c: 0,
    d: -1,
    det: -1,
  };
  const rows = [];
  let mx = 0,
    my = 0,
    mu = 0,
    mv = 0;
  for (const { point, star } of pairs) {
    const q = pixel(unit, star);
    if (!q) return null;
    const x = point.x,
      y = -point.y * sign;
    rows.push({ x, y, u: q.x, v: q.y });
    mx += x;
    my += y;
    mu += q.x;
    mv += q.y;
  }
  const n = rows.length;
  mx /= n;
  my /= n;
  mu /= n;
  mv /= n;
  let re = 0,
    im = 0,
    total = 0;
  for (const { x, y, u, v } of rows) {
    re += (x - mx) * (u - mu) + (y - my) * (v - mv);
    im += (x - mx) * (v - mv) - (y - my) * (u - mu);
    total += (x - mx) ** 2 + (y - my) ** 2;
  }
  const a = re / total,
    c = im / total,
    b = -sign * c,
    d = sign * a,
    det = a * d - b * c;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-12) return null;
  return {
    ...unit,
    a,
    b,
    c,
    d,
    det,
    x: mx + 1 - (d * mu - b * mv) / det,
    y: height + my * sign - (a * mv - c * mu) / det,
  };
}

export async function autoAlign(image: Buffer) {
  const { stars, width, height } = await detect(image);
  if (stars.length < 30) return null;
  // Reserve a third of detections, across all brightnesses, for validation.
  const training = stars.filter((_, i) => i % 3 !== 1),
    testing = stars.filter((_, i) => i % 3 === 1);
  const cx = (width - 1) / 2,
    cy = (height - 1) / 2;
  const cat = catalogue();
  const groups = identify(training.slice(0, 35), cat, cx, cy);
  let best: Tan | null = null,
    score = 0;
  for (const seeds of groups)
    for (let i = 1; i < seeds.length; i++)
      for (let j = 0; j < i; j++) {
        const pair = [seeds[i], seeds[j]].map((s) => ({
          point: s.point,
          star: cat.star(s.id),
        }));
        if (distance(pair[0].point, pair[1].point) < 75) continue;
        for (const sign of [-1, 1]) {
          const w = fit(pair, pair[0].star, width, height, sign);
          if (!w || Math.sqrt(Math.abs(w.det)) * Math.max(width, height) > 20)
            continue;
          const hits = new Set(
            seeds
              .filter((s) => {
                const p = pixel(w, cat.star(s.id));
                return p && distance(p, s.point) < 9;
              })
              .map((s) => s.id),
          ).size;
          if (hits > score) {
            best = w;
            score = hits;
          }
        }
      }
  if (!best || score < 5) return null;
  let w: Tan = best;
  const center = sky(w, cx, cy);
  const radius = Math.sqrt(Math.abs(w.det)) * Math.hypot(width, height) * 0.65;
  const nearby: SkyPoint[] = [];
  for (let id = 0; id < count; id++) {
    const star = cat.star(id);
    if (Math.abs(star.dec - center.dec) > radius) continue;
    const p = pixel(w, star);
    if (
      p &&
      p.x >= -25 &&
      p.x <= width + 25 &&
      p.y >= -25 &&
      p.y <= height + 25
    )
      nearby.push(star);
  }
  function match(
    model: Tan,
    points: Pixel[],
    limit: number,
    source?: (x: number, y: number) => Pixel,
  ) {
    const used = new Set<Pixel>();
    const pairs: Pair[] = [];
    for (const star of nearby) {
      const q0 = pixel(model, star);
      if (!q0) continue;
      const p = source ? source(q0.x, q0.y) : q0;
      let min = limit * limit,
        point: Pixel | undefined;
      for (const q of points) {
        const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
        if (d < min) {
          min = d;
          point = q;
        }
      }
      if (point && !used.has(point)) {
        used.add(point);
        pairs.push({ point, star });
      }
    }
    return pairs;
  }
  for (const limit of [12, 7, 4, 3, 2.5]) {
    const pairs = match(w, training, limit);
    if (pairs.length < 12) return null;
    const refined = fit(pairs, sky(w, cx, cy), width, height, Math.sign(w.det));
    if (!refined) return null;
    w = refined;
  }

  let source;
  for (const limit of [6, 4, 2.5, 1.8]) {
    const pairs = match(w, training, limit, source);
    if (pairs.length < 16) return null;
    const next = fitLens(w, pairs);
    if (!next) return null;
    source = next;
  }
  if (!source) return null;
  const checks = match(w, testing, 2);
  const quadrants = new Set(
    checks.map(({ point: p }) => Number(p.x > cx) + 2 * Number(p.y > cy)),
  );
  const residuals = checks
    .map(({ star, point }) => {
      const p = pixel(w, star)!;
      return distance(source(p.x, p.y), point);
    })
    .sort((a, b) => a - b);
  // On small, crowded images require extra evidence above the expected
  // number of chance coincidences inside a two-pixel search radius.
  const chance =
    (nearby.length * testing.length * 4 * Math.PI) / (width * height);
  if (
    checks.length < Math.max(8, chance + 6 * Math.sqrt(chance)) ||
    quadrants.size < 4 ||
    residuals[Math.floor(checks.length / 2)] > 1
  )
    return null;
  const corrected = await rectify(image, w, source);
  return corrected ? { ...corrected, matches: checks.length } : null;
}
