import { db, owner, snapshot } from "@/features/studio/server";
import type { Row } from "@/features/writing/model";
export async function GET() {
  const jwt = await owner();
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (!jwt) return new Response(null, { status: 401, headers });
  const [writing, photos] = await Promise.all([
    db<Row[]>("site_content", jwt),
    snapshot(jwt),
  ]);
  return Response.json(
    { writing, photos },
    {
      headers: {
        ...headers,
        "Content-Disposition":
          'attachment; filename="studio-' +
          new Date().toISOString().slice(0, 10) +
          '.json"',
      },
    },
  );
}
