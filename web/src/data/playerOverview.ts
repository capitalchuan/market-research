/**
 * 玩家总览表：把名册上的用户、在贷和累计放款收成一行。
 * 金额按现金贷台账同一套牌价换成美元。冲突时取可信度更高的一笔。
 */
import raw from "./cashloanLedger.json";
import type { CashloanLedgerCountry, LedgerRow, LedgerSection } from "../CashloanLedger";
import {
  BRL_PER_USD,
  CNY_PER_USD,
  EGP_PER_USD,
  FX,
  IDR_PER_USD,
  INR_PER_USD,
  KRW_PER_USD,
  PHP_PER_USD,
  PKR_PER_USD,
  THB_PER_USD,
  USD_PER_EUR,
  VND_PER_USD,
} from "./cashloanLedgerFormat";
import { INDIA_BALANCE, INDIA_LEND, INDIA_USERS } from "./cashloanIndiaMetrics";
import { playerReportMarkdown, playerReportOf } from "./playerReports";
import type { ShareholderApp, ShareholderGroup } from "./cashloanShareholders";

export type PlayerMetric = {
  value: number | null;
  floor: boolean;
  asOf: string;
};

export type PlayerOverviewRow = {
  name: string;
  aliases: string[];
  markets: { code: string; country: string }[];
  apps: ShareholderApp[];
  users: PlayerMetric;
  outstanding: PlayerMetric;
  disbursed: PlayerMetric;
};

type Candidate = {
  value: number;
  floor: boolean;
  score: number;
  key: string;
  asOf: string;
};

const BY_CODE = raw.byCode as Record<string, CashloanLedgerCountry>;
const MYR_PER_USD = FX.myrPerUsd;

const MISSING = /没有印出|没有记入|没有写入|不记入|不写入|余额格留空|不放进|没有打开|没有看到|没有拆到|不能写成|不收成|美元缺失/;
const NOT_BOOK = /不是在贷|不是余额|含住房|口径是\s*(Piutang|贸易应收)|贸易应收净额|Trade receivables|收购会计|收购日/;
const UNDATED = /没有时点|没有截止|没有统计截止|没有统计日|没有数据截止|没有印出[^。]{0,12}截止|没有日期|无时点|无日期|页面没有截止/;
const GROUP_ONLY = /集团口径|不写入余额格|不记入余额格|不能记成|第三方平台的集团/;
const PERIOD = /不是开业以来|不是历史累计|不是累计|当年发放|当年流量|当年发生|一个财年|前九个月|上半年|当季|这一年发放|期间发放|新发放|年新形成|当年成交/;
const CUMULATIVE = /累计|开业以来|自成立|自开展|since inception|since launch|历史累计|Extended|deployed/i;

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

function sameApp(left: string, right: string): boolean {
  const a = left.trim();
  const b = right.trim();
  if (!a || !b) return false;
  return a === b || a.startsWith(b) || b.startsWith(a);
}

function ledgerRow(code: string, app: string): { country: CashloanLedgerCountry; row: LedgerRow } | null {
  const country = BY_CODE[code];
  if (!country) return null;
  const section = creditSection(country);
  const row = section?.rows.find((item) => sameApp(item.cells["应用"] || "", app));
  return row ? { country, row } : null;
}

function scoreText(text: string): number {
  let score = 36;
  if (/经审计|审计报告|20-F|年报|财务报表|事业报告|Form 17-C|监管|CONDUSEF/.test(text)) score += 42;
  else if (/季报|业绩会|新闻稿|新闻写|投资者|Nasdaq/.test(text)) score += 24;
  else if (/评级|CRISIL|ICRA|India Ratings|Acuité/.test(text)) score += 18;
  else if (/官网|主页|关于页/.test(text)) score += 8;
  if (/20\d{2}-\d{2}-\d{2}|截至|时点|年末|财年/.test(text)) score += 12;
  if (/不确定|没有时点|没有截止|没有单独|约数|营销|访谈|创始人/.test(text)) score -= 16;
  if (/封面/.test(text)) score -= 10;
  if (/正文/.test(text)) score += 4;
  if (/台账/.test(text)) score += 6;
  if (/借款人|客户特许|服务客户/.test(text)) score += 4;
  if (/注册用户|注册/.test(text) && !/借款人/.test(text)) score -= 8;
  return score;
}

