import type { Stage } from "../../features/studio/model";
import type { SkyPoint, Tan } from "../astronomy/tan";
import { portfolio } from "./portfolio";

export type Overlay = { image?: string; wcs: Tan; references: SkyPoint[] };
export type Project = {
  slug: string;
  title: string;
  tags: string;
  aliases: string;
  story: string;
  alt: string;
  image: string;
  thumb: string;
  date?: string;
  caption?: string;
  category?: string;
  constellations?: string[];
  mapped?: boolean;
  target?: SkyPoint & { name: string };
  size?: [number, number];
  thumbnail?: string;
  lens?: string;
  overlay?: Overlay;
  warning?: string;
  order?: number;
  former?: string[];
  integration?: number;
  credit?: string;
  stages?: Stage[];
};
export interface PublicRepository {
  list(): Promise<Project[]>;
  find(slug: string): Promise<Project | undefined>;
}
export const demo =
  process.env.NODE_ENV !== "production" &&
  process.env.CONTENT_MODE === "fixtures";
export const projects: PublicRepository = {
  async list() {
    if (process.env.NODE_ENV !== "production" && demo)
      return (await import("./fixtures")).list();
    const mode = process.env.CONTENT_MODE;
    if (mode === "database" || mode === "studio") {
      const { connection } = await import("next/server");
      await connection();
      const { published } = await import("./published");
      const fresh = await published().catch((error) => {
        if (mode === "database") throw error;
        console.warn("Studio unavailable. Showing the original portfolio.");
        return [];
      });
      const all = mode === "database" ? fresh : [...portfolio, ...fresh];
      return all.sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
    }
    return portfolio;
  },
  async find(slug) {
    const items = await this.list();
    return (
      items.find((p) => p.slug === slug) ??
      items.find((p) => p.former?.includes(slug))
    );
  },
};
