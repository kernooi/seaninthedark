import {
  geometry,
  sky,
  validate,
  type Asset,
  type SkyPoint,
} from "../../lib/astronomy/tan";

// Read only the primary header, either lines of extracted text or 80-byte FITS cards.
export function parseSolution(raw: string, asset: Asset) {
  const input = raw.trim();
  if (input.startsWith("{")) {
    const obj = JSON.parse(input);
    if (
      "wcs" in obj &&
      Object.keys(obj).some((k) => k !== "asset" && k !== "wcs")
    )
      throw Error(
        "Unexpected solution fields. Supply only the image binding and WCS.",
      );
    return validate(obj.wcs ?? obj, obj.asset ?? asset, asset);
  }
  const cards = raw.includes("\n")
    ? raw.split(/\r?\n/)
    : (raw.match(/.{1,80}/g) ?? []);
  const header: Record<string, string | number> = {};
  for (const card of cards) {
    if (/^END\s*$/.test(card)) break;
    const match = card.match(/^\s*([\w-]+)\s*=\s*('[^']*'|[^/\s]+)/);
    if (!match) continue;
    const [, key, value] = match;
    if (key === "WCSAXES" && Number(value) === 2) continue;
    if (key === "LONPOLE" && Number(value) === 180) continue;
    if (
      /^(?:A_|B_|AP_|BP_|PV|PS|CROTA|CPDIS|DP\d|DET2IM|D2IM|LTM|LTV|WAT|CQDIS|LATPOLE|LONPOLE|WCSAXES|RADECSYS)/i.test(
        key,
      )
    )
      throw Error(
        "Unsupported distortion or alternate WCS. Export a plain ICRS TAN solution without distortion.",
      );
    if (
      !/^(NAXIS[12]?|CTYPE[12]|CUNIT[12]|RADESYS|CRVAL[12]|CRPIX[12]|CD[12]_[12]|PC[12]_[12]|CDELT[12])$/.test(
        key,
      )
    )
      continue;
    if (key in header) throw Error("Duplicate WCS keyword " + key);
    header[key] = value.startsWith("'")
      ? value.slice(1, -1).trim()
      : Number(value.replace(/[dD]/, "E"));
  }
  // Axis lengths can be absent in a standalone header.
  return validate(
    { NAXIS: 2, CUNIT1: "deg", CUNIT2: "deg", ...header },
    asset,
    asset,
  );
}
export function describe(w: ReturnType<typeof validate>) {
  const { center, boundary } = geometry(w);
  const rad = Math.PI / 180;
  function angle(a: SkyPoint, b: SkyPoint) {
    const h =
      Math.sin(((b.dec - a.dec) * rad) / 2) ** 2 +
      Math.cos(a.dec * rad) *
        Math.cos(b.dec * rad) *
        Math.sin(((b.ra - a.ra) * rad) / 2) ** 2;
    return (2 * Math.asin(Math.sqrt(Math.min(1, h)))) / rad;
  }
  const x = (w.width - 1) / 2,
    y = (w.height - 1) / 2,
    top = sky(w, x, -0.5);
  const d = (top.ra - center.ra) * rad;
  return {
    center,
    boundary,
    width: angle(sky(w, -0.5, y), sky(w, w.width - 0.5, y)),
    height: angle(top, sky(w, x, w.height - 0.5)),
    angle:
      (360 +
        Math.atan2(
          Math.sin(d),
          Math.cos(center.dec * rad) * Math.tan(top.dec * rad) -
            Math.sin(center.dec * rad) * Math.cos(d),
        ) /
          rad) %
      360,
  };
}
