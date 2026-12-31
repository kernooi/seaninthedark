import { readFile } from "node:fs/promises";
// Serve the pinned, unmodified browser ES module in the disposable viewer frame.
export const dynamic = "force-static";
export async function GET() {
  return new Response(
    new Uint8Array(
      await readFile(
        process.cwd() + "/node_modules/aladin-lite/dist/aladin.js",
      ),
    ),
    {
      headers: {
        "Content-Type": "text/javascript",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
