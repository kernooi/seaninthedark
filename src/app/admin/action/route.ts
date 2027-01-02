import { command } from "@/features/writing/model";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  db,
  cookieName,
  enabled,
  owner,
  Problem,
  request,
  snapshot,
} from "@/features/studio/server";
import { commit } from "@/features/studio/commit";
import { deletePhoto, finishDeletions } from "@/features/studio/delete";
import { limit } from "@/features/studio/media";

const attempts = new Map<string, { until: number; count: number }>();
function rate(key: string, max: number) {
  const now = Date.now();
  let row = attempts.get(key);
  if (!row || row.until <= now) {
    row = { until: now + 60000, count: 0 };
    attempts.set(key, row);
  }
  if (++row.count > max)
    throw new Problem("Please wait a minute before trying again.", 429);
}
function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (
      !enabled ||
      !origin ||
      new URL(origin).host !== req.headers.get("host") ||
      new URL(origin).protocol !== new URL(req.url).protocol
    )
      throw new Problem("Use Studio from this site.", 403);
    const length = Number(req.headers.get("content-length"));
    if (!length || length > limit + 512 * 1024)
      throw new Problem("Use a photo under 24 MiB.", 413);
    const jar = await cookies();
    const kind = new URL(req.url).searchParams.get("op");
    if (kind === "logout") {
      const jwt = jar.get(cookieName)?.value;
      jar.delete(cookieName);
      if (jwt)
        await request("/auth/v1/logout", jwt, { method: "POST" }).catch(
          () => {},
        );
      return reply({ ok: true });
    }
    if (kind === "login") {
      rate("login", 12);
      if (length > 4096) throw new Problem("Invalid sign-in.", 400);
      const form = await req.formData();
      const email = z.email().parse(form.get("email")),
        password = z.string().min(1).max(256).parse(form.get("password"));
      const session = await request(
        "/auth/v1/token?grant_type=password",
        undefined,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        },
      )
        .then((r) => r.json())
        .catch(() => null);
      if (!session?.access_token || !(await owner(session.access_token)))
        throw new Problem("Sign-in failed. Check the owner account.", 401);
      jar.set(cookieName, session.access_token, {
        path: "/",
        httpOnly: true,
        secure: origin.startsWith("https:"),
        sameSite: "strict",
        maxAge: Math.min(3600, session.expires_in),
      });
      return reply({ ok: true });
    }
    const jwt = await owner();
    if (!jwt)
      throw new Problem(
        "Sign in again in a separate tab before retrying.",
        401,
      );
    rate("save", 60);
    if (kind === "writing") {
      if (length > 260000) throw new Problem("Shorten the text and try again.");
      const edit = command.parse(await req.json());
      return reply(await db("rpc/write_content", jwt, edit));
    }
    if (kind === "delete" || kind === "finish-deletions") {
      if (kind === "delete") await deletePhoto(await req.formData(), jwt);
      // The photo is gone once the transaction commits. Keep the retry
      // notice visible until Storage confirms all queued files are gone.
      await finishDeletions(jwt).catch(() => {
        console.warn("Studio file cleanup pending.");
      });
    } else {
      await commit(await req.formData(), jwt);
    }
    return reply(await snapshot(jwt));
  } catch (e) {
    if (e instanceof Problem) return reply({ error: e.message }, e.status);
    if (e instanceof z.ZodError)
      return reply(
        { error: e.issues[0].path.join(" ") + ": " + e.issues[0].message },
        400,
      );
    if (e instanceof SyntaxError) return reply({ error: "Invalid form." }, 400);
    return reply(
      {
        error:
          "Studio could not complete the request. Check the connection and reload before retrying.",
      },
      500,
    );
  }
}
