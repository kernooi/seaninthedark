import { z } from "zod";
import { db, request } from "./server";

const allowedFile = z.object({
  object_name: z
    .string()
    .regex(
      /^[0-9a-f-]{36}\/(?:[a-z]+\.(jpg|png|webp)|stage[0-9a-f]{32}\.webp)$/,
    ),
});

// Only the database can queue files. The browser never chooses storage paths.
export async function finishDeletions(jwt: string) {
  for (let batch = 0; batch < 10; batch++) {
    const rows = await db<unknown>("rpc/studio_pending_files", jwt, {});
    const prefixes = z
      .array(allowedFile)
      .parse(rows)
      .map((row) => row.object_name);
    if (!prefixes.length) return;
    const response = await request("/storage/v1/object/studio", jwt, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes }),
    });
    const removed = await response.json();
    if (!Array.isArray(removed) || !removed.length) return;
  }
  // A later retry resumes any work exceeding the per-request batch limit.
  await db("rpc/studio_pending_files", jwt, {});
}

export async function deletePhoto(form: FormData, jwt: string) {
  const project = z.uuid().parse(form.get("project"));
  const expected = z.coerce
    .number()
    .int()
    .positive()
    .parse(form.get("version"));
  z.literal("permanent").parse(form.get("confirmation"));
  await db("rpc/studio_delete_photo", jwt, { project, expected });
}
