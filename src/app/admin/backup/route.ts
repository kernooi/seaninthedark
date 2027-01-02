import { createHash } from "node:crypto";
import { makeZip } from "client-zip";
import { z } from "zod";
import { owner, request, db } from "@/features/studio/server";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const asset = z.object({
  id: z.uuid(),
  renditions: z.record(z.string(), z.object({ digest: z.string() })),
});
const files = z.array(
  z.object({
    name: z
      .string()
      .regex(
        /^(?:source\.(?:jpg|png)|atlas\.jpg|fallback\.jpg|social\.jpg|(?:display|small|thumb|medium|stage[a-f0-9]{32})\.webp)$/,
      ),
    metadata: z.object({ size: z.number().int().positive() }),
  }),
);

// Use only the signed-in owner's session. No user-supplied storage paths.
async function records(jwt: string, table: string) {
  const rows: unknown[] = [];
  for (;;) {
    const page = await db<unknown[]>(
      table + "?order=id&limit=100&offset=" + rows.length,
      jwt,
    );
    rows.push(...page);
    if (page.length < 100) return rows;
  }
}
export async function GET(req: Request) {
  const jwt = await owner();
  if (!jwt) return new Response(null, { headers, status: 401 });
  const { signal } = req;
  const tables = [
    "projects",
    "project_revisions",
    "media_assets",
    "sky_solutions",
    "site_content",
  ];
  const data = Object.fromEntries(
    await Promise.all(
      tables.map(async (table) => [table, await records(jwt, table)] as const),
    ),
  );
  const assets = asset.array().parse(data.media_assets);
  async function* archive(token: string) {
    const manifest: { path: string; bytes: number; sha256: string }[] = [];
    function entry(name: string, input: Uint8Array, expected?: string) {
      const sha256 = createHash("sha256").update(input).digest("hex");
      if (expected && expected !== sha256)
        throw Error("Stored image verification failed");
      manifest.push({ path: name, bytes: input.length, sha256 });
      return { name, input };
    }
    yield entry(
      "records.json",
      new TextEncoder().encode(JSON.stringify(data, null, 2)),
    );
    for (const { id, renditions } of assets) {
      const seen = new Set<string>();
      for (;;) {
        signal.throwIfAborted();
        const response = await request(
          "/storage/v1/object/list/studio",
          token,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              prefix: id + "/",
              limit: 100,
              offset: seen.size,
              sortBy: { column: "name", order: "asc" },
            }),
            signal,
          },
        );
        const page = files.parse(await response.json());
        for (const file of page) {
          if (seen.has(file.name)) throw Error("Repeated file in backup");
          seen.add(file.name);
          const path = id + "/" + file.name;
          const blob = await request(
            "/storage/v1/object/authenticated/studio/" + path,
            token,
            { signal },
          );
          const bytes = new Uint8Array(await blob.arrayBuffer());
          if (bytes.byteLength !== file.metadata.size)
            throw Error("Incomplete image download");
          yield entry("studio/" + path, bytes, renditions[file.name]?.digest);
        }
        if (page.length < 100) break;
      }
      if (
        !(seen.has("source.png") || seen.has("source.jpg")) ||
        Object.keys(renditions).some((name) => !seen.has(name))
      )
        throw Error("Missing photo files");
    }
    yield {
      name: "manifest.json",
      input: JSON.stringify({ created: new Date(), files: manifest }, null, 2),
    };
  }
  return new Response(makeZip(archive(jwt)), {
    headers: {
      ...headers,
      "Content-Type": "application/zip",
      "Content-Disposition":
        'attachment; filename="studio-private-' +
        new Date().toISOString().slice(0, 10) +
        '.zip"',
    },
  });
}
