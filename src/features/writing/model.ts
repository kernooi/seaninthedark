import { z } from "zod";
export const pages = {
  about: ["About", "/about"],
  journey: ["My Journey", "/about/my-journey"],
  rig: ["My Rig", "/about/my-rig"],
  imaging: ["Imaging Guide", "/guides/imaging"],
  processing: ["Processing Guide", "/guides/processing"],
  contact: ["Contact", "/contact"],
  credits: ["Credits", "/credits"],
  privacy: ["Privacy", "/privacy"],
} as const;
export type PageId = keyof typeof pages;
export const categories = [
  "Field report",
  "Tutorial",
  "Review",
  "Behind the scenes",
] as const;
const handle = z
  .string()
  .max(100)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
export const content = z.strictObject({
  type: z.enum(["article", "page", "equipment"]),
  title: z.string().trim().max(120),
  slug: z.union([z.literal(""), handle]),
  category: z.enum(categories),
  summary: z.string().trim().max(320),
  body: z.string().trim().max(50000),
  photos: z.array(handle).max(40),
  rigs: z.array(z.uuid()).max(20),
  parts: z.array(z.string().max(110)).max(24),
  start: z.union([z.iso.date(), z.literal("")]),
  end: z.union([z.iso.date(), z.literal("")]),
});
export type Content = z.infer<typeof content>;
export function empty(type: Content["type"], title = ""): Content {
  return {
    type,
    title,
    slug: "",
    summary: "",
    body: "",
    photos: [],
    rigs: [],
    parts: [],
    category: "Field report",
    start: "",
    end: "",
  };
}
export type Row = {
  id: string;
  version: number;
  draft: Content;
  live: Content | null;
  slugs: string[];
  published_at: string | null;
};
export type PublicRow = Pick<Row, "id" | "slugs" | "published_at"> & {
  live: Content;
};
export function snapshotName(c: Content) {
  return [c.title, ...c.parts.map((p) => p.trim()).filter(Boolean)].join(" · ");
}
export const command = z
  .strictObject({
    item: z.union([z.enum(Object.keys(pages) as PageId[]), z.uuid()]),
    expected: z.int().nonnegative(),
    action: z.enum(["save", "publish", "withdraw"]),
    payload: content,
  })
  .superRefine(({ item, payload: p, action }, ctx) => {
    function issue(message: string) {
      ctx.addIssue({ code: "custom", message });
    }
    if (Object.hasOwn(pages, item) !== (p.type === "page"))
      issue("Choose a valid page.");
    if (action !== "publish") return;
    if (!p.title) issue("Add a title before publishing.");
    if (p.type === "article" && !p.slug) issue("Choose a journal address.");
    if (p.type !== "equipment" && !p.body)
      issue("Add some text before publishing.");
    if (p.type === "equipment") {
      if (!p.parts.some((x) => x.trim())) issue("Add at least one component.");
      if (snapshotName(p).length > 240)
        issue(
          "Shorten the equipment list to fit 240 characters including the rig name.",
        );
      if (p.end && p.start && p.end < p.start)
        issue("Retirement must follow the start date.");
    }
  });
export function pathFor(id: string, c: Content) {
  return c.type === "article"
    ? "/journal/" + c.slug
    : c.type === "equipment"
      ? "/about/my-rig#rig-" + id
      : pages[id as PageId][1];
}
export function safeUrl(url: string) {
  if (/^\/(?![\/\\])/.test(url) && !/[\\\s]/.test(url)) return url;
  if (/^https:\/\//i.test(url) || /^mailto:[^\s@]+@[^\s@]+$/i.test(url))
    return url;
  return "";
}
export type Picture = {
  slug: string;
  title: string;
  alt: string;
  image: string;
  thumb: string;
  former?: string[];
  mapped?: boolean;
};
export function selected(c: Content, photos: Picture[]) {
  return c.photos.flatMap(
    (key) =>
      photos.find((p) => p.slug === key || p.former?.includes(key)) ?? [],
  );
}
