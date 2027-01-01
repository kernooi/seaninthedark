import { randomUUID } from "node:crypto";
import { z } from "zod";
import { portfolio } from "../../lib/data/portfolio";
import { db, request, Problem } from "./server";
import {
  fields,
  stageSchema,
  automaticSolver,
  missing,
  integration,
  type Media,
  type Revision,
} from "./model";
import { render, digest, limit } from "./media";
import { autoAlign } from "./auto-align";
import { parseSolution, describe } from "./solution";
import sharp from "sharp";

const command = z.strictObject({
  op: z.enum([
    "save",
    "publish",
    "restore",
    "withdraw",
    "archive",
    "reopen",
    "discard",
  ]),
  project: z.uuid(),
  expected: z.int().min(0),
  revision: z.uuid().optional(),
  data: fields.optional(),
  mapped: z.boolean().optional(),
  verified: z.boolean().optional(),
  solver: z.string().trim().max(120).optional(),
  autoMap: z.boolean().optional(),
});
async function upload(file: File, jwt: string, autoMap: boolean) {
  const id = randomUUID();
  const { outputs, manifest } = await render(
    Buffer.from(await file.arrayBuffer()),
  ).catch(() => {
    throw new Problem(
      "Image processing failed. Use a readable JPEG or PNG under 24 MiB and 50 megapixels, at least 64 px per side.",
    );
  });
  const result = autoMap
    ? await autoAlign(outputs["atlas.jpg"]).catch(() => {
        console.warn(
          "Automatic alignment unavailable. Keeping the gallery draft.",
        );
        return null;
      })
    : null;
  const aligned = result && result.jpeg.length <= limit ? result : null;
  if (aligned) {
    outputs["atlas.jpg"] = aligned.jpeg;
    manifest["atlas.jpg"].digest = digest(aligned.jpeg);
  }
  for (const [name, bytes] of Object.entries(outputs)) {
    await request("/storage/v1/object/studio/" + id + "/" + name, jwt, {
      method: "POST",
      headers: {
        "Content-Type": name.endsWith(".jpg")
          ? "image/jpeg"
          : name.endsWith(".webp")
            ? "image/webp"
            : "image/png",
        "Cache-Control": "no-store",
      },
      body: new Uint8Array(bytes),
    }).catch(() => {
      throw new Problem(
        "Upload failed. Your live photo is unchanged. Retry the upload.",
      );
    });
  }
  await db("media_assets", jwt, {
    id,
    ...manifest["atlas.jpg"],
    renditions: manifest,
  });
  let solution = null;
  if (aligned) {
    const binding = { id, ...manifest["atlas.jpg"] };
    const header = JSON.stringify({ asset: binding, wcs: aligned.wcs });
    solution = await storeSolution(binding, header, automaticSolver, jwt);
  }
  return { id, solution };
}
async function solve(file: File, asset: string, solver: string, jwt: string) {
  if (file.size > 131072 || !solver)
    throw new Problem("Name the solver and select a header under 128 KiB.");
  const [binding] = await db<Media[]>(
    "media_assets?select=id,digest,width,height&id=eq." + asset,
    jwt,
  );
  const image = Buffer.from(
    await (
      await request(
        "/storage/v1/object/authenticated/studio/" + asset + "/atlas.jpg",
        jwt,
      )
    ).arrayBuffer(),
  );
  const { width, height } = await sharp(image).metadata();
  if (
    binding.width !== width ||
    binding.height !== height ||
    binding.digest !== digest(image)
  )
    throw new Problem("The atlas file has changed. Upload and solve it again.");
  if (solver === automaticSolver)
    throw new Problem("Enter the name of your alignment tool.");
  return storeSolution(binding, await file.text(), solver, jwt);
}
async function storeSolution(
  binding: Media,
  header: string,
  solver: string,
  jwt: string,
) {
  let wcs;
  try {
    wcs = parseSolution(header, binding);
  } catch (e) {
    throw new Problem(
      e instanceof SyntaxError
        ? "Invalid JSON. Select a FITS header or a JSON solution."
        : e instanceof z.ZodError
          ? "Invalid asset binding."
          : (e as Error).message,
    );
  }
  const [solution] = await db<{ id: string }[]>("sky_solutions", jwt, {
    asset_id: binding.id,
    solver,
    header,
    wcs,
    geometry: describe(wcs),
  });
  return solution.id;
}
export async function commit(form: FormData, jwt: string) {
  const c = command.parse(JSON.parse(String(form.get("command"))));
  const { op, project, expected } = c;
  const file = form.get("photo"),
    sidecar = form.get("header");
  const photo = file instanceof File && file.size > 0 ? file : null,
    header = sidecar instanceof File && sidecar.size > 0 ? sidecar : null;
  const [record] = await db<{ version: number; draft_id: string }[]>(
    "projects?select=version,draft_id&id=eq." + project,
    jwt,
  );
  if ((record?.version ?? 0) !== expected)
    throw new Problem(
      "Another tab changed this project. Copy your edits and reload.",
      409,
    );
  const current = record
    ? (
        await db<Revision[]>("project_revisions?id=eq." + record.draft_id, jwt)
      )[0]
    : undefined;
  let payload: object = { revision: c.revision };
  if (op === "save") {
    const data = fields.parse(c.data);
    const addition = form.get("stage");
    if (photo) {
      data.stages = [];
      if (addition)
        throw new Problem(
          "Save the replacement photo before adding a processing stage.",
        );
    }
    const previous = current?.data.stages ?? [];
    for (const stage of data.stages) {
      if (
        !previous.some(
          (p) =>
            p.file === stage.file &&
            p.width === stage.width &&
            p.height === stage.height,
        )
      )
        throw new Problem("Choose a stage from the current version.");
    }
    if (data.stages.length || addition) {
      if (!current?.asset_id) throw new Problem("Save your final photo first.");
      const [final] = await db<Media[]>(
        "media_assets?select=width,height&id=eq." + current.asset_id,
        jwt,
      );
      for (const stage of data.stages) {
        if (
          stage.aligned &&
          (stage.width !== final.width || stage.height !== final.height)
        )
          throw new Problem(
            "Use separate views for different image dimensions.",
          );
      }
      if (addition instanceof File) {
        if (data.stages.length >= 8 || addition.size > limit)
          throw new Problem("Use up to eight stages under 24 MB each.");
        const image = sharp(Buffer.from(await addition.arrayBuffer()), {
          limitInputPixels: 50000000,
        });
        const meta = await image.metadata().catch(() => null);
        if (
          !meta ||
          !["png", "jpeg"].includes(meta.format) ||
          (meta.pages ?? 1) !== 1
        )
          throw new Problem("Choose a JPEG or PNG for the processing stage.");
        const { data: bytes, info } = await image
          .rotate()
          .flatten({ background: "#060910" })
          .resize({
            width: 2560,
            height: 2560,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 90 })
          .toBuffer({ resolveWithObject: true });
        const stage = stageSchema.parse({
          file: "stage" + randomUUID().replaceAll("-", "") + ".webp",
          label: form.get("stageLabel"),
          note: form.get("stageNote"),
          aligned: false,
          width: info.width,
          height: info.height,
        });
        await request(
          "/storage/v1/object/studio/" + current.asset_id + "/" + stage.file,
          jwt,
          {
            method: "POST",
            headers: { "Content-Type": "image/webp" },
            body: new Uint8Array(bytes),
          },
        );
        data.stages.push(stage);
      }
    }
    let asset = current?.asset_id ?? null,
      solution = current?.solution_id ?? null;
    if (photo) {
      if (header)
        throw new Problem(
          "Save the new photo first, then solve its atlas JPEG.",
        );
      const uploaded = await upload(photo, jwt, c.autoMap ?? true);
      asset = uploaded.id;
      solution = uploaded.solution;
    }
    if (header) {
      if (!asset) throw new Problem("Save a photo first.");
      solution = await solve(header, asset, c.solver ?? "", jwt);
    }
    // For replacements, only a fresh server-side match can enable the layer.
    const verified = !!solution && !header && (!!photo || !!c.verified);
    const mapped = verified && (!!photo || !!c.mapped);
    if (c.mapped && !verified && !photo && !header)
      throw new Problem("Check the alignment before enabling the sky layer.");
    payload = {
      data: {
        ...data,
        integration: integration(data.sessions),
        date: data.sessions[0]?.date || null,
      },
      asset,
      solution,
      verified,
      mapped,
    };
  } else if (op === "publish") {
    if (!current || c.revision !== current.id)
      throw new Problem("Reload the current draft before publishing.", 409);
    const errors = missing(current.data, !!current.asset_id);
    if (errors.length) throw new Problem(errors.join(" "));
    if (
      process.env.CONTENT_MODE !== "database" &&
      portfolio.some((p) => p.slug === current.data.slug)
    )
      throw new Problem("This address belongs to an existing photograph.");
  }
  await db("rpc/studio_commit", jwt, { project, expected, op, payload });
}
