import Link from "next/link";
import { enabled, owner, snapshot } from "@/features/studio/server";
import Studio from "./studio";
import { portfolio } from "@/lib/data/portfolio";
import "./studio.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Photo Studio",
  robots: { index: false, follow: false },
};

export default async function Admin() {
  if (!enabled)
    return (
      <section className="wrap archive">
        <h1>Studio is offline</h1>
        <p>Check the Studio configuration for this environment.</p>
        <Link href="/">Return to website</Link>
      </section>
    );
  const token = await owner();
  const originals =
    token && process.env.CONTENT_MODE === "studio"
      ? portfolio.map(({ title, slug, thumb }) => ({ title, slug, thumb }))
      : [];
  return (
    <Studio
      initial={token ? await snapshot(token) : null}
      originals={originals}
    />
  );
}
