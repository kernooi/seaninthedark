import type { Project } from "./projects";
export function matches(p: Project, q: string) {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return norm([p.title, p.tags, p.aliases].join(" ")).includes(norm(q));
}