function parseNumber(raw: string): number | null {
  const text = raw.replace(/,/g, "").trim();
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

function scaleOf(unit: string): number {
  const key = unit.toLowerCase();
  if (key === "万亿" || key === "trillion" || key === "tn") return 1e12;
  if (key === "十亿" || key === "billion" || key === "bn" || key === "b") return 1e9;
  if (key === "亿") return 1e8;
  if (key === "千万" || key === "crore") return 1e7;
  if (key === "百万" || key === "million" || key === "mn" || key === "m" || key === "milhões" || key === "millones") return 1e6;
  if (key === "万") return 1e4;
  if (key === "千" || key === "nghìn" || key === "ngàn") return 1e3;
  if (key === "lakh" || key === "lac") return 1e5;
  return 1;
}

function printedUsd(text: string): { value: number; floor: boolean } | null {
  const patterns: [RegExp, number][] = [
    [/([\d,.]+)\s*万亿美元/, 1e12],
    [/([\d,.]+)\s*亿美元/, 1e8],
    [/([\d,.]+)\s*万美元/, 1e4],
    [/([\d,.]+)\s*美元/, 1],
    [/(?<!R)\$\s*([\d,.]+)\s*billion/i, 1e9],
    [/(?<!R)\$\s*([\d,.]+)\s*million/i, 1e6],
    [/US\$\s*([\d,.]+)\s*billion/i, 1e9],
    [/US\$\s*([\d,.]+)\s*million/i, 1e6],
    [/USD\s*([\d,.]+)\s*billion/i, 1e9],
    [/USD\s*([\d,.]+)\s*million/i, 1e6],
    [/(?<!R)\$\s*([\d,.]+)\s*M\+?/i, 1e6],
    [/US\$\s*([\d,.]+)\s*M\+?/i, 1e6],
    [/([\d,.]+)\s*\$'000/, 1e3],
  ];
  let best: { value: number; floor: boolean; index: number } | null = null;
  for (const [pattern, scale] of patterns) {
    const match = text.match(pattern);
    if (!match || match.index == null) continue;
    const n = parseNumber(match[1]);
    if (n == null) continue;
    if (best && match.index >= best.index) continue;
    const around = text.slice(Math.max(0, match.index - 4), match.index + match[0].length + 4);
    best = { value: n * scale, floor: /以上|超过|\+|＋/.test(around), index: match.index };
  }
  return best ? { value: best.value, floor: best.floor } : null;
}

function asOfOf(text: string): string {
  const cleaned = text
    .replace(/检索日[：:]\s*20\d{2}-\d{2}-\d{2}/g, " ")
    .replace(/20\d{2}-\d{2}-\d{2}\s*打开/g, " ")
    .replace(/观察日\s*20\d{2}-\d{2}-\d{2}/g, " ");
  const iso = cleaned.match(/20\d{2}-\d{2}-\d{2}/);
  if (iso) return iso[0];
  const cn = cleaned.match(/(20\d{2})\s*年\s*(\d{1,2})\s*月(?:\s*(\d{1,2})\s*日)?/);
  if (cn) {
    const month = cn[2].padStart(2, "0");
    return cn[3] ? `${cn[1]}-${month}-${cn[3].padStart(2, "0")}` : `${cn[1]}-${month}`;
  }
  const en = cleaned.match(/(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})/i);
  if (en) {
    const months: Record<string, string> = {
      january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
      july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
    };
    return `${en[3]}-${months[en[2].toLowerCase()]}-${en[1].padStart(2, "0")}`;
  }
  const yearMonth = cleaned.match(/(20\d{2})-(\d{2})(?!-\d)/);
  if (yearMonth) return `${yearMonth[1]}-${yearMonth[2]}`;
  const yearEnd = cleaned.match(/(20\d{2})\s*年末/);
  if (yearEnd) return `${yearEnd[1]}年末`;
  const half = cleaned.match(/(20\d{2})\s*年\s*(上半年|下半年)/);
  if (half) return `${half[1]}年${half[2]}`;
  const quarter = cleaned.match(/(20\d{2})\s*年\s*(?:第)?([一二三四1-4]|三)\s*季度|3Q(20)?(\d{2})/i);
  if (quarter) return quarter[1] ? `${quarter[1]}年${quarter[2]}季度` : `20${quarter[4]}年三季度`;
  const fy = cleaned.match(/FYE?\s*(20\d{2})|(20\d{2})\s*财年|FY\s*(20\d{2})/i);
  if (fy) return `${fy[1] || fy[2] || fy[3]}财年`;
  const year = cleaned.match(/(20\d{2})\s*年/);
  if (year) return `${year[1]}年`;
  const leadYear = cleaned.trim().match(/^(20\d{2})\b/);
  if (leadYear) return `${leadYear[1]}年`;
  if (/^(20\d{2}|FY\s*20\d{2})$/i.test(cleaned.trim())) return cleaned.trim();
  return "";
}

function metricAsOf(stamp: string, source: string, cell = ""): string {
  const stampText = (stamp || "").trim();
  if (stampText && /20\d{2}/.test(stampText) && !/没有/.test(stampText)) {
    if (/^(20\d{2})$/.test(stampText)) return `${stampText}年`;
    return asOfOf(stampText) || stampText;
  }
  return asOfFromSource(source, cell);
}

function asOfFromSource(source: string, cell = ""): string {
  const text = source || "";
  const sentences = text.split(/(?<=[。；;\n])/).map((item) => item.trim()).filter(Boolean);
  const key = cell.replace(/\s+/g, "");
  const related: string[] = [];
  if (key) {
    const variants = [key, key.replace(/\./g, ","), key.replace(/,/g, ".")].filter(Boolean);
    sentences.forEach((sentence, index) => {
      const compact = sentence.replace(/\s+/g, "");
      if (!variants.some((item) => compact.includes(item))) return;
      related.push(sentence);
      const next = sentences[index + 1] || "";
      if (next && UNDATED.test(next)) related.push(next);
    });
  }
  const pool = related.length ? related.join("") : text;
  if (UNDATED.test(pool) || (!related.length && UNDATED.test(text))) return "";
  return asOfOf(pool);
}

function rejectsBook(cell: string, note: string): boolean {
  const text = `${cell} ${note}`;
  if (/含住房/.test(text)) return true;
  if (/收购会计|收购日/.test(cell)) return true;
  if (/口径是\s*(Piutang|贸易应收)/.test(text)) return true;
  if (/不是在贷|不是余额/.test(cell)) return true;
  if (/Trade receivables|贸易应收净额|贸易应收/.test(text) && !/不是这个在贷|Outstanding Loan|在贷|贷款余额|贷款组合|净贷款/.test(text)) return true;
  if (/不记入单一余额|不写入余额格|科目不是 loans receivable|不是 loans receivable/.test(note)) return true;
  return false;
}

function localToUsd(amount: number, currency: string): number | null {
  if (currency === "usd") return amount;
  if (currency === "inr") return amount / INR_PER_USD;
  if (currency === "idr") return amount / IDR_PER_USD;
  if (currency === "myr") return amount / MYR_PER_USD;
  if (currency === "eur") return amount * USD_PER_EUR;
  if (currency === "php" || currency === "mxn") return amount / PHP_PER_USD;
  if (currency === "cny") return amount / CNY_PER_USD;
  if (currency === "thb") return amount / THB_PER_USD;
  if (currency === "brl") return amount / BRL_PER_USD;
  if (currency === "vnd") return amount / VND_PER_USD;
  if (currency === "pkr") return amount / PKR_PER_USD;
  if (currency === "krw") return amount / KRW_PER_USD;
  if (currency === "egp") return amount / EGP_PER_USD;
  return null;
}

function currencyOf(text: string, country: string, allowCountryFallback: boolean): string {
  if (/美元|US\$|USD|\$'000/.test(text)) return "usd";
  if (/印尼盾|Rp\b/.test(text)) return "idr";
  if (/巴基斯坦卢比|PKR|Rupees/i.test(text) || (country === "巴基斯坦" && /(?:\bRs\.?|Rupees)/i.test(text))) return "pkr";
  if ((/卢比|₹|INR|crore|Rupees/i.test(text) || /\bRs\.?\b/.test(text)) && country !== "巴基斯坦") return "inr";
  if (/令吉|RM\b|MYR/.test(text)) return "myr";
  if (/欧元|EUR|€/.test(text)) return "eur";
  if (/比索|PHP|₱|MXN|\bP\d/.test(text)) return "php";
  if (/人民币|RMB|CNY|亿元/.test(text)) return "cny";
  if (/泰铢|THB|บาท/.test(text)) return "thb";
  if (/雷亚尔|R\$|BRL/.test(text)) return "brl";
  if (/越南盾|tỷ|VND|đồng/.test(text)) return "vnd";
  if (/韩元|원|KRW/.test(text)) return "krw";
  if (/埃及镑|EGP/.test(text)) return "egp";
  if (!allowCountryFallback) return "";
  if (country === "印度尼西亚") return "idr";
  if (country === "印度") return "inr";
  if (country === "巴基斯坦") return "pkr";
  if (country === "马来西亚") return "myr";
  if (country === "菲律宾" || country === "墨西哥") return "php";
  if (country === "泰国") return "thb";
  if (country === "巴西") return "brl";
  if (country === "越南") return "vnd";
  if (country === "韩国") return "krw";
  if (country === "埃及") return "egp";
  if (country === "中国") return "cny";
  return "";
}

function unitFromNote(note: string): string {
  const match = note.match(/(万亿|十亿|千万|百万|亿|万)?(印尼盾|元人民币|人民币|卢比|令吉|美元|比索|泰铢|雷亚尔|越南盾|韩元|埃及镑)/);
  if (!match) return "";
  return `${match[1] || ""}${match[2]}`;
}

function parseLocalMoney(text: string, country: string, allowCountryFallback = false): { value: number; floor: boolean } | null {
  if (!text || /美元缺失/.test(text)) return null;
  const printed = printedUsd(text);
  if (printed) return printed;
  const currency = currencyOf(text, country, allowCountryFallback);
  if (!currency) return null;
  const millionVnd = text.match(/([\d,.]+)\s*M\+?\s*(?:VND|越南盾)/i);
  if (millionVnd) {
    const n = parseNumber(millionVnd[1]);
    if (n != null) {
      const usd = localToUsd(n * 1e6, "vnd");
      return usd == null ? null : { value: usd, floor: /以上|超过|\+|M\+/.test(text) };
    }
  }
  if (country === "越南" || /tỷ/.test(text)) {
    const dotted = text.match(/(\d+\.\d{3})\s*tỷ/);
    if (dotted) {
      const amount = Number(dotted[1].replace(".", "")) * 1e9;
      const usd = localToUsd(amount, "vnd");
      return usd == null ? null : { value: usd, floor: /以上|超过|\+/.test(text) };
    }
    const ty = text.match(/([\d,.]+)\s*tỷ/);
    if (ty) {
      const n = parseNumber(ty[1]);
      if (n != null) {
        const usd = localToUsd(n * 1e9, "vnd");
        return usd == null ? null : { value: usd, floor: /以上|超过|\+/.test(text) };
      }
    }
  }
  if (currency === "krw") {
    const won = text.match(/([\d,]+)\s*원/);
    if (won) {
      const usd = localToUsd(Number(won[1].replace(/,/g, "")), "krw");
      return usd == null ? null : { value: usd, floor: /以上|超过|\+/.test(text) };
    }
  }
  const thousandUsd = text.match(/([\d,.]+)\s*千美元/);
  if (thousandUsd) {
    const n = parseNumber(thousandUsd[1]);
    if (n != null) return { value: n * 1e3, floor: /以上|超过|\+/.test(text) };
  }
  const brl = text.match(/R\$\s*([\d.]+)(?:,(\d+))?\s*(bilhões|bilhão|milhões|milhão|mil)?/i);
  if (brl) {
    const whole = brl[1].includes(",") ? brl[1] : brl[1].replace(/\./g, "");
    const n = brl[2] ? Number(`${whole.replace(/\./g, "")}.${brl[2]}`) : Number(String(whole).replace(",", "."));
    const unit = (brl[3] || "").toLowerCase();
    const scale = unit.startsWith("bilh") ? 1e9 : unit.startsWith("milh") ? 1e6 : unit === "mil" ? 1e3 : 1;
    const usd = localToUsd(n * scale, "brl");
    return usd == null ? null : { value: usd, floor: /以上|超过|\+/.test(text) };
  }
  const match = text.match(
    /(-?\d[\d,.]*)\s*(万亿|十亿|千万|百万|亿|万|千|trillion|billion|million|bn|mn|crore|lakh)?\s*(印尼盾|卢比|令吉|欧元|比索|人民币|泰铢|雷亚尔|越南盾|韩元|埃及镑|美元|PKR|PHP)?/i,
  );
  if (!match) return null;
  const n = parseNumber(match[1]);
  if (n == null) return null;
  const amount = n * scaleOf(match[2] || "");
  const usd = localToUsd(amount, currency === "inr" && country === "巴基斯坦" ? "pkr" : currency);
  if (usd == null || !Number.isFinite(usd) || usd <= 0) return null;
  return { value: usd, floor: /以上|超过|\+|＋/.test(text) };
}

function moneyFrom(cell: string, note: string, country: string): { value: number; floor: boolean } | null {
  const value = cell.trim();
  if (!value || value === "—" || value === "-" || MISSING.test(value)) return null;
  const unit = unitFromNote(note);
  const bare = !/[^\d,.\s]/.test(value);
  if ((bare && !unit) || /没有定义/.test(note)) return null;
  const combined = unit && bare ? `${value} ${unit}` : value;
  const companion = `${value} ${note}`.match(/（\s*([\d,.]+)\s*(亿|万)?美元(以上)?\s*）/);
  const parsed = parseLocalMoney(combined, country, bare || Boolean(unit));
  if (companion) {
    const n = parseNumber(companion[1]);
    if (n != null) {
      const scale = companion[2] === "亿" ? 1e8 : companion[2] === "万" ? 1e4 : 1;
      const usd = n * scale;
      if (usd >= 1000) return { value: usd, floor: Boolean(companion[3]) || Boolean(parsed?.floor) };
    }
  }
  if (!parsed || parsed.value < 1000) return null;
  return parsed;
}

function parseUsers(text: string): { value: number; floor: boolean } | null {
  if (!text || MISSING.test(text)) return null;
  if (/下载|download|安装|install/i.test(text) && !/用户|客户|借款人|账户|million|万|亿/.test(text)) return null;
  const cleaned = text
    .replace(/20\d{2}-\d{2}-\d{2}/g, " ")
    .replace(/20\d{2}\s*年/g, " ")
    .replace(/[\d,.]+\s*(万亿|亿|万|M\+?)?\s*(美元|印尼盾|越南盾|卢比|令吉|欧元|比索|人民币|泰铢|雷亚尔|VND)/gi, " ")
    .replace(/\$\s*[\d,.]+(\s*(billion|million))?/gi, " ");
  const floor = /以上|超过|\+|接近|大约|约| hơn |over |more than /i.test(cleaned);
  const patterns: [RegExp, number][] = [
    [/([\d,.]+)\s*亿(?!美元)/, 1e8],
    [/([\d,.]+)\s*万(?!美元|笔)/, 1e4],
    [/([\d,.]+)\s*[Cc]rore/, 1e7],
    [/([\d,.]+)\s*triệu/i, 1e6],
    [/([\d,.]+)\s*milhões/i, 1e6],
    [/([\d,.]+)\s*millones/i, 1e6],
    [/([\d,.]+)\s*million/i, 1e6],
    [/([\d,.]+)\s*(?:млн|mln)/i, 1e6],
    [/([\d,.]+)\s*juta/i, 1e6],
    [/([\d,.]+)\s*M\+(?!\s*VND)/i, 1e6],
    [/([\d,.]+)\s*K\+?\b/, 1e3],
  ];
  for (const [pattern, scale] of patterns) {
    const match = cleaned.match(pattern);
    if (!match) continue;
    const n = /^\d{1,3},\d{1,2}$/.test(match[1]) ? Number(match[1].replace(",", ".")) : parseNumber(match[1]);
    if (n == null || n <= 0) continue;
    if (scale === 1e3 && n >= 1000) continue;
    return { value: n * scale, floor };
  }
  const thousands = cleaned.match(/([\d,.]+)\s*(?:Ths|ths)\b/);
  if (thousands) {
    const n = parseNumber(thousands[1]);
    if (n != null && n > 0) return { value: n * 1e3, floor };
  }
  const qian = cleaned.match(/([\d\s]+)\s*（千）/);
  if (qian) {
    const n = parseNumber(qian[1].replace(/\s+/g, ""));
    if (n != null && n > 0) return { value: n * 1e3, floor };
  }
  const euroMil = text.match(/([\d]+),(\d+)\s*(?:млн|mln)/i);
  if (euroMil) return { value: Number(`${euroMil[1]}.${euroMil[2]}`) * 1e6, floor };
  const short = cleaned.replace(/\s+/g, "").length <= 28;
  const userish = short || /用户|客户|借款人|账户|khách/.test(text);
  const dotted = cleaned.match(/\b(\d{1,3}(?:\.\d{3})+)\b/);
  if (dotted && userish) {
    const n = Number(dotted[1].replace(/\./g, ""));
    if (n >= 1000) return { value: n, floor };
  }
  const plain = cleaned.match(/([\d,]{4,})/);
  if (plain) {
    const n = parseNumber(plain[1]);
    if (n != null && n >= 1000 && !(n >= 1900 && n <= 2100) && userish) return { value: n, floor };
  }
  return null;
}

function best(list: Candidate[]): Candidate | null {
  if (!list.length) return null;
  return [...list].sort((a, b) => b.score - a.score || b.value - a.value)[0];
}

function sectionText(markdown: string, titles: string[]): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => titles.some((title) => line.startsWith(`## ${title}`)));
  if (start < 0) return "";
  const end = lines.findIndex((line, index) => index > start && line.startsWith("## "));
  return lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
}

