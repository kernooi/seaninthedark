import {
  contains,
  fit,
  geometry,
  wrap,
  type SkyPoint,
  type Tan,
  type View,
} from "@/lib/astronomy/tan";
import type { Project } from "@/lib/data/projects";

type Layer = { setOpacity(value: number): void };
type Pair = [number, number];
interface Aladin {
  gotoRaDec(ra: number, dec: number): void;
  getRaDec(): Pair;
  getFoV(): Pair;
  setFoV(f: number): void;
  setFoVRange(min: number, max: number): void;
  setCooGrid(options: { enabled: boolean }): void;
  world2pix(ra: number, dec: number): Pair | null;
  on(event: string, callback: (point: SkyPoint) => void): void;
  setOverlayImageLayer(layer: Layer, name: string): void;
  removeImageLayer(name: string): void;
}
type API = {
  init: Promise<void>;
  aladin(selector: string, options: object): Aladin;
  image(url: string, options: object): Layer;
};
export const survey = {
  id: "CDS/P/DSS2/color",
  url: "https://alasky.cds.unistra.fr/DSS/DSSColor",
};
const home = { ra: 84.4, dec: -3.3, fov: 35 };
type Events = {
  change: (v: View) => void;
  pick: (slugs: string[]) => void;
  photo: (status: string) => void;
  tiles: (ok: boolean) => void;
};

function header(w: Tan) {
  return {
    NAXIS: 2,
    NAXIS1: w.width,
    NAXIS2: w.height,
    CTYPE1: "RA---TAN",
    CTYPE2: "DEC--TAN",
    RADESYS: "ICRS",
    EQUINOX: 2000,
    CRVAL1: w.ra,
    CRVAL2: w.dec,
    CRPIX1: w.x,
    CRPIX2: w.y,
    CD1_1: w.a,
    CD1_2: w.b,
    CD2_1: w.c,
    CD2_2: w.d,
  };
}

