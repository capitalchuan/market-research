/**
 * 玩家总览的股东名册。
 * 有公众号股东的应用，用公众号写出的集团代替原来的股东栏。
 * 同一家的不同叫法并成一列，例如信也科技、信也、FinVolution Group。
 * 招股书或年报已经写出最终控制人的，归到那一家，例如 EaseMoni、RupiahCepat 归 OPay Limited。
 * 领投或加速器不是控股股东的，改回经营主体。
 * 没有公众号股东、也对不上这些叫法的，仍用股东栏里已经写出的名字。
 * 默认顺序：覆盖国家数、上榜应用数，再按最好的信贷名次。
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
  aliases: string[];
  markets: string[];
  apps: ShareholderApp[];
};

type AliasGroup = {
  canonical: string;
  aliases: string[];
};

/** 公众号写法放在 canonical。其余是同一家已经出现过的叫法。 */
const HOLDER_ALIASES: AliasGroup[] = [
  { canonical: "信也科技", aliases: ["信也科技", "信也", "FinVolution Group", "FinVolution", "拍拍贷"] },
  {
    canonical: "瓴岳科技",
    aliases: ["瓴岳科技", "领岳科技", "北京瓴岳信息技术有限公司", "瓴岳科技集团", "Fintopia", "洋钱罐"],
  },
  { canonical: "信飞科技", aliases: ["信飞科技", "信飞", "XINFEI DIGITAL PTE. LTD.", "XINFEI"] },
  { canonical: "印闪科技", aliases: ["印闪科技", "印闪", "Digital Technologies HK Limited"] },
  { canonical: "领创集团", aliases: ["领创集团", "领创", "Advance Intelligence Group Limited", "ADVANCE.AI"] },
  { canonical: "滴滴金融", aliases: ["滴滴金融", "滴滴", "DiDi Global Inc.", "DiDi Global"] },
  { canonical: "昆仑万维", aliases: ["昆仑万维"] },
  {
    canonical: "OPay Limited",
    aliases: ["OPay Limited", "摩比神奇", "Green Mobile Limited"],
  },
  {
    canonical: "Weaver Fintech Ltd",
    aliases: ["Weaver Fintech Ltd", "Weaver Nest PCC", "Weaver Fintech PCC", "HomeChoice International plc"],
  },
  { canonical: "传易互联", aliases: ["传易互联", "Transsion Holdings", "传音控股"] },
  { canonical: "Alif Capital Holdings Limited", aliases: ["Alif Capital Holdings Limited", "ALIF CAPITAL HOLDINGS LIMITED"] },
  {
    canonical: "Asiasens Investment Holding Pte. Ltd.",
    aliases: ["Asiasens Investment Holding Pte. Ltd.", "Asiasens Investment Holding Company Pte Ltd"],
  },
  { canonical: "Branch International Inc.", aliases: ["Branch International Inc.", "Branch International"] },
  { canonical: "Kredivo Group", aliases: ["Kredivo Group", "Kredivo Group Ltd.", "FPL Capital Pte. Ltd.", "FPL Capital"] },
  {
    canonical: "Quark International Holdings PTE Ltd.",
    aliases: [
      "Quark International Holdings PTE Ltd.",
      "Quark International Holdings Pte. Ltd.",
      "PT Quark International Indonesia",
    ],
  },
  {
    canonical: "PPF Group a.s.",
    aliases: ["PPF Group a.s.", "PPF Group N.V.", "Home Credit N.V.", "Home Credit Group"],
  },
  {
    canonical: "Prosus N.V.",
    aliases: ["Prosus N.V.", "Prosus", "Despegar.com, Corp.", "Despegar"],
  },
  {
    canonical: "嘉银",
    aliases: [
      "嘉银",
      "嘉银科技",
      "Jiayin Group",
      "Jiayin",
      "Fortunify International Holdings Pte. Ltd.",
      "Fortunify International Holdings Pte Ltd",
      "PT Agro Wijaya Prima",
      "Jiayin Fintech Pte. Ltd.",
      "Jiayin Fintech PTE. LTD",
    ],
  },
  {
    canonical: "维信金科",
    aliases: ["维信金科", "维信", "VCREDIT Holdings", "VCREDIT Holdings Limited", "VCredit"],
  },
];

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

function wechatSection(country: CashloanLedgerCountry): LedgerSection | undefined {
  return country.sections.find((section) => (section.title || "").startsWith("公众号股东"));
}