function tableRows(markdown: string, title: string): string[][] {
  const block = sectionText(markdown, [title]);
  return block
    .split("\n")
    .filter((line) => line.startsWith("|") && !line.includes("---"))
    .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()))
    .filter((cells) => cells.length >= 2 && cells[0] !== "国家" && cells[0] !== "指标");
}

function reportFor(name: string): string {
  const row = playerReportOf(name);
  return row ? playerReportMarkdown(row.slug) : "";
}

function push(list: Candidate[], parsed: { value: number; floor: boolean } | null, score: number, key: string, source = "", stamp = "", cell = "") {
  if (!parsed || !(parsed.value > 0)) return;
  list.push({ ...parsed, score, key, asOf: metricAsOf(stamp, source, cell) });
}

function appCandidates(app: ShareholderApp, report: string) {
  const users: Candidate[] = [];
  const outstanding: Candidate[] = [];
  const disbursed: Candidate[] = [];
  const hit = ledgerRow(app.code, app.app);
  const country = app.country;
  if (hit) {
    const cells = hit.row.cells;
    if (country === "印度") {
      const user = INDIA_USERS[app.entity];
      const book = INDIA_BALANCE[app.entity];
      const lend = INDIA_LEND[app.entity];
      if (user) push(users, parseUsers(`${user[0]} ${user[1]}`), scoreText(user[1]), `india-user-${app.entity}`, user[1], "", user[0]);
      if (book && !rejectsBook(book[0], book[2])) {
        push(outstanding, moneyFrom(book[0], `千万卢比。${book[2]}`, country), scoreText(`${book[1]} ${book[2]}`), `india-book-${app.entity}`, `${book[1]} ${book[2]}`, book[1], book[0]);
      }
      if (lend && CUMULATIVE.test(lend[1]) && !PERIOD.test(lend[1])) {
        push(disbursed, moneyFrom(lend[0], `千万卢比。${lend[1]}`, country), scoreText(lend[1]), `india-lend-${app.entity}`, lend[1], "", lend[0]);
      }
    }
    const userCell = cells["服务客户"] || "";
    const userNote = cells["用户说明"] || "";
    if (userCell && !MISSING.test(userCell)) {
      push(users, parseUsers(userCell) || parseUsers(`${userCell} ${userNote}`), scoreText(`${userCell} ${userNote}`), `ledger-user-${app.app}`, `${userCell} ${userNote}`, "", userCell);
    }
    const bookCell = cells["已披露余额"] || "";
    const bookNote = `${cells["余额说明"] || ""} ${cells["时点"] || ""}`;
    if (bookCell && !MISSING.test(bookCell) && !rejectsBook(bookCell, bookNote)) {
      push(outstanding, moneyFrom(bookCell, bookNote, country), scoreText(`${bookCell} ${bookNote}`), `ledger-book-${app.app}`, bookNote, cells["时点"] || "", bookCell);
    }
    const lendCell = cells["放贷"] || "";
    const lendNote = cells["放贷说明"] || "";
    const groupLend = GROUP_ONLY.test(lendNote) || (/集团口径/.test(cells["余额说明"] || "") && /累计放贷|since inception|累计放款/.test(cells["余额说明"] || ""));
    if (lendCell && !MISSING.test(lendCell) && !groupLend && !/不放进本格|没有印出累计|这一款没有印出累计|没有记入|集团口径/.test(lendNote) && !PERIOD.test(`${lendCell} ${lendNote}`) && (CUMULATIVE.test(`${lendCell} ${lendNote}`) || !/当年|当季|财年/.test(lendNote))) {
      push(disbursed, moneyFrom(lendCell, lendNote, country), scoreText(`${lendCell} ${lendNote}`), `ledger-lend-${app.app}`, lendNote, cells["时点"] || "", lendCell);
    }
  }
  for (const cells of tableRows(report, "名册上的应用")) {
    if (cells.length < 5) continue;
    if (!sameApp(cells[1] || "", app.app)) continue;
    const note = cells[5] || "";
    if (cells[3] && !MISSING.test(cells[3])) {
      push(users, parseUsers(cells[3]) || parseUsers(`${cells[3]} ${note}`), scoreText(`${cells[3]} ${note}`), `report-user-${app.app}`, `${cells[3]} ${note}`, "", cells[3]);
    }
    if (cells[4] && !MISSING.test(cells[4]) && !rejectsBook(cells[4], note) && !GROUP_ONLY.test(note)) {
      push(outstanding, moneyFrom(cells[4], note, cells[0] || country), scoreText(`${cells[4]} ${note}`), `report-book-${app.app}`, `${cells[4]} ${note}`, "", cells[4]);
    }
    if (/累计放款|累计放贷|累计发放|自成立/.test(note) && !/没有写成累计|不是累计|没有写成累计放款/.test(note) && !PERIOD.test(note) && !MISSING.test(note) && !GROUP_ONLY.test(note)) {
      const clause = note.slice(Math.max(0, note.search(/累计放款|累计放贷|累计发放|自成立/)));
      push(disbursed, moneyFrom(clause, clause, cells[0] || country), scoreText(note), `report-lend-${app.app}`, note, "", clause);
    }
  }
  return { users: best(users), outstanding: best(outstanding), disbursed: best(disbursed) };
}

