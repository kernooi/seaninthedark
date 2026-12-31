"use client";
import Image from "next/image";
import { Maximize, Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/data/projects";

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
  const [zoom, scale] = useState(1);
  useEffect(() => {
    const el = modal.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function close() {
    modal.current?.close();
    onClose();
  }
  function change(next: number) {
    const el = area.current!;
    const x = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth;
    const y = (el.scrollTop + el.clientHeight / 2) / el.scrollHeight;
    scale(next);
    requestAnimationFrame(() =>
      el.scrollTo(
        x * el.scrollWidth - el.clientWidth / 2,
        y * el.scrollHeight - el.clientHeight / 2,
      ),
    );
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
          disabled={zoom === 1}
          aria-label="Zoom out"
          onClick={() => change(zoom - 1)}
        >
          <Minus />
        </button>
        <button
          className="icon"
          disabled={zoom === 3}
          aria-label="Zoom in"
          onClick={() => change(zoom + 1)}
        >
          <Plus />
        </button>
        <button className="icon" aria-label="Close full view" onClick={close}>
          <X />
        </button>
      </div>
      <div
        className="pan"
        ref={area}
        tabIndex={0}
        onDoubleClick={() => change(zoom === 1 ? 2 : 1)}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse")
            e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (
            e.currentTarget.hasPointerCapture(e.pointerId) &&
            e.pointerType === "mouse"
          )
            e.currentTarget.scrollBy(-e.movementX, -e.movementY);
        }}
      >
        <Image
          unoptimized
          draggable={false}
          loading="eager"
          src={photo.image}
          alt={photo.alt}
          width={width}
          height={height}
          style={{
            width: `min(${100 * zoom}%, ${(100 * zoom * width) / height}cqh, ${width}px)`,
            cursor: zoom === 1 ? "zoom-in" : "grab",
          }}
        />
      </div>
    </dialog>
  );
}
