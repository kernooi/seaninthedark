"use client";
import Image from "next/image";
import { Maximize, Minus, Plus, X, Scan, Share2, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/data/projects";

export function SharePhoto({
  title,
  getUrl,
}: {
  title: string;
  getUrl?: () => string;
}) {
  const [manualUrl, setManualUrl] = useState("");
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 2500);
    return () => clearTimeout(timer);
  }, [status]);
  async function share() {
    const url = getUrl?.() ?? location.origin + location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setManualUrl(url);
      setStatus("manual");
    }
  }
  return (
    <div className="project-share">
      <button className="row" onClick={share} aria-live="polite">
        {status === "copied" ? (
          <>
            <Check />
            Link copied
          </>
        ) : (
          <>
            <Share2 />
            {getUrl ? "Share view" : "Share"}
          </>
        )}
      </button>
      {status === "manual" && (
        <input
          aria-label="Copy photo link"
          autoFocus
          onFocus={(e) => e.target.select()}
          readOnly
          value={manualUrl}
        />
      )}
    </div>
  );
}
export function Photo({ photo }: { photo: Project }) {
  const [open, setOpen] = useState(false);
  const [width, height] = photo.size ?? [1620, 1080];
  return (
    <>
      <button
        className="print"
        aria-label="Open full view"
        onClick={() => setOpen(true)}
      >
        <Image
          unoptimized
          loading="eager"
          src={photo.image}
          width={width}
          height={height}
          alt={photo.alt}
        />
        <span className="icon">
          <Maximize />
        </span>
      </button>
      {open && <Lightbox photo={photo} onClose={() => setOpen(false)} />}
    </>
  );
}

export default function Lightbox({
  photo,
  onClose,
}: {
  photo: Project;
  onClose: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [width, height] = photo.size ?? [1620, 1080];
  const image = useRef<HTMLImageElement>(null);
  const command = useRef<(factor: number) => void>(() => {});
  const [percent, setPercent] = useState(100);
  useEffect(() => {
    const dialog = modal.current!,
      panel = area.current!,
      img = image.current!;
    const controller = new AbortController(),
      { signal } = controller;
    const pointers = new Map<number, { x: number; y: number }>();
    dialog.showModal();
    panel.focus({ preventScroll: true });
    let z = 1,
      x = 0,
      y = 0;
    function draw() {
      const w = panel.clientWidth,
        h = panel.clientHeight;
      const fit = Math.min(w / width, h / height, 1);
      const scale = fit * z;
      const dx = Math.max(0, (width * scale - w) / 2),
        dy = Math.max(0, (height * scale - h) / 2);
      x = Math.max(-dx, Math.min(dx, x));
      y = Math.max(-dy, Math.min(dy, y));
      img.style.transform =
        "translate3d(" + x + "px," + y + "px,0) scale(" + scale + ")";
      panel.style.cursor =
        z === 1 ? "default" : pointers.size ? "grabbing" : "grab";
      setPercent(Math.round(z * 100));
    }
    function zoom(factor: number, px = 0, py = 0) {
      const next = Math.min(8, Math.max(1, z * factor));
      x = px + ((x - px) * next) / z;
      y = py + ((y - py) * next) / z;
      z = next;
      draw();
    }
    command.current = zoom;
    const observer = new ResizeObserver(draw);
    observer.observe(panel);
    draw();
    function point(e: MouseEvent) {
      const r = panel.getBoundingClientRect();
      return {
        x: e.clientX - r.left - r.width / 2,
        y: e.clientY - r.top - r.height / 2,
      };
    }
    panel.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const p = point(e);
        const delta =
          e.deltaY *
          (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? panel.clientHeight : 1);
        zoom(
          Math.exp(
            -Math.max(-180, Math.min(180, delta)) * (e.ctrlKey ? 0.009 : 0.002),
          ),
          p.x,
          p.y,
        );
      },
      { passive: false, signal },
    );
    panel.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0 || pointers.size >= 2) return;
        panel.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, point(e));
        draw();
      },
      { signal },
    );
    panel.addEventListener(
      "pointermove",
      (e) => {
        const prev = pointers.get(e.pointerId);
        if (!prev) return;
        const now = point(e);
        pointers.delete(e.pointerId);
        const other = pointers.values().next().value;
        pointers.set(e.pointerId, now);
        if (other) {
          const before = Math.hypot(prev.x - other.x, prev.y - other.y);
          const after = Math.hypot(now.x - other.x, now.y - other.y);
          x += (now.x - prev.x) / 2;
          y += (now.y - prev.y) / 2;
          zoom(
            after / Math.max(1, before),
            (now.x + other.x) / 2,
            (now.y + other.y) / 2,
          );
        } else {
          x += now.x - prev.x;
          y += now.y - prev.y;
          draw();
        }
      },
      { signal },
    );
    panel.addEventListener(
      "lostpointercapture",
      (e) => {
        pointers.delete(e.pointerId);
        draw();
      },
      { signal },
    );
    dialog.addEventListener(
      "keydown",
      (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        switch (e.key) {
          case "+":
          case "=":
            zoom(1.3);
            break;
          case "-":
            zoom(1 / 1.3);
            break;
          case "0":
            zoom(0);
            break;
          case "ArrowRight":
            x -= 70;
            break;
          case "ArrowLeft":
            x += 70;
            break;
          case "ArrowDown":
            y -= 70;
            break;
          case "ArrowUp":
            y += 70;
            break;
          default:
            return;
        }
        e.preventDefault();
        draw();
      },
      { signal },
    );
    return () => {
      controller.abort();
      observer.disconnect();
      dialog.close();
    };
  }, [width, height]);
  function close() {
    modal.current?.close();
    onClose();
  }
  return (
    <dialog
      ref={modal}
      className="lightbox"
      aria-label={photo.title}
      onCancel={close}
    >
      <div className="row">
        <h2>{photo.title}</h2>
        <button
          className="icon"
          disabled={percent <= 100}
          aria-label="Zoom out"
          onClick={() => command.current(1 / 1.3)}
        >
          <Minus />
        </button>
        <output aria-label="Zoom relative to fit">{percent}%</output>
        <button
          className="icon"
          disabled={percent >= 800}
          aria-label="Zoom in"
          onClick={() => command.current(1.3)}
        >
          <Plus />
        </button>
        <button
          className="icon"
          aria-label="Fit to screen"
          title="Fit to screen"
          disabled={percent <= 100}
          onClick={() => command.current(0)}
        >
          <Scan />
        </button>
        <button className="icon" aria-label="Close full view" onClick={close}>
          <X />
        </button>
      </div>
      <div
        className="pan"
        ref={area}
        tabIndex={0}
        role="region"
        aria-label="Scroll or pinch to zoom. Drag or use arrow keys to move. Press zero to fit."
      >
        <Image
          ref={image}
          unoptimized
          draggable={false}
          loading="eager"
          src={photo.image}
          alt={photo.alt}
          width={width}
          height={height}
          style={{ width, height }}
        />
      </div>
      {percent === 100 && (
        <div className="zoom-help">
          <span>Scroll to zoom · Drag to pan</span>
          <span>Pinch to zoom · Drag to pan</span>
        </div>
      )}
    </dialog>
  );
}
