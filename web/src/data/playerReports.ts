/**
 * 玩家报告索引。正文在 player-reports 目录，按 slug 打开。
 */
import index from "./playerReportIndex.json";

export type PlayerReportIndexRow = {
  name: string;
  slug: string;
  file: string;
};

const ROWS = index as PlayerReportIndexRow[];
const BY_NAME = new Map(ROWS.map((row) => [row.name, row]));
const BY_SLUG = new Map(ROWS.map((row) => [row.slug, row]));

const modules = import.meta.glob("./player-reports/*.md", {
  query: "?raw",
  eager: true,
  import: "default",
}) as Record<string, string>;

export function playerReportOf(name: string): PlayerReportIndexRow | undefined {
  return BY_NAME.get(name);
}

export function playerReportBySlug(slug: string): PlayerReportIndexRow | undefined {
  return BY_SLUG.get(slug);
}

export function playerReportMarkdown(slug: string): string {
  const row = BY_SLUG.get(slug);
  if (!row) return "";
  const hit = Object.entries(modules).find(([path]) => path.endsWith(`/${row.file}`));
  return hit?.[1] ?? "";
}

export function readPlayerSlugFromHash(hash = window.location.hash): string | null {
  const match = /^#\/player\/([a-z0-9-]+)$/i.exec(hash);
  if (!match) return null;
  const slug = match[1].toLowerCase();
  return BY_SLUG.has(slug) ? slug : null;
}

export function playerReportHash(slug: string): string {
  return `#/player/${slug}`;
}
