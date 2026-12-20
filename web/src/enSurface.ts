import { COMPANY_PHRASES } from "./companyPhrases";
import { EXACT_EN } from "./enExact";
import { translate, type Lang } from "./locale";

/** 英文界面下，把详情页仍直接展示的中文读数换成英文。数字、日期、代码保持原值。 */
const PHRASES: [string, string][] = [
  ["已打开的条文没有这一读数。", "The opened text does not give this reading."],
  ["已打开的专章没有金额和单数。", "The opened chapter has no amounts or deal counts."],
  ["已打开的条文没有金额和单数。", "The opened text has no amounts or deal counts."],
  ["已打开的专章没有离岸发行记录。", "The opened chapter has no offshore issuance record."],
  ["已打开的条文没有离岸发行记录。", "The opened text has no offshore issuance record."],
  ["已打开的条文没有国际买方或利差。", "The opened text has no international buyer or spread."],
  ["已打开的专章没有国际买方或利差。", "The opened chapter has no international buyer or spread."],
  ["已打开的条文没有外资持有或汇出。", "The opened text does not cover foreign holding or repatriation."],
  ["不把第 64 条的系列隔离写成发起人出表。", "Article 64's series segregation is not treated here as the originator taking assets off its balance sheet."],
  ["不把外国发行人条款写成跨境出表。", "The foreign-issuer clause is not treated here as cross-border derecognition."],
  ["已打开的条文没有这一读数", "The opened text does not give this reading"],
  ["合计", "total"],
  ["农业分项", "agriculture "],
  ["消费信贷约", "consumer credit about"],
  ["私营部门贷款约", "private-sector loans about"],
  ["周抽样", "Weekly sample"],
  ["经常账户", "Current account"],
  ["外汇储备", "FX reserves"],
  ["本币对美元约", "local currency per USD about"],
  ["时点", "Snapshot"],
  ["窗口", "window"],
  ["5年", "5y"],
  ["政策利率", "Policy rate"],
  ["消费者信心", "Consumer confidence"],
  ["通胀", "Inflation"],
  ["制造", "Manufacturing "],
  ["农业", "Agriculture"],
  ["服务", "Services "],
  ["居民", "Household"],
  ["政府债务/GDP约", "government debt/GDP about"],
  ["政府", "Government"],
  ["信心", "Confidence"],
  ["消费", "Consumer"],
  ["示意", "illustrative"],
  ["农村", "rural"],
  ["运营中", "operating"],
  ["零售汽油", "Retail gasoline"],
  ["累计", "cumulative"],
  ["区间", "span"],
  ["波动", "volatility"],
  ["世行GNI/人PPP·OWID转载·非住户可支配收入", "World Bank GNI per capita, PPP, via OWID, not household disposable income"],
  ["占GDP比重待续拆·对照三产阈值", "GDP share not yet split · compare with the sector thresholds"],
  ["占成年人口·待联合国年龄结构续采", "of the adult population · UN age structure not yet pulled"],
  ["非正式就业/青年失业待ILO交叉", "informal employment and youth unemployment still to be checked against the ILO"],
  ["就业/非正式就业待ILO与官方交叉", "employment and informal employment still to be checked against the ILO and official figures"],
  ["就业亿人/人口亿人·世行就业人口比", "employed, 100 million / population, 100 million · World Bank employment-to-population ratio"],
  ["家庭债务/GDP·BIS·WS_TC家庭信贷/GDP", "household debt/GDP · BIS · WS_TC household credit/GDP"],
  ["年内高低相对均价粗算", "rough high-low versus the average within the year"],
  ["官方失业率未破", "official unemployment has not exceeded "],
  ["官方失业率破", "official unemployment has exceeded "],
  ["Credenz报告转引", "cited from the Credenz report"],
  ["百万美元", " USD million"],
  ["百万", "million"],
  ["十亿", "billion"],
  ["近季约", "latest quarter about "],
  ["CA/GDP约", "CA/GDP about "],
  ["TE货币", "TE currency"],
  ["×15+人口", "× ages 15 and older"],
  ["P2P网络借贷", "P2P lending"],
  ["融资公司", "finance companies"],
  ["小额贷款公司", "microloan companies"],
  ["消费金融公司", "consumer-finance companies"],
  ["万亿", " trillion "],
  ["Nano金融提供商（含银行+非银）", "Nano finance providers (banks and non-banks)"],
  ["青年失业约", "youth unemployment about "],
  ["泰铢", "THB"],
  ["NBFC（上层+中层并表样本）", "NBFC (upper and middle layer, consolidated sample)"],
  ["家庭/零售信贷粗算·BIS杠杆×GDP量级待RBI复核", "household/retail credit, rough: BIS leverage times GDP, still to be checked against the RBI"],
  ["私营信贷粗算·世行%GDP反推待核", "private credit, rough: back-calculated from World Bank percent of GDP, still to be checked"],
  ["贷款增长约", "loan growth about "],
  ["INR - 亿", " INR ×100 million"],
  ["SEC监管借贷/融资类主体", "SEC-supervised lending and financing entities"],
  ["家庭债务/GDP·CEIC转述", "household debt/GDP, as cited by CEIC"],
  ["外储", "reserves"],
  ["阈值", "threshold"],
  ["千", "thousand"],
  ["低", "low"],
  ["高", "high"],
] as [string, string][];
PHRASES.push(...COMPANY_PHRASES);
PHRASES.sort((a, b) => b[0].length - a[0].length);

