/**
 * 现金贷国家 C 卡。规则 V7.7.4：宏观环境 40% + 市场规模 20% + 准入 40%。
 * 读数来自本地生成的 cashloanCScore.json。缺项不补 0，也不进分子和分母。
 */
import raw from "./cashloanCScore.json";

type ScoreItem = {
  id: string;
  label: string;
  block: "core" | "market" | "access";
  score: number | null;
  weight: number;
  raw: string | null;
  source: string;
};

type BlockScore = { score: number; coverage: number } | null;

type CountryScore = {
  iso3: string;
  name: string;
  total: number | null;
  coverage: number;
  blocks: { core: BlockScore; market: BlockScore; access: BlockScore };
  items: ScoreItem[];
};

const data = raw as {
  asOf: string;
  countries: Record<string, CountryScore>;
};

const BLOCKS = ["core", "market", "access"] as const;

const BLOCK_LABEL: Record<(typeof BLOCKS)[number], string> = {
  core: "宏观环境",
  market: "市场规模",
  access: "准入",
};

export type MacroScorePart = {
  id: string;
  label: string;
  score: number | null;
  weight: number;
  raw: string | null;
  source: string;
};

const BLOCK_WEIGHT: Record<(typeof BLOCKS)[number], number> = {
  core: 40,
  market: 20,
  access: 40,
};

export type MacroScoreGroup = {
  id: (typeof BLOCKS)[number];
  label: string;
  score: number | null;
  coverage: number | null;
  weight: number;
  items: MacroScorePart[];
};

export type MacroScoreDetail = {
  total: number | null;
  coverage: number | null;
  groups: MacroScoreGroup[];
};

export const MACRO_SCORE_HELP = [
  "现金贷 C 卡按规则 V7.7.4：宏观环境 40%、市场规模 20%、准入 40%。没有读数的块或子项不进分子和分母，不补 0。",
  "宏观环境 18 项、市场规模 7 项。分位项用规则连接器里的非汇总经济体做同行。",
  "准入先用已打开且三项齐全的官方原数，否则用 E。E 只计 2026-12-18 该国 Google Play 金融免费榜里筛过的现金贷应用个数，以及这些应用的全球安装档下限。封面数字和 iPhone 个数不进入 E。榜上没有留下应用的国家不把准入写成 0。",
  "主权评级、数字支付使用率，以及没取到的 IMF 政府债务，都按缺失处理。政策利率用规则观察日 2026-12-17 的连接器快照。",
];

export function cashloanMacroScoreDetail(code: string): MacroScoreDetail | null {
  const row = data.countries[code];
  if (!row) return null;
  const groups = BLOCKS.map((id) => {
    const block = row.blocks[id];
    return {
      id,
      label: BLOCK_LABEL[id],
      score: block?.score ?? null,
      coverage: block?.coverage ?? null,
      weight: BLOCK_WEIGHT[id],
      items: row.items
        .filter((item) => item.block === id)
        .map((item) => ({
          id: item.id,
          label: item.label,
          score: item.score,
          weight: item.weight,
          raw: item.raw,
          source: item.source,
        })),
    };
  });
  return { total: row.total, coverage: row.coverage, groups };
}

export function scoreCashloanMacro(code: string): number | null {
  return cashloanMacroScoreDetail(code)?.total ?? null;
}

export const CASHLOAN_SCORE_ASOF = data.asOf;
