import { redirect } from "next/navigation";
import { owner, db } from "@/features/studio/server";
import type { Row } from "@/features/writing/model";
import { pictures } from "@/features/writing/public";

import Desk from "./desk";
import "../studio.css";
import "./desk.css";
export const metadata = {
  title: "Writing & equipment",
  robots: { index: false, follow: false },
};
export default async function Page() {
  const jwt = await owner();
  if (!jwt) redirect("/admin");
  const [rows, photos] = await Promise.all([
    db<Row[]>("site_content?order=published_at.desc.nullsfirst", jwt),
    pictures(),
  ]);
  return (
    <Desk
      originals={process.env.CONTENT_MODE !== "database"}
      initial={rows}
      photos={photos}
    />
  );
}
