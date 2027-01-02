import {
  contains,
  fit,
  geometry,
  pixel,
  sky,
  type Tan,
  type View,
} from "@/lib/astronomy/tan";
import { camera, projection, surveyUrl } from "./plane";
import type { mount as desktop } from "./adapter";

// Mobile WebKit can evict the whole tab under GPU pressure. This path
// doesn't initialise WebGL, WebAssembly, a tile cache or an animation loop.
export const mount: typeof desktop = async (
  host,
  projects,
  live,
  events,
  signal,
) => {
  const fields = projects.flatMap((p) =>
    p.overlay?.image
      ? [
          {
            slug: p.slug,
            url: p.overlay.image,
            w: p.overlay.wcs,
            ...geometry(p.overlay.wcs),
          },
        ]
      : [],
  );
  const root = document.createElement("div");
  root.className = "mobile-sky";
  root.setAttribute("role", "img");
  root.setAttribute(
    "aria-label",
    "Sky map. Drag to pan and pinch to zoom. Use Find a photograph to browse.",
  );
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  root.append(canvas);
  host.append(root);
  const layers = new Map<string, HTMLImageElement>();
  let current = "",
    alpha = 1,
    edges = false,
    grid = false;
  let view: View = { ra: 84, dec: -3, fov: 12 };
  let frame = 0,
    timer = 0,
    request: AbortController | undefined;
  let survey: { img: HTMLImageElement; w: Tan } | undefined;
  let stars: number[][] = [];
  const screen = () => camera(view, root.clientWidth, root.clientHeight);
  function schedule() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(draw);
  }
  if (!live)
    fetch("/stars.json", { signal })
      .then((r) => r.json())
      .then((data) => {
        stars = data.stars;
        schedule();
      })
      .catch(() => {
        if (!signal.aborted) events.photo("Local star chart unavailable.");
      });
  function discard(img: HTMLImageElement) {
    img.onload = img.onerror = null;
    img.removeAttribute("src");
    img.remove();
  }
  function position(img: HTMLImageElement, w: Tan, map: Tan) {
    img.width = w.width;
    img.height = w.height;
    img.style.transform = "matrix3d(" + projection(w, map).join(",") + ")";
  }
  function draw() {
    frame = 0;
    const map = screen(),
      { width, height } = map;
    if (!width || !height) return;
    if (survey) {
      survey.img.hidden = !pixel(map, survey.w);
      if (!survey.img.hidden) position(survey.img, survey.w, map);
    }
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#fff";
    for (const [ra, dec, mag] of stars) {
      const pt = pixel(map, { ra, dec });
      if (!pt || pt.x < 0 || pt.x > width || pt.y < 0 || pt.y > height)
        continue;
      ctx.globalAlpha = Math.max(0.15, Math.min(1, 1.32 - mag * 0.16));
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.7, 2.6 - mag * 0.34), 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const visible = fields
      .filter((f) => {
        const pts = f.boundary.map((pt) => pixel(map, pt));
        return (
          pts.every((pt) => pt !== null) &&
          ![
            pts.every((p) => p!.x < 0),
            pts.every((p) => p!.x > width),
            pts.every((p) => p!.y < 0),
            pts.every((p) => p!.y > height),
          ].some(Boolean)
        );
      })
      .sort((a, b) => Number(b.slug === current) - Number(a.slug === current))
      .slice(0, 3);
    if (!visible.some((f) => f.slug === current)) events.photo("ready");
    for (const [id, img] of layers)
      if (!visible.some((f) => f.slug === id)) {
        discard(img);
        layers.delete(id);
      }
    for (const f of visible) {
      let img = layers.get(f.slug);
      if (!img) {
        img = new Image();
        img.alt = "";
        img.decoding = "async";
        img.onload = () => {
          if (f.slug === current) events.photo("ready");
        };
        img.onerror = () => {
          if (f.slug === current) events.photo("Image unavailable.");
        };
        img.src = f.url;
        layers.set(f.slug, img);
        root.insertBefore(img, canvas);
      }
      position(img, f.w, map);
      img.style.opacity = String(alpha);
      img.style.zIndex = f.slug === current ? "2" : "1";
      if (edges) {
        ctx.strokeStyle = "#ffcf78";
        ctx.beginPath();
        for (const p of f.boundary) {
          const xy = pixel(map, p)!;
          ctx.lineTo(xy.x + 0.5, xy.y + 0.5);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    if (grid) {
      ctx.strokeStyle = "#a0c6ff80";
      const step =
        [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30].find((x) => x >= view.fov / 7) ??
        30;
      const radius = Math.min(
        180,
        view.fov * Math.max(1, height / width) * 1.5,
      );
      const span = Math.min(
        180,
        radius / Math.max(0.01, Math.cos((view.dec * Math.PI) / 180)),
      );
      const left = Math.floor((view.ra - span) / step) * step,
        right = view.ra + span;
      const low = Math.max(-90, Math.floor((view.dec - radius) / step) * step),
        high = Math.min(90, view.dec + radius);
      function line(ra: number, dec: number, dx: number, dy: number) {
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= 64; i++) {
          const p = pixel(map, {
            ra: ra + (dx * i) / 64,
            dec: dec + (dy * i) / 64,
          });
          if (!p) {
            pen = false;
            continue;
          }
          if (pen) ctx.lineTo(p.x, p.y);
          else ctx.moveTo(p.x, p.y);
          pen = true;
        }
        ctx.stroke();
      }
      for (let ra = left; ra <= right; ra += step) line(ra, low, 0, high - low);
      for (let dec = low; dec <= high; dec += step)
        line(left, dec, right - left, 0);
    }
    events.change(view);
  }
  async function background() {
    const pending = (request = new AbortController());
    const timeout = window.setTimeout(() => pending.abort(), 18000);
    const map = screen();
    const ratio = Math.min(1.6, 1024 / Math.max(map.width, map.height));
    const w = camera(
      view,
      Math.round(map.width * ratio),
      Math.round(map.height * ratio),
    );
    try {
      const response = await fetch(surveyUrl(w), { signal: pending.signal });
      if (!response.ok) throw Error();
      const img = new Image();
      img.alt = "";
      img.className = "survey-cutout";
      const url = URL.createObjectURL(await response.blob());
      try {
        img.src = url;
        await img.decode();
      } finally {
        URL.revokeObjectURL(url);
      }
      if (signal.aborted || request !== pending) return;
      if (survey) discard(survey.img);
      survey = { w, img };
      position(img, w, screen());
      root.prepend(img);
      events.tiles(true);
    } catch {
      if (!signal.aborted && request === pending) events.tiles(false);
    } finally {
      clearTimeout(timeout);
    }
  }
  function move(next: View) {
    view = { ...next, fov: Math.max(0.25, Math.min(150, next.fov)) };
    schedule();
    if (live) {
      clearTimeout(timer);
      request?.abort();
      request = undefined;
      timer = window.setTimeout(background, 380);
    }
  }
  function zoom(factor: number) {
    move({ ...view, fov: view.fov * factor });
  }
  const touches = new Map<number, { x: number; y: number }>();
  let moved = false;
  root.addEventListener(
    "pointerdown",
    (e) => {
      if (touches.size >= 2) return;
      root.setPointerCapture(e.pointerId);
      moved = touches.size > 0;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    },
    { signal },
  );
  root.addEventListener(
    "pointermove",
    (e) => {
      const old = touches.get(e.pointerId);
      if (!old) return;
      const dx = e.clientX - old.x,
        dy = e.clientY - old.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      const other = [...touches.values()].find((p) => p !== old);
      const factor = other
        ? Math.hypot(old.x - other.x, old.y - other.y) /
          Math.max(2, Math.hypot(e.clientX - other.x, e.clientY - other.y))
        : 1;
      const map = screen();
      const fov = Math.max(0.25, Math.min(150, view.fov * factor));
      const ratio =
        Math.tan((fov * Math.PI) / 360) / Math.tan((view.fov * Math.PI) / 360);
      const bounds = root.getBoundingClientRect();
      const x = other
        ? (other.x + e.clientX) / 2 - bounds.left - map.width / 2
        : 0;
      const y = other
        ? (other.y + e.clientY) / 2 - bounds.top - map.height / 2
        : 0;
      const centre = sky(
        map,
        (map.width - 1) / 2 - dx / touches.size + x * (1 - ratio),
        (map.height - 1) / 2 - dy / touches.size + y * (1 - ratio),
      );
      move({ ...centre, fov });
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    },
    { signal },
  );
  root.addEventListener(
    "pointerup",
    (e) => {
      if (!touches.delete(e.pointerId) || moved) return;
      const r = root.getBoundingClientRect();
      const p = sky(
        screen(),
        e.clientX - r.left - 0.5,
        e.clientY - r.top - 0.5,
      );
      events.pick(fields.filter((f) => contains(f.w, p)).map((f) => f.slug));
    },
    { signal },
  );
  root.addEventListener(
    "lostpointercapture",
    (e) => touches.delete(e.pointerId),
    { signal },
  );
  root.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom(Math.exp(Math.min(240, Math.max(-240, e.deltaY)) * 0.002));
    },
    { passive: false, signal },
  );
  const observer = new ResizeObserver(() => move(view));
  observer.observe(root);
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      request?.abort();
      for (const img of layers.values()) discard(img);
      if (survey) discard(survey.img);
      root.remove();
    },
    { once: true },
  );
  return {
    select(p) {
      current = p?.slug ?? "";
      const img = layers.get(current);
      events.photo(
        img?.complete && img.naturalWidth ? "ready" : "Loading image…",
      );
      schedule();
    },
    fit(p) {
      if (!p?.overlay) return;
      const v = fit(p.overlay.wcs, root.clientWidth / root.clientHeight, true);
      move({
        ...v,
        fov:
          (360 / Math.PI) * Math.atan(2.02 * Math.tan((v.fov * Math.PI) / 720)),
      });
    },
    setView: move,
    zoom,
    settings(value, borders, _refs, showGrid) {
      alpha = value;
      edges = borders;
      grid = showGrid;
      schedule();
    },
  };
};