function latestCell(cells: string[]): string {
  const filled = cells.slice(1).filter((cell) => cell && cell !== "—" && cell !== "-");
  const annual = filled.filter((cell) => !/当季/.test(cell));
  const pool = annual.length ? annual : filled;
  return pool[pool.length - 1] || "";
}

function playerLevel(report: string): { users: Candidate | null; outstanding: Candidate | null; disbursed: Candidate | null } {
  const volume = sectionText(report, ["体量", "非中国区体量"]);
  const users: Candidate[] = [];
  const outstanding: Candidate[] = [];
  const disbursed: Candidate[] = [];
  const volumeTitle = report.includes("## 非中国区体量") ? "非中国区体量" : "体量";
  const volumeRows = tableRows(report, volumeTitle);
  const header = sectionText(report, [volumeTitle])
    .split("\n")
    .find((line) => line.startsWith("|") && /指标|项目/.test(line));
  const headers = header ? header.split("|").slice(1, -1).map((cell) => cell.trim()) : [];
  for (const cells of volumeRows) {
    const label = cells[0] || "";
    const annualIndex = [...cells.keys()].reverse().find((index) => {
      const cell = cells[index];
      const head = headers[index] || "";
      return index > 0 && cell && cell !== "—" && cell !== "-" && !/三季度|当季/.test(head);
    });
    const latest = annualIndex == null ? latestCell(cells) : cells[annualIndex];
    if (!latest) continue;
    const stamp = headers[annualIndex ?? -1] || latest;
    if (/累计借款人|借款人/.test(label) && !/当年|当季|新借款/.test(label)) {
      push(users, parseUsers(latest), 88, `player-borrower-${label}`, `${stamp} ${latest}`, stamp, latest);
    } else if (/客户|用户/.test(label) && !/注册|新客户|安装/.test(label)) {
      push(users, parseUsers(latest), 70, `player-user-${label}`, `${stamp} ${latest}`, stamp, latest);
    }
    if (/冲突数字记入|没有把这些冲突/.test(volume)) continue;
    if (/在贷|贷款余额|贷款组合|贷款应收|净贷款|未偿本金|未偿组合|^未偿$/.test(label) && !/管理资产|AUM/.test(label)) {
      if (/贷款组合总额/.test(label) && /不拿.+替换表内余额/.test(volume)) continue;
      push(outstanding, parseLocalMoney(latest, ""), 86, `player-book-${label}`, `${stamp} ${latest}`, stamp, latest);
    }
    if (/累计放款|累计放贷|累计发放|累计融资|自成立发放/.test(label) && !/当年/.test(label)) {
      push(disbursed, parseLocalMoney(latest, ""), 80, `player-lend-${label}`, `${stamp} ${latest}`, stamp, latest);
    }
  }
  const filingBook = volume.match(/海外在贷[^。\n]{0,40}年报同时印出\s*([\d,.]+)\s*亿美元/);
  if (filingBook) {
    const n = parseNumber(filingBook[1]);
    if (n != null) outstanding.push({ value: n * 1e8, floor: false, score: 100, key: "filing-book", asOf: "2025年末" });
  }
  for (const line of volume.split("\n")) {
    if (line.startsWith("|")) continue;
    if (MISSING.test(line) && /没有拆到|不收成|不能写成/.test(line)) continue;
    if (/累计放款|累计放贷/.test(line) && !PERIOD.test(line) && !/不是在贷|交易额/.test(line)) {
      const clause = line.slice(Math.max(0, line.search(/累计放款|累计放贷/)));
      push(disbursed, parseLocalMoney(clause, ""), scoreText(line), `player-line-lend`, line);
    }
    if (/累计借款人/.test(line)) {
      const clause = line.slice(Math.max(0, line.search(/累计借款人/)));
      push(users, parseUsers(clause), scoreText(line) + 20, `player-line-borrower`, line);
    }
  }
  scanVolumeProse(volume, users, outstanding, disbursed);
  return { users: best(users), outstanding: best(outstanding), disbursed: best(disbursed) };
}