function replacePhrase(text: string, zh: string, en: string): string {
  if (zh.length >= 6) return text.split(zh).join(en);
  const escaped = zh.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const digitGuard = /^\d/.test(zh) ? "\\d" : "";
  return text.replace(
    new RegExp(`(?<![\\u4e00-\\u9fff${digitGuard}])${escaped}(?![\\u4e00-\\u9fff${digitGuard}])`, "g"),
    en,
  );
}

function trimNum(n: number): string {
  const text = n.toFixed(2).replace(/\.?0+$/, "");
  return text;
}

function convertUnits(text: string): string {
  let s = text.replace(/约(?=\s*[-−]?\s*(?:[\d$]|USD))/g, "about ");
  s = s.replace(/(\d[\d,]*(?:\.\d+)?)\s*万亿美元/g, (_, raw: string) => `USD ${trimNum(Number(raw.replace(/,/g, "")))} trillion`);
  s = s.replace(/(-?\d[\d,]*(?:\.\d+)?)\s*亿美元/g, (_, raw: string) => {
    const n = Number(raw.replace(/,/g, ""));
    const sign = n < 0 ? "-" : "";
    const v = Math.abs(n);
    return v >= 10 ? `USD ${sign}${trimNum(v / 10)} billion` : `USD ${sign}${trimNum(v * 100)} million`;
  });
  s = s.replace(/(\d[\d,]*(?:\.\d+)?)\s*万美元/g, (_, raw: string) => {
    const n = Number(raw.replace(/,/g, ""));
    return `USD ${trimNum(n / 100)} million`;
  });
  s = s.replace(/(\d[\d,]*(?:\.\d+)?)\s*亿人/g, (_, raw: string) => `${trimNum(Number(raw.replace(/,/g, "")) * 100)} million people`);
  s = s.replace(/(\d[\d,]*(?:\.\d+)?)\s*万人/g, (_, raw: string) => `${trimNum(Number(raw.replace(/,/g, "")) / 100)} million people`);
  s = s.replace(/(\d[\d,]*(?:\.\d+)?)\s*万元/g, (_, raw: string) => `CNY ${trimNum(Number(raw.replace(/,/g, "")) * 10000)}`);
  s = s.replace(/(\d[\d,]*(?:\.\d+)?)\s*万(?!亿)/g, (_, raw: string) => `${trimNum(Number(raw.replace(/,/g, "")) / 100)} million`);
  s = s.replace(/(\d[\d,]*(?:\.\d+)?)\s*亿元/g, (_, raw: string) => {
    const n = Number(raw.replace(/,/g, ""));
    return n >= 10 ? `CNY ${trimNum(n / 10)} billion` : `CNY ${trimNum(n * 100)} million`;
  });
  s = s.replace(/(\d[\d,]*(?:\.\d+)?)\s*亿(?!美)/g, (_, raw: string) => {
    const n = Number(raw.replace(/,/g, ""));
    return n >= 10 ? `${trimNum(n / 10)} billion` : `${trimNum(n * 100)} million`;
  });
  s = s.replace(/亿美元/g, "USD 100m");
  s = s.replace(/(\d[\d,]*(?:\.\d+)?)\s*美元/g, "USD $1");
  s = s.replace(/美元/g, "USD");
  const cjkLeft = (s.match(/[\u4e00-\u9fff]/g) || []).length;
  if (cjkLeft <= 8) {
    s = s.replace(/(\d+(?:\.\d+)?)\s*个月/g, "$1 months");
    s = s.replace(/(\d+(?:\.\d+)?)\s*年/g, "$1y");
    s = s.replace(/(\d+(?:\.\d+)?)\s*天/g, "$1 days");
  }
  s = s.replace(/(\d+)\s*岁/g, "$1y");
  return s;
}

function articleLine(text: string): string | null {
  const rest = text.replace(/第|条|款|末段|至|修订后|修改后的|；|，|、|\d|\s|\(|\)|（|）|[a-zA-Z./\-]|Bis/g, "");
  if (rest.length || !/第/.test(text)) return null;
  return text
    .replace(/修订后/g, "as amended, ")
    .replace(/修改后的/g, "as amended, ")
    .replace(/第\s*(\d+(?:\/\d+)?)\s*条/g, "Article $1")
    .replace(/、第/g, ", ")
    .replace(/末段/g, ", last sentence")
    .replace(/至/g, "–")
    .replace(/款/g, "")
    .replace(/第/g, "Article ")
    .replace(/条/g, "")
    .replace(/；/g, "; ")
    .replace(/、/g, ", ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function englishSurface(text: string, lang: Lang = "zh"): string {
  if (lang !== "en" || !text) return text;
  const hasHan = /[\u4e00-\u9fff]/.test(text);
  const hasFull = /[（）：，。；、]/.test(text);
  if (!hasHan && !hasFull) return text;
  const exact = translate("en", text);
  if (exact !== text) return exact;
  const mapped = EXACT_EN[text];
  if (mapped) return mapped;
  const article = articleLine(text);
  if (article) return article;
  let s = text;
  for (const [zh, en] of PHRASES) {
    if (s.includes(zh)) s = replacePhrase(s, zh, en);
  }
  s = convertUnits(s);
  s = s.replace(/（/g, "(").replace(/）/g, ")").replace(/：/g, ": ").replace(/，/g, ", ").replace(/。/g, ". ").replace(/；/g, "; ").replace(/、/g, ", ");
  return s.replace(/[ \t]{2,}/g, " ").trim();
}

export function en(text: string): string {
  if (typeof window === "undefined" || !window.location.hash.toLowerCase().startsWith("#/en")) return text;
  return englishSurface(text, "en");
}