// Aladin owns global listeners and an animation loop without a public destructor.
// Removing its browsing context disposes both, including outstanding image loads.
export async function mount(
  host: HTMLElement,
  projects: Project[],
  live: boolean,
  events: Events,
  signal: AbortSignal,
) {
  const frame = document.createElement("iframe");
  frame.title = "Interactive equatorial sky";
  const ready = new Promise<void>((resolve) => {
    frame.onload = () => resolve();
  });
  const origin = live ? new URL(survey.url).origin : "";
  frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob: data: ${origin}; img-src 'self' blob: data: ${origin}">
 <style>html{color-scheme:dark;background:#070c13}body{margin:0}#sky,svg#marks{position:absolute;inset:0;width:100%;height:100%}#marks{pointer-events:none;z-index:20}</style>
 <div id="sky"></div><svg id="marks" fill="none"></svg>
 <script type="module">import A from "/engine/aladin.js";window.vendor=A;A.init.catch(()=>{});</script>`;
  host.append(frame);
  signal.addEventListener("abort", () => frame.remove(), { once: true });
  await ready;
  signal.throwIfAborted();
  const win = frame.contentWindow as Window & {
    vendor: API;
    PerformanceObserver: typeof PerformanceObserver;
  };
  const doc = win.document;
  if (!doc.createElement("canvas").getContext("webgl2"))
    throw Error("WebGL 2 unavailable. Use the project list below.");
  const A = win.vendor;
  if (!A) throw Error("Viewer could not load.");
  await A.init;
  signal.throwIfAborted();

  if (live) {
    try {
      const check = await fetch(survey.url + "/properties", {
        signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
      });
      if (!check.ok) throw Error();
    } catch {
      signal.throwIfAborted();
      live = false;
      events.tiles(false);
    }
  }
  if (live) {
    const timeout = setTimeout(() => events.tiles(false), 15000);
    const observer = new win.PerformanceObserver((entries) => {
      for (const entry of entries.getEntries()) {
        if (entry.name.startsWith(survey.url) && entry.name.endsWith(".jpg")) {
          clearTimeout(timeout);
          // Cross-origin timing sizes may be hidden. Check a requested tile for decodability.
          observer.disconnect();
          fetch(entry.name, { signal })
            .then((r) => {
              if (!r.ok) throw Error();
              return r.blob();
            })
            .then((blob) => createImageBitmap(blob))
            .then((b) => {
              b.close();
              events.tiles(true);
            })
            .catch(() => {
              if (!signal.aborted) events.tiles(false);
            });
          break;
        }
      }
    });
    observer.observe({ entryTypes: ["resource"] });
    signal.addEventListener("abort", () => {
      clearTimeout(timeout);
      observer.disconnect();
    });
  }
  const portfolio = projects.some((p) => p.overlay?.image);
  const viewer = A.aladin("#sky", {
    survey: live ? survey.url : [],
    target: portfolio
      ? [projects[0].overlay!.wcs.ra, projects[0].overlay!.wcs.dec].join(" ")
      : "84.4 -3.3",
    fov: 35,
    projection: portfolio ? "STG" : "SIN",
    cooFrame: "ICRS",
    backgroundColor: "rgb(7, 12, 19)",
    log: false,
    inertia: false,
    showFrame: false,
    showFov: false,
    showCooLocation: false,
    showZoomControl: false,
    showStatusBar: false,
    showReticle: false,
    showProjectionControl: false,
    showLayersControl: false,
    showFullscreenControl: false,
    gridOptions: {
      enabled: false,
      showLabels: true,
      color: "#40546d",
      opacity: 0.45,
    },
  });
  viewer.setFoVRange(0.25, 170);
  const svg = doc.querySelector("#marks")!;
  const stars = doc.createElement("canvas");
  stars.style.cssText =
    "position:absolute;inset:0;pointer-events:none;z-index:19";
  const ctx = stars.getContext("2d");
  let catalogue: [number, number, number][] = [];
  if (portfolio && !live) {
    svg.before(stars);
    try {
      const response = await fetch("/stars.json", { signal });
      catalogue = (await response.json()).stars;
    } catch {
      signal.throwIfAborted();
      events.photo("Local star chart unavailable.");
    }
  }
  const fields = projects.flatMap((p) =>
    p.overlay
      ? [{ ...p.overlay, ...geometry(p.overlay.wcs), slug: p.slug, photo: p }]
      : [],
  );
  let selected = "",
    outlines = true,
    refs = true,
    alpha = 1,
    sequence = 0;
  let current: Layer | undefined;
  let last = "",
    dirty = true;
  const project = (p: SkyPoint) => viewer.world2pix(p.ra, p.dec);
  function paint() {
    const [ra, dec] = viewer.getRaDec(),
      [fov] = viewer.getFoV();
    const key = [ra, dec, fov, frame.clientWidth, frame.clientHeight].join();
    if (last !== key || dirty) {
      if (last !== key) events.change({ ra: wrap(ra), dec, fov });
      last = key;
      dirty = false;
      svg.replaceChildren();
      function shape(type: string, attrs: Record<string, string | number>) {
        const el = doc.createElementNS("http://www.w3.org/2000/svg", type);
        for (const [key, value] of Object.entries(attrs))
          el.setAttribute(key, String(value));
        svg.append(el);
        return el;
      }
      if (ctx && catalogue.length) {
        stars.width = frame.clientWidth;
        stars.height = frame.clientHeight;
        ctx.fillStyle = "#f7f5ff";
        for (const [ra, dec, mag] of catalogue) {
          const pt = viewer.world2pix(ra, dec);
          if (
            !pt ||
            pt[0] < 0 ||
            pt[0] > stars.width ||
            pt[1] < 0 ||
            pt[1] > stars.height
          )
            continue;
          if (alpha > 0 && fields.some((f) => contains(f.wcs, { ra, dec })))
            continue;
          ctx.globalAlpha = Math.min(1, 1.32 - mag * 0.16);
          ctx.beginPath();
          ctx.arc(
            pt[0],
            pt[1],
            Math.max(0.7, 2.6 - mag * 0.34),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      for (const field of fields) {
        const active = field.slug === selected;
        // Load the destination immediately, then other plates intersecting
        // the viewport. Skip transient positions during animated travel.
        if (portfolio && !motion && !requested.has(field.slug)) {
          const margin = 32;
          let left = Infinity,
            right = -Infinity,
            top = Infinity,
            bottom = -Infinity;
          for (const point of field.boundary) {
            const xy = project(point);
            if (!xy) continue;
            left = Math.min(left, xy[0]);
            right = Math.max(right, xy[0]);
            top = Math.min(top, xy[1]);
            bottom = Math.max(bottom, xy[1]);
          }
          if (
            contains(field.wcs, { ra, dec }) ||
            (left < frame.clientWidth + margin &&
              top < frame.clientHeight + margin &&
              right > -margin &&
              bottom > -margin)
          )
            loadPlate(field.photo);
        }
        if (outlines) {
          const points = field.boundary.map(project);
          if (points.every((p) => p && p.every(Number.isFinite)))
            shape("polygon", {
              points: points.map((p) => p!.join(",")).join(" "),
              stroke: portfolio ? "#ffcf78" : active ? "#b4dcff" : "#f4c498",
              "stroke-width": 1.4,
              "stroke-dasharray": active ? "none" : "6 4",
            });
          const mid = project(field.center);
          if (mid && fov > 55)
            shape("circle", {
              cx: mid[0],
              cy: mid[1],
              r: 6,
              stroke: "#b4dcff",
            });
        }
        if (refs && active && !portfolio)
          for (const p of field.references) {
            const xy = project(p);
            if (xy)
              shape("circle", {
                cx: xy[0],
                cy: xy[1],
                r: 10,
                stroke: "#70f3e6",
                "stroke-width": 1.4,
                "data-reference": 1,
              });
          }
      }
    }
    win.requestAnimationFrame(paint);
  }
  let start: Pair | undefined;
  let dragged = false;
  doc.addEventListener(
    "pointerdown",
    (event) => {
      start = [event.clientX, event.clientY];
      dragged = false;
    },
    true,
  );
  doc.addEventListener(
    "pointermove",
    (event) => {
      if (
        start &&
        Math.hypot(start[0] - event.clientX, start[1] - event.clientY) > 4
      )
        dragged = true;
    },
    true,
  );
  doc.addEventListener(
    "pointerup",
    () => {
      start = undefined;
    },
    true,
  );
  viewer.on("click", (p) => {
    if (dragged) return;
    if (!Number.isFinite(p.ra)) return;
    events.pick(fields.filter((f) => contains(f.wcs, p)).map((f) => f.slug));
  });
  let motion = 0;
  function stop() {
    win.cancelAnimationFrame(motion);
    motion = 0;
    dirty = true;
  }
  doc.addEventListener("wheel", stop, { passive: true });
  doc.addEventListener("pointerdown", stop);
  function setView(v: View) {
    stop();
    move(v);
  }
  function move(v: View) {
    viewer.gotoRaDec(v.ra, v.dec);
    viewer.setFoV(v.fov);
  }
  function fitField(p?: Project, animate = false) {
    const aspect = frame.clientWidth / frame.clientHeight;
    const target = p?.overlay ? fit(p.overlay.wcs, aspect, portfolio) : home;
    if (
      !portfolio ||
      !animate ||
      win.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return setView(target);
    stop();
    const [ra, dec] = viewer.getRaDec(),
      [fov] = viewer.getFoV();
    const delta = wrap(target.ra - ra + 180) - 180;
    const separation = Math.hypot(delta, target.dec - dec);
    const start = win.performance.now();
    function travel(now: number) {
      const t = Math.min(
        1,
        Math.max(0, (now - start) / (separation > 25 ? 1150 : 650)),
      );
      const u = t * t * (3 - 2 * t);
      move({
        ra: wrap(ra + delta * u),
        dec: dec + (target.dec - dec) * u,
        fov: Math.min(
          170,
          fov +
            (target.fov - fov) * u +
            4 * u * (1 - u) * Math.min(55, separation * 0.5),
        ),
      });
      if (t < 1) motion = win.requestAnimationFrame(travel);
      else {
        motion = 0;
        dirty = true;
      }
    }
    motion = win.requestAnimationFrame(travel);
  }

  // Keep calibrated frames on the celestial sphere as the user pans between
  // them. Alignment test fixtures still switch one at a time for comparison.
  const layers = new Map<string, Layer>();
  const requested = new Set<string>();
  const failed = new Set<string>();
  function loadPlate(p: Project) {
    if (!p.overlay?.image || requested.has(p.slug)) return;
    requested.add(p.slug);
    const id = "plate-" + p.slug;
    const layer = A.image(new URL(p.overlay.image, location.href).href, {
      name: p.title,
      imgFormat: "jpeg",
      wcs: header(p.overlay.wcs),
      opacity: Number.EPSILON,
      successCallback: () =>
        win.setTimeout(() => {
          if (signal.aborted) return;
          layers.set(p.slug, layer);
          layer.setOpacity(alpha);
          if (p.slug === selected) events.photo("ready");
        }, 0),
      errorCallback: () => {
        if (signal.aborted) return;
        failed.add(p.slug);
        if (p.slug === selected) events.photo("Image unavailable.");
      },
    });
    viewer.setOverlayImageLayer(layer, id);
  }
  function select(p?: Project) {
    selected = p?.slug ?? "";
    dirty = true;
    if (portfolio) {
      if (p) loadPlate(p);
      events.photo(
        layers.has(selected)
          ? "ready"
          : failed.has(selected)
            ? "Image unavailable."
            : selected
              ? "Loading image…"
              : "",
      );
      return;
    }
    const ticket = ++sequence;
    if (current) {
      current.setOpacity(0);
      viewer.removeImageLayer("photo-" + (ticket - 1));
      current = undefined;
    }
    if (!p?.overlay) {
      events.photo("");
      return;
    }
    events.photo("Loading image…");
    const name = "photo-" + ticket;
    // Each pending layer starts invisible. Aladin substitutes 1 for numeric 0
    // at construction and caches settings by URL, so give each request its own key.
    const url = new URL(p.image, location.href);
    url.hash = String(ticket);
    const layer = A.image(url.href, {
      name: p.title,
      imgFormat: "jpeg",
      wcs: header(p.overlay.wcs),
      opacity: Number.EPSILON,
      successCallback: () => {
        // Defer until the asynchronous add has registered the layer.
        win.setTimeout(() => {
          if (signal.aborted) return;
          if (ticket !== sequence) {
            viewer.removeImageLayer(name);
            return;
          }
          current = layer;
          layer.setOpacity(alpha);
          events.photo("ready");
        }, 0);
      },
      errorCallback: () => {
        if (!signal.aborted && ticket === sequence)
          events.photo("Image unavailable. The footprint is still shown.");
      },
    });
    viewer.setOverlayImageLayer(layer, name);
  }
  win.requestAnimationFrame(paint);
  return {
    select,
    fit: fitField,
    setView,
    zoom: (factor: number) => {
      stop();
      viewer.setFoV(Math.max(0.25, Math.min(170, viewer.getFoV()[0] * factor)));
    },
    settings: (
      value: number,
      borders: boolean,
      markers: boolean,
      grid: boolean,
    ) => {
      alpha = value;
      outlines = borders;
      refs = markers;
      dirty = true;
      current?.setOpacity(alpha);
      for (const layer of layers.values()) layer.setOpacity(alpha);
      viewer.setCooGrid({ enabled: grid });
    },
  };
}
export type Viewer = Awaited<ReturnType<typeof mount>>;