const BOOK_WORD = /在贷|净贷款|贷款组合|贷款余额|贷款应收|信贷余额|未偿本金|未偿组合|表内贷款|表内余额|On Balance Sheet Loan Book|Loan Portfolio|Outstanding Loans/i;
const USER_WORD = /注册客户|注册用户|累计借款人|活跃用户|活跃借款人|借款人|客户超过|用户超过|客户约|超过 [\d,.]+\s*万客户|Registered customers|customers/i;
const LEND_WORD = /累计放款|累计放贷|累计发放|累计融资|自成立以来累计发放|Loans issued|since inception|since launch/i;
const NOT_PLAYER_BOOK = /不是在贷|不是这一款|不是客户贷款|不是这两款|不记成|不记入|不写入|余额格留空|不能当成|不替换|不是 PT |表外|基金科目|授信|信用额度|交易额|目标约|大于.+审计总资产/;

function scanVolumeProse(
  volume: string,
  users: Candidate[],
  outstanding: Candidate[],
  disbursed: Candidate[],
) {
  const sentences = volume
    .split("\n")
    .filter((line) => line.trim() && !line.startsWith("|") && !line.startsWith("- "))
    .flatMap((line) => line.split(/(?<=。)/))
    .map((line) => line.trim())
    .filter(Boolean);
  for (let index = 0; index < sentences.length; index += 1) {
    const sentence = sentences[index];
    const next = sentences[index + 1] || "";
    if (!/\d/.test(sentence)) continue;
    if (/没有截止日期|没有印出这些数字的截止|不记入余额格|不写入余额格|集团口径|不能记成|第三方平台的集团/.test(`${sentence} ${next}`)) continue;
    if (/SamaKita/.test(sentence) && /不记入 Yup/.test(volume)) continue;
    const score = scoreText(sentence);
    for (const clause of sentence.split(/[；;]/)) {
      if (BOOK_WORD.test(clause) && !NOT_BOOK.test(clause)) {
        const slice = clause
          .slice(Math.max(0, clause.search(BOOK_WORD)))
          .split(/，(?=累计|当年|2026 年目标|目标约)/)[0];
        if (!NOT_PLAYER_BOOK.test(slice) && !GROUP_ONLY.test(slice)) push(outstanding, parseLocalMoney(slice, ""), score, "player-prose-book", `${sentence} ${slice}`, "", slice);
      }
      if (USER_WORD.test(clause) && !/贷款申请|不是注册客户|下载|安装|新借款|当季借款|当年借款/.test(clause)) {
        const slice = clause.slice(Math.max(0, clause.search(USER_WORD)));
        push(users, parseUsers(slice) || parseUsers(clause), score, "player-prose-user", `${sentence} ${slice}`, "", slice);
      }
      if (LEND_WORD.test(clause) && !PERIOD.test(clause) && !/不是累计|不是历史累计|当年发放/.test(clause) && !GROUP_ONLY.test(clause)) {
        const slice = clause.slice(Math.max(0, clause.search(LEND_WORD)));
        push(disbursed, parseLocalMoney(slice, "") || parseLocalMoney(clause, ""), score, "player-prose-lend", `${sentence} ${slice}`, "", slice);
      }
    }
    if (/表内贷款|On Balance Sheet Loan Book/.test(sentence) && /亿美元/.test(sentence) && !/不拿/.test(sentence)) {
      const slice = sentence.slice(Math.max(0, sentence.search(/表内贷款|On Balance Sheet Loan Book/)));
      push(outstanding, parseLocalMoney(slice, ""), scoreText(sentence) + 8, "player-prose-onbook", sentence);
    }
  }
}

