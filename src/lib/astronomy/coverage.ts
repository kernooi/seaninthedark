import { sky, type SkyPoint, type Tan } from "./tan";

type Vector = [number, number, number];
type Polygon = Vector[];
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
function vector(point: SkyPoint): Vector {
  const a = (point.ra * Math.PI) / 180,
    b = (point.dec * Math.PI) / 180;
  return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
}

// Each straight side of a TAN frame projects onto a great circle. Work in
// unit vectors throughout, including frames crossing RA zero or either pole.
function footprint(w: Tan): Polygon {
  const x = w.width - 0.5,
    y = w.height - 0.5;
  const corners = [
    sky(w, -0.5, -0.5),
    sky(w, x, -0.5),
    sky(w, x, y),
    sky(w, -0.5, y),
  ].map(vector);
  if (dot(cross(corners[0], corners[1]), corners[2]) < 0) corners.reverse();
  return corners;
}

function subtract(subject: Polygon, mask: Polygon): Polygon[] {
  const pieces: Polygon[] = [];
  for (let i = 0; i < mask.length && subject.length >= 3; i++) {
    const normal = cross(mask[i], mask[(i + 1) % mask.length]);
    const inside: Polygon = [],
      outside: Polygon = [];
    for (let j = 0; j < subject.length; j++) {
      const a = subject[j],
        b = subject[(j + 1) % subject.length];
      const u = dot(normal, a),
        v = dot(normal, b);
      if (u >= -1e-14) inside.push(a);
      if (u <= 1e-14) outside.push(a);
      if ((u < -1e-14 && v > 1e-14) || (v < -1e-14 && u > 1e-14)) {
        // A chord intersects the same plane as its normalized great-circle arc.
        const t = u / (u - v);
        const p = a.map((x, k) => x + (b[k] - x) * t);
        const len = Math.hypot(...p);
        const intersection: Vector = [p[0] / len, p[1] / len, p[2] / len];
        inside.push(intersection);
        outside.push(intersection);
      }
    }
    if (outside.length >= 3) pieces.push(outside);
    subject = inside;
  }
  return pieces;
}

function solidAngle(poly: Polygon) {
  let sum = 0;
  const a = poly[0];
  for (let i = 1; i < poly.length - 1; i++) {
    const b = poly[i],
      c = poly[i + 1];
    sum +=
      2 *
      Math.atan2(dot(a, cross(b, c)), 1 + dot(a, b) + dot(b, c) + dot(c, a));
  }
  return Math.abs(sum);
}

export function skyCoverage(plates: Tan[]) {
  const masks: Polygon[] = [];
  let area = 0;
  for (const plate of plates) {
    const frame = footprint(plate);
    let remaining = [frame];
    for (const mask of masks)
      remaining = remaining.flatMap((piece) => subtract(piece, mask));
    for (const piece of remaining) area += solidAngle(piece);
    masks.push(frame);
  }
  return (area * 100) / (4 * Math.PI);
}
