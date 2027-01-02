import "@fontsource-variable/newsreader/standard.css";
import "@fontsource-variable/newsreader/standard-italic.css";
import "@fontsource-variable/manrope";
import "./globals.css";
import { demo, projects } from "@/lib/data/projects";
import { library, sections, originals } from "@/features/writing/server";
import { pages } from "@/features/writing/model";
import Header from "./header";
import Footer from "./footer";

const indexable =
  process.env.ENABLE_INDEXING === "true" &&
  process.env.SITE_URL?.startsWith("https://") === true &&
  (!process.env.VERCEL || process.env.VERCEL_ENV === "production") &&
  !demo;
export const metadata = {
  title: {
    default: "Sean in the Dark · Astrophotography",
    template: "%s · Sean in the Dark",
  },
  description:
    "A collection of deep sky photographs and wide fields from Malaysia.",
  robots: { index: indexable, follow: indexable },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const rows = await library();
  const photos = originals ? null : await projects.list();
  const paths = sections(
    rows,
    !photos || photos.length > 0,
    !photos || photos.some((p) => p.mapped || p.overlay),
  );
  const links: [string, string][] = [];
  for (const [label, path] of [
    ["Gallery", "/gallery"],
    ["Sky Gallery", "/gallery/sky"],
    ["Journal", "/journal"],
    ["Guides", "/guides"],
    ["About", "/about"],
  ])
    if (paths.includes(path)) links.push([label, path]);
  for (const key of ["contact", "credits", "privacy"] as const)
    if (rows.some((r) => r.id === key)) links.push([...pages[key]]);
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header paths={paths} demo={demo} />
        <main id="main">{children}</main>
        <Footer links={links} year={new Date().getFullYear()} />
      </body>
    </html>
  );
}