function roll(parts: (Candidate | null)[], player: Candidate | null): PlayerMetric {
  const usableParts = parts.filter((item): item is Candidate => Boolean(item));
  const unique = new Map<string, Candidate>();
  for (const item of usableParts) {
    const stamp = [...unique.keys()].find((key) => {
      const prev = unique.get(key);
      if (!prev) return false;
      const scale = Math.max(prev.value, item.value, 1);
      return Math.abs(prev.value - item.value) / scale < 0.02;
    }) ?? `${Math.round(item.value)}`;
    const prev = unique.get(stamp);
    if (!prev || item.score > prev.score) unique.set(stamp, item);
  }
  const picked = [...unique.values()];
  const dates = [...new Set(picked.map((item) => item.asOf).filter(Boolean))];
  const missingDate = picked.some((item) => !item.asOf);
  const summed = picked.length
    ? {
        value: picked.reduce((sum, item) => sum + item.value, 0),
        floor: picked.some((item) => item.floor),
        score: Math.min(...picked.map((item) => item.score)),
        asOf: picked.length > 1 && (dates.length > 1 || (dates.length === 1 && missingDate)) ? "多时点" : dates.length === 1 ? dates[0] : "",
      }
    : null;
  let chosen: { value: number; floor: boolean; asOf: string } | null = summed;
  if (player && (!summed || player.score >= summed.score + 6 || (picked.length !== parts.length && player.score >= summed.score))) {
    chosen = player;
  }
  if (player && summed && chosen && Math.abs(player.value - summed.value) / Math.max(player.value, summed.value, 1) < 0.02) {
    const dates = [chosen.asOf, summed.asOf, player.asOf].filter((item) => item && item !== "多时点");
    const yearEnd = dates.find((item) => /年末/.test(item));
    chosen = { ...chosen, asOf: yearEnd || dates[0] || "" };
  }
  if (!chosen) return { value: null, floor: false, asOf: "" };
  return { value: chosen.value, floor: chosen.floor, asOf: chosen.asOf };
}

