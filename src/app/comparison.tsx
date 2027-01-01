"use client";
import Image from "next/image";
import { useState } from "react";
import type { Stage } from "@/features/studio/model";
import { ChevronsLeftRight } from "lucide-react";

export default function Comparison({
  stages,
  image,
  title,
  preview = false,
}: {
  stages: Stage[];
  image: string;
  title: string;
  preview?: boolean;
}) {
  const [selected, select] = useState(0);
  const [split, move] = useState(50);
  const stage = stages[selected] ?? stages[0];
  if (!stage) return null;
  const before =
    image.slice(0, image.lastIndexOf("/") + 1) +
    stage.file +
    (preview ? "?preview" : "");
  const both = stage.aligned && split > 0 && split < 100;
  return (
    <section className="process" aria-label="Processing stages">
      <div className="eyebrow">Processing</div>
      <h2>
        From capture to <em>final image</em>
      </h2>
      {stages.length > 1 && (
        <div className="process-buttons">
          {stages.map((item, i) => (
            <button
              key={item.file}
              aria-pressed={stage === item}
              onClick={() => {
                select(i);
                move(50);
              }}
            >
              {i + 1}. {item.label}
            </button>
          ))}
        </div>
      )}
      <div className="process-frame" key={stage.file}>
        <Image
          unoptimized
          alt={title + " — final image"}
          src={image}
          width={stage.width}
          height={stage.height}
          style={{
            display: !stage.aligned && split !== 0 ? "none" : undefined,
          }}
        />
        {split !== 0 && (
          <Image
            className={stage.aligned ? "process-before" : ""}
            unoptimized
            src={before}
            width={stage.width}
            height={stage.height}
            alt={title + " — " + stage.label}
            style={{
              clipPath: stage.aligned
                ? "inset(0 " + (100 - split) + "% 0 0)"
                : undefined,
            }}
          />
        )}
        {stage.aligned && (
          <>
            {both && (
              <span className="divider" style={{ left: split + "%" }}>
                <ChevronsLeftRight />
              </span>
            )}
            <input
              type="range"
              min="0"
              max="100"
              value={split}
              aria-label={"Compare " + stage.label + " with final image"}
              aria-valuetext={split + "% " + stage.label}
              onChange={(e) => move(+e.target.value)}
            />
          </>
        )}
      </div>
      <div className="process-buttons">
        <button
          aria-pressed={stage.aligned ? split === 100 : split !== 0}
          onClick={() => move(100)}
        >
          {stage.label}
        </button>
        {stage.aligned && (
          <button aria-pressed={both} onClick={() => move(50)}>
            Compare
          </button>
        )}
        <button aria-pressed={split === 0} onClick={() => move(0)}>
          Final image
        </button>
      </div>
      {stage.note && <p>{stage.note}</p>}
    </section>
  );
}
