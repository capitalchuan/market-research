/**
 * 股东汇总，规则与现金贷项目 server.py 的 shareholders() 相同。
 * 数据来自已导入的 84 国台账，不另造控股关系。
 */
import raw from "./cashloanLedger.json";
import type { CashloanLedgerCountry, LedgerRow, LedgerSection } from "../CashloanLedger";

export type ShareholderApp = {
  country: string;
  code: string;
  app: string;
  entity: string;
  creditRank: number;
  storeRank: string;
  direct: string;
  note: string;
};

export type ShareholderGroup = {
  name: string;
  markets: string[];
  apps: ShareholderApp[];
};

const BY_CODE = raw.byCode as Record<string, CashloanLedgerCountry>;
const MARKET_ORDER: Record<string, number> = {
  印度: 0,
  印度尼西亚: 1,
  马来西亚: 2,
  菲律宾: 3,
  泰国: 4,
  墨西哥: 5,
};

function creditSection(country: CashloanLedgerCountry): LedgerSection | null {
  const named = country.sections.filter(
    (section) => section.columns.includes("股东集团") && section.columns.includes("应用"),
  );
  for (const section of named) {
    const title = section.title || "";
    if (title.startsWith("信贷") || title.startsWith("数字化非银与应用商店")) return section;
  }
  return named[0] ?? null;
}

function storeRank(row: LedgerRow): number {
  const rawRank = String(row.cells["金融榜名次"] || "").replace(/[^\d.]/g, "");
  const number = rawRank ? Number(rawRank) : 9999;
  return Number.isFinite(number) && number > 0 ? number : 9999;
}

function holderKey(first: string, rest: string): string | null {
  const rawName = first.trim();
  if (!rawName || rawName.startsWith("没有") || rawName.startsWith("Promoter")) return null;
  if (rawName.includes("Krungsri") || rawName.includes("Ayudhya") || rawName.includes("อยุธยา")) return "三菱日联（MUFG）";
  if (rawName.includes("Danamon") && /MUFG|Mitsubishi|三菱/.test(rest)) return "三菱日联（MUFG）";
  if (/inventure/i.test(rawName)) return "InVenture Capital Corporation";
  if (rawName.startsWith("Breeze Ventures") || (rawName === "Skyro" && rest.includes("Breeze Ventures"))) {
    return "Breeze Ventures Holding W.L.L.";
  }
  if (rawName.includes("SCB X")) return "SCB X Public Company Limited";
  if (rawName.startsWith("Tilt Finance")) return "Tilt Finance, Inc.";
  if (rawName.startsWith("FinVolution")) return "FinVolution Group";
  if (rawName.startsWith("KN Group")) return "KN Group";
  return rawName.replace(/\s+\d+(?:\.\d+)?%\s*$/, "").trim() || null;
}

function buildHolders(): ShareholderGroup[] {
  const grouped = new Map<string, ShareholderApp[]>();
  for (const country of Object.values(BY_CODE)) {
    const section = creditSection(country);
    if (!section) continue;
    const apps = section.rows.filter((row) => row.cells["应用"]).sort((a, b) => storeRank(a) - storeRank(b));
    apps.forEach((row, index) => {
      const lines = String(row.cells["股东集团"] || "")
        .split("\n")
        .map((part) => part.trim());
      const first = lines[0] || "";
      const rest = lines.slice(1).filter(Boolean).join(" ");
      const key = holderKey(first, rest);
      if (!key) return;
      const list = grouped.get(key) ?? [];
      list.push({
        country: country.name,
        code: country.code,
        app: row.cells["应用"] || "",
        entity: row.cells["主体"] || "",
        creditRank: index + 1,
        storeRank: row.cells["金融榜名次"] || "",
        direct: first,
        note: rest.slice(0, 180),
      });
      grouped.set(key, list);
    });
  }
  const holders: ShareholderGroup[] = [];
  for (const [name, apps] of grouped) {
    apps.sort((a, b) => {
      const order = (MARKET_ORDER[a.country] ?? 9) - (MARKET_ORDER[b.country] ?? 9);
      if (order) return order;
      if (a.creditRank !== b.creditRank) return a.creditRank - b.creditRank;
      return a.app < b.app ? -1 : a.app > b.app ? 1 : 0;
    });
    const markets: string[] = [];
    for (const app of apps) {
      if (!markets.includes(app.country)) markets.push(app.country);
    }
    holders.push({ name, markets, apps });
  }
  holders.sort((a, b) => b.markets.length - a.markets.length || b.apps.length - a.apps.length || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return holders;
}

export const SHAREHOLDERS = buildHolders();

export function holderMatches(holder: ShareholderGroup, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const blob = [holder.name, ...holder.markets, ...holder.apps.flatMap((item) => [item.country, item.app, item.entity, item.direct])]
    .join(" ")
    .toLowerCase();
  return blob.includes(q);
}
