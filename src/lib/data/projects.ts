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
  mapped?: boolean;
  target?: SkyPoint & { name: string };
  size?: [number, number];
  thumbnail?: string;
  lens?: string;
  overlay?: Overlay;
  warning?: string;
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
    return portfolio;
  },
  async find(slug) {
    return (await this.list()).find((p) => p.slug === slug);
  },
};
