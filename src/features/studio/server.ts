import "server-only";
import { cookies } from "next/headers";
import type { Snapshot } from "./model";

export const enabled = ["studio", "database"].includes(
  process.env.CONTENT_MODE ?? "",
);
const hosted = !!(
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);
export const cookieName = hosted ? "sky-owner-hosted" : "sky-owner";
export class Problem extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
export async function request(
  path: string,
  token?: string,
  init: RequestInit = {},
) {
  const key = hosted
      ? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      : process.env.STUDIO_ANON_KEY,
    base = (
      hosted ? process.env.NEXT_PUBLIC_SUPABASE_URL : process.env.STUDIO_URL
    )?.replace(/\/$/, "");
  if (!enabled || !base || !key)
    throw new Problem("Studio is not configured.", 503);
  const res = await fetch(base + path, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: key,
      ...(token || !hosted
        ? { Authorization: "Bearer " + (token || key) }
        : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    const text = await res.text();
    if (text.includes("Stale version"))
      throw new Problem(
        "Another tab changed or deleted this photo. Copy any edits and reload before trying again.",
        409,
      );
    if (text.includes("Slug in use"))
      throw new Problem("That address is already in use. Choose another.");
    if (res.status === 429)
      throw new Problem("Too many requests. Try again later.", 429);
    throw new Problem(
      "Request failed. Check your session and try again.",
      res.status,
    );
  }
  return res;
}
export async function db<T>(
  path: string,
  token?: string,
  body?: unknown,
): Promise<T> {
  const r = await request(
    "/rest/v1/" + path,
    token,
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Prefer: "return=representation",
          },
          body: JSON.stringify(body),
        },
  );
  return r.json();
}
export async function owner(token?: string) {
  if (!enabled) return;
  const jwt = token ?? (await cookies()).get(cookieName)?.value;
  if (!jwt) return;
  try {
    const user = await (await request("/auth/v1/user", jwt)).json();
    const rows = await db<{ user_id: string }[]>(
      "site_owners?select=user_id&active=eq.true",
      jwt,
    );
    if (user.id && rows.some((row) => row.user_id === user.id)) return jwt;
  } catch {
    return;
  }
}
export async function snapshot(jwt: string): Promise<Snapshot> {
  const [projects, revisions, media, solutions, pending] = await Promise.all([
    db<Snapshot["projects"]>(
      "projects?select=id,version,draft_id,live_id,archived_at,updated_at&order=updated_at.desc",
      jwt,
    ),
    db<Snapshot["revisions"]>(
      "project_revisions?select=id,project_id,data,asset_id,solution_id,verified_at,mapped,created_at&order=created_at.desc",
      jwt,
    ),
    db<Snapshot["media"]>("media_assets?select=id,width,height,digest", jwt),
    db<Snapshot["solutions"]>(
      "sky_solutions?select=id,asset_id,solver,wcs,geometry",
      jwt,
    ),
    db<{ asset_id: string }[]>(
      "studio_file_deletions?select=asset_id&limit=1",
      jwt,
    ),
  ]);
  return {
    projects,
    revisions,
    media,
    solutions,
    pendingDeletion: pending.length > 0,
  };
}