export function playerOverview(holder: ShareholderGroup): PlayerOverviewRow {
  const report = reportFor(holder.name);
  const apps = holder.apps.map((app) => appCandidates(app, report));
  const level = report ? playerLevel(report) : { users: null, outstanding: null, disbursed: null };
  const markets: { code: string; country: string }[] = [];
  for (const app of holder.apps) {
    if (!markets.some((item) => item.code === app.code)) markets.push({ code: app.code, country: app.country });
  }
  return {
    name: holder.name,
    aliases: holder.aliases,
    markets,
    apps: holder.apps,
    users: roll(apps.map((item) => item.users), level.users),
    outstanding: roll(apps.map((item) => item.outstanding), level.outstanding),
    disbursed: roll(apps.map((item) => item.disbursed), level.disbursed),
  };
}

export function formatUsers(metric: PlayerMetric): string {
  if (metric.value == null) return "—";
  const n = metric.value;
  const body = n >= 1e8 ? `${(n / 1e8).toFixed(2).replace(/\.?0+$/, "")}亿` : n >= 1e4 ? `${(n / 1e4).toFixed(2).replace(/\.?0+$/, "")}万` : Math.round(n).toLocaleString("zh-CN");
  return metric.floor ? `${body}以上` : body;
}

export function formatUsd(metric: PlayerMetric): string {
  if (metric.value == null) return "—";
  const abs = Math.abs(metric.value);
  const fmt = (v: number) => (Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, "");
  let text = `${Math.round(abs).toLocaleString("zh-CN")}美元`;
  if (abs >= 1e12) text = `${fmt(abs / 1e12)}万亿美元`;
  else if (abs >= 1e8) text = `${fmt(abs / 1e8)}亿美元`;
  else if (abs >= 1e4) text = `${fmt(abs / 1e4)}万美元`;
  return metric.floor ? `${text}以上` : text;
}

export function formatAsOf(metric: PlayerMetric): string {
  if (metric.value == null) return "";
  return metric.asOf || "时点未写";
}
