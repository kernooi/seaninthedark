import { type Tan, type View } from "../../lib/astronomy/tan";
const rad = Math.PI / 180;
export function camera(v: View, width: number, height: number): Tan {
  const scale = (2 * Math.tan((v.fov * rad) / 2)) / width / rad;
  return {
    width,
    height,
    ra: v.ra,
    dec: v.dec,
    x: (width + 1) / 2,
    y: (height + 1) / 2,
    a: -scale,
    b: 0,
    c: 0,
    d: scale,
    det: -scale * scale,
  };
}
// Project the source TAN plane onto a north-up TAN viewport. Keep depth
// homogeneous so the browser interpolates perspective correctly at the edges.
export function projection(w: Tan, screen: Tan) {
  const d = (w.ra - screen.ra) * rad;
  const s = Math.sin(w.dec * rad),
    c = Math.cos(w.dec * rad);
  const sin = Math.sin(screen.dec * rad),
    cos = Math.cos(screen.dec * rad);
  function point(x: number, y: number) {
    const i = x + 0.5 - w.x,
      j = w.height - y + 0.5 - w.y;
    const u = rad * (w.a * i + w.b * j),
      v = rad * (w.c * i + w.d * j);
    const east = Math.sin(d) * (c - v * s) + Math.cos(d) * u;
    const along = Math.cos(d) * (c - v * s) - Math.sin(d) * u;
    const z = sin * (s + v * c) + cos * along;
    const north = cos * (s + v * c) - sin * along;
    return [
      (screen.width / 2) * z + east / (screen.a * rad),
      (screen.height / 2) * z - north / (screen.d * rad),
      0,
      z,
    ];
  }
  const origin = point(0, 0);
  const axis = (x: number, y: number) =>
    point(x, y).map((n, i) => (n - origin[i]) / (x + y));
  return [...axis(w.width, 0), ...axis(0, w.height), 0, 0, 1, 0, ...origin];
}
export function surveyUrl(w: Tan) {
  const wcs = {
    NAXIS: 2,
    NAXIS1: w.width,
    NAXIS2: w.height,
    CTYPE1: "RA---TAN",
    CTYPE2: "DEC--TAN",
    CRPIX1: w.x,
    CRPIX2: w.y,
    CRVAL1: w.ra,
    CRVAL2: w.dec,
    CDELT1: w.a,
    CDELT2: w.d,
  };
  return (
    "https://alasky.cds.unistra.fr/hips-image-services/hips2fits?" +
    new URLSearchParams({
      hips: "CDS/P/DSS2/color",
      wcs: JSON.stringify(wcs),
      format: "jpg",
    })
  );
}
