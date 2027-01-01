import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { homedir } from "node:os";
import { randomBytes } from "node:crypto";

const env = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  ),
);
export const base = env.API_URL;
if (base !== "http://127.0.0.1:54321")
  throw Error("Only the local Supabase instance is supported.");
export const anon = env.ANON_KEY;
export const ownerFile = join(
  process.env.LOCALAPPDATA || homedir(),
  "seaninthedark-local",
  "owner.json",
);
export const password = () => randomBytes(24).toString("base64url");
export async function admin(path, method = "GET", body) {
  const r = await fetch(base + path, {
    method,
    headers: {
      apikey: env.SERVICE_ROLE_KEY,
      Authorization: "Bearer " + env.SERVICE_ROLE_KEY,
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  });
  if (!r.ok)
    throw Error("Local admin request failed: " + path + " (" + r.status + ")");
  const s = await r.text();
  return s ? JSON.parse(s) : null;
}
