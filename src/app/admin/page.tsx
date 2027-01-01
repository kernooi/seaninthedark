import { enabled, owner, snapshot } from "@/features/studio/server";
import Studio from "./studio";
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
        <p>Start the local Studio using the owner guide.</p>
      </section>
    );
  const token = await owner();
  return <Studio initial={token ? await snapshot(token) : null} />;
}
