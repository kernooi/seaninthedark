import { redirect } from "next/navigation";

// Preserve shared camera and project links from before the gallery moved.
export default async function LegacySky({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[]>>;
}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") query.set(key, value);
  }
  redirect("/gallery/sky" + (query.size ? "?" + query : ""));
}
