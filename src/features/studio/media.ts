import { createHash } from "node:crypto";
import sharp from "sharp";
export const limit = 24 * 1024 ** 2;
export function digest(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}
export async function render(bytes: Buffer) {
  if (!bytes.length || bytes.length > limit)
    throw Error("Use a JPEG or PNG under 24 MiB.");
  const input = sharp(bytes, { limitInputPixels: 50000000, failOn: "warning" });
  const meta = await input.metadata();
  if (
    !["jpeg", "png"].includes(meta.format) ||
    (meta.pages ?? 1) > 1 ||
    Math.min(meta.width, meta.height) < 64
  )
    throw Error("Use a single JPEG or PNG at least 64 pixels on each side.");
  const photo = input
    .rotate()
    .flatten({ background: "#060910" })
    .toColourspace("srgb");
  const outputs: Record<string, Buffer> = {};
  const manifest: Record<
    string,
    { width: number; height: number; digest: string }
  > = {};
  const specs = [
    ["atlas.jpg", 2560],
    ["display.webp", 2560],
    ["fallback.jpg", 2560],
    ["medium.webp", 1600],
    ["small.webp", 960],
    ["thumb.webp", 480],
    ["social.jpg", 1200],
  ] as const;
  for (const [name, width] of specs) {
    const social = name === "social.jpg";
    const image = photo.clone().resize({
      width,
      height: social ? 630 : width,
      fit: social ? "cover" : "inside",
      withoutEnlargement: true,
    });
    const { data, info } = await (
      name.endsWith("jpg")
        ? image.jpeg({
            quality: name === "atlas.jpg" ? 96 : 90,
            chromaSubsampling: "4:4:4",
          })
        : image.webp({ quality: 90 })
    ).toBuffer({ resolveWithObject: true });
    if (data.length > limit)
      throw Error("The converted photo is too large. Export a smaller image.");
    outputs[name] = data;
    manifest[name] = {
      width: info.width,
      height: info.height,
      digest: digest(data),
    };
  }
  outputs["source." + (meta.format === "png" ? "png" : "jpg")] = bytes;
  return { outputs, manifest };
}
