import { readFile } from "node:fs/promises";
import { projects, demo } from "@/lib/data/projects";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (
    demo &&
    (await projects.list()).some((p) =>
      [p.image, p.thumb].includes("/sample/" + name),
    )
  ) {
    try {
      return new Response(
        new Uint8Array(
          await readFile(process.cwd() + "/tests/fixtures/" + name),
        ),
        {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "no-store",
          },
        },
      );
    } catch {}
  }
  return new Response(null, { status: 404 });
}
