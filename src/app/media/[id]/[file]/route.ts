import { z } from "zod";
import { enabled, owner, request } from "@/features/studio/server";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string; file: string }> },
) {
  const { id, file } = await params;
  const privateView = new URL(req.url).searchParams.has("preview");
  const jwt = privateView ? await owner() : undefined;
  const deny = () =>
    new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  if (
    !enabled ||
    (privateView && !jwt) ||
    !z.uuid().safeParse(id).success ||
    !/^(?:(?:display|small|medium|thumb|stage[a-f0-9]{32})\.webp|(?:atlas|fallback|social)\.jpg)$/.test(
      file,
    )
  )
    return deny();
  try {
    const r = await request(
      "/storage/v1/object/authenticated/studio/" + id + "/" + file,
      jwt,
    );
    return new Response(r.body, {
      headers: {
        "Content-Type": file.endsWith(".jpg") ? "image/jpeg" : "image/webp",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch {
    return deny();
  }
}