function wechatMatchesApp(row: LedgerRow, app: string): boolean {
  if (!app) return false;
  const short = (row.cells["应用"] || "").trim();
  const where = row.cells["表内名称"] || "";
  if (where.includes(app)) return true;
  return Boolean(short) && (app === short || app.startsWith(short));
}

function wechatHolder(country: CashloanLedgerCountry, app: string): string {
  const section = wechatSection(country);
  if (!section || !app) return "";
  const row = section.rows.find((item) => wechatMatchesApp(item, app));
  return (row?.cells["公众号股东"] || "").trim();
}

function storeRank(row: LedgerRow): number {
  const rawRank = String(row.cells["金融榜名次"] || "").replace(/[^\d.]/g, "");
  const number = rawRank ? Number(rawRank) : 9999;
  return Number.isFinite(number) && number > 0 ? number : 9999;
}

function fold(name: string): string {
  return name.replace(/\s+/g, " ").trim().toLowerCase();
}

function aliasHits(folded: string, alias: string): boolean {
  const target = fold(alias);
  if (!target) return false;
  if (folded === target) return true;
  if (target.length < 4 && !/[a-z]/i.test(alias)) return false;
  return folded.startsWith(target);
}

export function canonicalHolder(name: string): string {
  const rawName = name.replace(/\s+\d+(?:\.\d+)?%\s*$/, "").trim();
  if (!rawName) return "";
  const folded = fold(rawName);
  for (const group of HOLDER_ALIASES) {
    if (aliasHits(folded, group.canonical)) return group.canonical;
    if (group.aliases.some((alias) => aliasHits(folded, alias))) return group.canonical;
  }
  return rawName;
}

function aliasesOf(name: string): string[] {
  if (name === "嘉银") return ["Fortunify International Holdings Pte. Ltd."];
  const group = HOLDER_ALIASES.find((item) => item.canonical === name);
  if (!group) return [];
  return group.aliases.filter((alias) => alias !== name);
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
      const app = row.cells["应用"] || "";
      const lines = String(row.cells["股东集团"] || "")
        .split("\n")
        .map((part) => part.trim());
      const first = lines[0] || "";
      const rest = lines.slice(1).filter(Boolean).join(" ");
      const wechat = wechatHolder(country, app);
      const base = holderKey(first, rest);
      let key = canonicalHolder(wechat || base || "");
      if (key === "昆仑万维" && /easemoni/i.test(app)) key = "OPay Limited";
      if (key === "QED Investors" && /aplazo/i.test(app)) key = "Aplaz, S.A. de C.V.";
      if (key === "QED Investors" && /stitch/i.test(app)) key = "Stitch Money Proprietary Limited";
      if (key === "Y Combinator" && /baubap/i.test(app)) key = "Baubap, S.A.P.I. de C.V.";
      if (key === "StepStone Group" && /kueski/i.test(app)) {
        key = "Kueski, S.A.P.I. de C.V., SOFOM, E.N.R.";
      }
      if (!key) return;
      const list = grouped.get(key) ?? [];
      list.push({
        country: country.name,
        code: country.code,
        app,
        entity: row.cells["主体"] || "",
        creditRank: index + 1,
        storeRank: row.cells["金融榜名次"] || "",
        direct: first || wechat,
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
    holders.push({ name, aliases: aliasesOf(name), markets, apps });
  }
  holders.sort((a, b) => {
    if (b.markets.length !== a.markets.length) return b.markets.length - a.markets.length;
    if (b.apps.length !== a.apps.length) return b.apps.length - a.apps.length;
    const rank = bestCreditRank(a.apps) - bestCreditRank(b.apps);
    if (rank) return rank;
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
  });
  return holders;
}

function bestCreditRank(apps: ShareholderApp[]): number {
  let best = 9999;
  for (const app of apps) {
    if (app.creditRank > 0 && app.creditRank < best) best = app.creditRank;
  }
  return best;
}

export const SHAREHOLDERS = buildHolders();

export function holderMatches(holder: ShareholderGroup, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const blob = [
    holder.name,
    ...holder.aliases,
    ...holder.markets,
    ...holder.apps.flatMap((item) => [item.country, item.app, item.entity, item.direct]),
  ]
    .join(" ")
    .toLowerCase();
  return blob.includes(q);
}
