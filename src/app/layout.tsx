import "@fontsource-variable/newsreader";
import "@fontsource-variable/manrope";
import "./globals.css";
import { demo } from "@/lib/data/projects";
import Header from "./header";
export const metadata = {
  title: { default: "Personal Sky Atlas", template: "%s · Personal Sky Atlas" },
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header demo={demo} />
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
