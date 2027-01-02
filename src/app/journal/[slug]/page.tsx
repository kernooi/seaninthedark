import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import { library, meta } from "@/features/writing/server";
import { pictures, structured } from "@/features/writing/public";
import { selected } from "@/features/writing/model";
import Story from "@/features/writing/story";
type Props = { params: Promise<{ slug: string }> };
async function lookup({ params }: Props) {
  const { slug } = await params;
  const rows = await library();
  const row = rows.find(
    (r) => r.live.type === "article" && r.slugs.includes(slug),
  );
  if (!row) notFound();
  const c = row.live,
    path = "/journal/" + c.slug;
  if (slug !== c.slug) permanentRedirect(path);
  const photos = await pictures(),
    image = (selected(c, photos)[0] ?? photos[0])?.image;
  return {
    c,
    photos,
    rows,
    path,
    image,
    date: row.published_at,
    description: c.summary || c.body.slice(0, 155),
  };
}
export async function generateMetadata(props: Props) {
  const { c, path, image, description } = await lookup(props);
  return meta(path, c.title, description, image);
}
export default async function Article(props: Props) {
  const { c, photos, rows, path, image, date, description } =
    await lookup(props);
  return (
    <article className="wrap detail">
      {structured(
        "Article",
        c.title,
        description,
        path,
        image,
        date ?? undefined,
      )}
      <Link href="/journal">← Journal</Link>
      <Story
        item={c}
        photos={photos}
        rigs={rows.filter((r) => r.live.type === "equipment")}
      />
    </article>
  );
}
