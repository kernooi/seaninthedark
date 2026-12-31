import "@fontsource-variable/newsreader/standard.css";
import "@fontsource-variable/newsreader/standard-italic.css";
import "@fontsource-variable/manrope";
import "./globals.css";
import { demo } from "@/lib/data/projects";
import Header from "./header";
import Footer from "./footer";

export const metadata = {
  title: {
    default: "Sean in the Dark · Astrophotography",
    template: "%s · Sean in the Dark",
  },
  description:
    "A collection of deep sky photographs and wide fields from Malaysia.",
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
        <Footer year={new Date().getFullYear()} />
      </body>
    </html>
  );
}
