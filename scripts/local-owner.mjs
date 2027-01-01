import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import { admin, base, anon, ownerFile, password } from "./local-stack.mjs";

const email = "owner@seaninthedark.local";
const owners = await admin("/rest/v1/site_owners?active=eq.true");
let account = (await admin("/auth/v1/admin/users")).users.find(
  (u) => u.email === email,
);
if (owners.length && owners[0].user_id !== account?.id)
  throw Error("A different owner is already configured.");
if (!account || process.argv.includes("--recover")) {
  const credentials = { email, password: password() };
  if (!account)
    account = await admin("/auth/v1/admin/users", "POST", {
      ...credentials,
      email_confirm: true,
    });
  else
    await admin("/auth/v1/admin/users/" + account.id, "PUT", {
      password: credentials.password,
    });
  mkdirSync(dirname(ownerFile), { recursive: true, mode: 0o700 });
  writeFileSync(ownerFile, JSON.stringify(credentials, null, 2), {
    mode: 0o600,
  });
}
if (!owners.length)
  await admin("/rest/v1/site_owners", "POST", { user_id: account.id });
const config = ".env.local";
const existing = existsSync(config) ? readFileSync(config, "utf8") : "";
if (!existing.trim())
  writeFileSync(
    config,
    "CONTENT_MODE=studio\nSTUDIO_URL=" +
      base +
      "\nSTUDIO_ANON_KEY=" +
      anon +
      "\n",
    { mode: 0o600 },
  );
else if (!existing.includes("STUDIO_URL=" + base))
  console.warn(
    "Existing .env.local preserved. Configure Studio as described in docs/OWNER_GUIDE.md.",
  );
console.log("Local owner ready. Credentials file:", ownerFile);
