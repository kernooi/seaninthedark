import { it, expect, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { autoAlign } from "../../src/features/studio/auto-align";
import { pixel, sky, validate } from "../../src/lib/astronomy/tan";
import { commit } from "../../src/features/studio/commit";
import { blank } from "../../src/features/studio/model";
import { digest } from "../../src/features/studio/media";
import sharp from "sharp";
import photos from "../../src/lib/data/sky.json";
import catalogue from "../fixtures/catalogue.json";

const { db, request } = vi.hoisted(() => ({ db: vi.fn(), request: vi.fn() }));
vi.mock("../../src/features/studio/server", () => ({
  db,
  request,
  Problem: Error,
}));

for (const name of Object.keys(photos) as (keyof typeof photos)[]) {
  it(
    "locates " + name + " without title or coordinates",
    async () => {
      const img = await sharp("public/photos/" + name + ".webp")
        .jpeg({ quality: 96, chromaSubsampling: "4:4:4" })
        .toBuffer();
      const result = await autoAlign(img);
      expect(result).not.toBeNull();
      const { asset, wcs } = photos[name];
      const expected = validate(wcs, asset, asset);
      const actual = validate(result!.wcs, asset, asset);
      const { width, height } = asset;
      for (const [x, y] of [
        [0.5, 0.5],
        [0.1, 0.1],
        [0.9, 0.1],
        [0.9, 0.9],
        [0.1, 0.9],
      ]) {
        const target = sky(expected, x * width, y * height);
        const p = pixel(actual, target)!;
        expect(Math.hypot(p.x - x * width, p.y - y * height)).toBeLessThan(6);
      }
      // Check the actual corrected pixels, independent of the model's fit score.
      const data = await sharp(result!.jpeg).greyscale().raw().toBuffer();
      const offsets = catalogue[name]
        .map((star) => {
          const p = pixel(actual, star)!;
          let peak = 0,
            offset = Infinity;
          for (let y = Math.round(p.y) - 4; y <= Math.round(p.y) + 4; y++)
            for (let x = Math.round(p.x) - 4; x <= Math.round(p.x) + 4; x++) {
              const value = data[y * width + x];
              if (value > peak) {
                peak = value;
                offset = Math.hypot(p.x - x, p.y - y);
              }
            }
          return offset;
        })
        .sort((a, b) => a - b);
      expect(offsets[Math.floor(offsets.length / 2)]).toBeLessThan(2);
    },
    20000,
  );
}
it("rejects a featureless frame and artificial stars", async () => {
  const blank = await sharp({
    create: { width: 800, height: 600, channels: 3, background: "black" },
  })
    .jpeg()
    .toBuffer();
  expect(await autoAlign(blank)).toBeNull();
  expect(
    await autoAlign(
      await sharp("tests/fixtures/orion-wide.jpg").jpeg().toBuffer(),
    ),
  ).toBeNull();
}, 15000);

it("saves a verified private layer, clears it on a failed replacement and respects opt-out", async () => {
  const project = randomUUID();
  const image = await sharp("public/photos/orion.webp").png().toBuffer();
  request.mockResolvedValue({});
  async function save(photo: Buffer, expected: number, autoMap?: boolean) {
    const form = new FormData();
    form.set(
      "command",
      JSON.stringify({
        project,
        op: "save",
        expected,
        data: blank,
        autoMap,
        verified: true,
        mapped: true,
      }),
    );
    form.set("photo", new File([new Uint8Array(photo)], "image.png"));
    db.mockResolvedValueOnce(
      expected ? [{ version: expected, draft_id: "old" }] : [],
    );
    if (expected)
      db.mockResolvedValueOnce([
        { solution_id: "previous", asset_id: "previous", data: blank },
      ]);
    db.mockImplementation(async (path: string) =>
      path === "sky_solutions" ? [{ id: "matched" }] : [],
    );
    await commit(form, "test-owner");
    expect(db.mock.calls.at(-1)?.[0]).toBe("rpc/studio_commit");
    return db.mock.calls.at(-1)?.[2];
  }
  expect(await save(image, 0)).toMatchObject({
    op: "save",
    payload: { verified: true, mapped: true, solution: "matched" },
  });
  const jpeg = request.mock.calls.find(([path]) =>
    path.endsWith("/atlas.jpg"),
  )![2].body;
  const media = db.mock.calls.find(([path]) => path === "media_assets")![2];
  const solution = db.mock.calls.find(([path]) => path === "sky_solutions")![2];
  expect(media.digest).toBe(digest(jpeg));
  expect(JSON.parse(solution.header).asset).toMatchObject({
    id: media.id,
    digest: media.digest,
  });
  const empty = await sharp({
    create: { width: 800, height: 600, channels: 3, background: "black" },
  })
    .png()
    .toBuffer();
  for (const change of [await save(empty, 1), await save(image, 2, false)]) {
    expect(change.payload).toMatchObject({
      verified: false,
      mapped: false,
      solution: null,
    });
  }
}, 30000);

it("keeps a new processing stage separate until framing is confirmed", async () => {
  const project = randomUUID();
  const asset = randomUUID();
  const form = new FormData();
  const save = (data: typeof blank) => {
    form.set(
      "command",
      JSON.stringify({ project, op: "save", expected: 1, data }),
    );
    db.mockResolvedValueOnce([{ version: 1, draft_id: "draft" }])
      .mockResolvedValueOnce([{ asset_id: asset, data }])
      .mockResolvedValueOnce([{ width: 900, height: 600 }]);
    return commit(form, "test-owner");
  };
  const bytes = await sharp("public/photos/orion.webp")
    .resize(400)
    .png()
    .toBuffer();
  form.set("stage", new File([new Uint8Array(bytes)], "stack.png"));
  form.set("stageLabel", "Stack");
  form.set("stageNote", "");
  await save(blank);
  const data = db.mock.calls.at(-1)?.[2].payload.data;
  expect(data.stages[0]).toMatchObject({
    aligned: false,
    width: 400,
    label: "Stack",
  });
  expect(request.mock.calls.at(-1)?.[0]).toBe(
    "/storage/v1/object/studio/" + asset + "/" + data.stages[0].file,
  );
  form.delete("stage");
  data.stages[0].aligned = true;
  await expect(save({ ...blank, stages: data.stages })).rejects.toThrow(
    "Use separate views",
  );
});
