import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { readSiteHash, writeSiteHash, type SiteLang } from "./countryPage";
import { getCountryLanguage } from "./data/countryLanguage";
import { COUNTRY_LABEL_ZH } from "./data/nbfcCountryStats";

export type Lang = SiteLang;

const EN: Record<string, string> = {消费信贷: "Consumer Credit",
国家总览: "Countries",
目录展示: "Directory view",
地图展示: "Map view",
名次: "Rank",
总分: "Total",
消费贷总量: "Consumer loan book",
"按综合分从高到低。缺项显示 —，不写成 0。": "Sorted by total score, high to low. A missing reading is —, not 0.",
"颜色按覆盖率：≥80 绿色，60–79.99 黄色，低于 60 红色。缺项不着色。": "Color follows coverage: ≥80 green, 60–79.99 yellow, below 60 red. Missing readings stay uncolored.",
标的总览: "Companies",
玩家总览: "Players",
上市公司: "Listed companies",
股东: "Shareholders",
银行: "Banks",
已投平台: "Invested platforms",
退出: "Sign out",
清除国家: "Clear country",
"全球 · 未选国家": "Global · no country selected",
拿这国去识别: "Open companies",
无美元在贷: "no USD book",
搜索国家: "Search countries",
无匹配国家: "No matching country",
国家综合打分: "Country score",
已投: "Invested",
牌照: "License",
清除生产商: "Clear platform",
生产商: "Platform",
国家: "Country",
产品: "Product",
投资: "Investment",
优先收益: "Priority yield",
基准覆盖: "Benchmark coverage",
当前覆盖: "Current coverage",
起始: "Start",
在贷: "Outstanding",
客户: "Customers",
收益: "Yield",
覆盖: "Coverage",
定位: "Position",
返回全球: "Back to world",
对比: "Compare",
退出对比: "Exit compare",
搜索对比国家: "Search a country to compare",
没有匹配的国家: "No matching country",
基础信息: "Basics",
代码: "Code",
语言: "Language",
产品常用语: "Product language",
"人口（约）": "Population (approx.)",
"IMF / 世行": "IMF / World Bank",
世行: "World Bank",
分类: "Classification",
暂无: "n/a",
信贷市场总览: "Credit market",
放贷总量: "Lending book",
口径: "Scope",
机构数: "Institutions",
"违约/不良": "Default / NPL",
时点: "As of",
监管: "Regulator",
来源: "Source",
放贷: "Lending",
读数:
    "Reading",
ABS成熟度: "ABS maturity",
已投生产商: "Invested platforms",
国家综合打分计算说明: "How the country score is calculated",
无读数: "no reading",
失业率: "Unemployment",
政策利率: "Policy rate",
"全市场 · 在贷": "Market book",
"展业 · 在贷": "Invested book",
"展业 · 已投在贷": "Invested book",
"市场 × 展业": "Market × invested",
在贷余额: "Book",
已放大: "Zoomed",
"在贷余额（全市场）": "Market book",
展业在贷: "Invested book",
基金投资: "Fund investment",
展业平台: "Invested platforms",
全市场: "Market",
展业: "Invested",
发达经济体: "Advanced economies",
新兴与发展中经济体: "Emerging and developing",
高收入: "High income",
中高收入: "Upper middle income",
中低收入: "Lower middle income",
低收入: "Low income",
"政府债务/GDP": "Government debt / GDP",
登录: "Sign in",
登录后继续: "Sign in to continue",
邮箱: "Email",
密码: "Password",
隐藏: "Hide",
显示: "Show",
访客进入: "Continue as guest",
请输入邮箱与密码: "Enter email and password",
邮箱或密码错误: "Email or password is incorrect",
"账号不可用，请联系管理员": "Account unavailable. Contact an administrator.",
"账号已锁定，请联系管理员重置": "Account locked. Ask an administrator to reset it.",
"密码错误，账号已锁定，请联系管理员重置":
    "Wrong password. Account locked. Ask an administrator to reset it.",
法律能否出表: "Can the assets leave the balance sheet",
发行是否连续: "Is issuance repeatable",
哪类资产进得了池: "Which assets can enter a pool",
买方是否稳定: "Are the buyers repeat buyers",
发起人还要留多少: "How much the originator must keep",
发行基础设施: "Issuance plumbing",
监管是否允许: "Does regulation allow it",
本地: "Local",
国际: "International",
"已投五国的证券化专法。发行金额、买方占比和利差不是条例，不在此列。":
    "Securitization statutes for the five invested countries. Issue size, buyer share, and spreads are not in the statute and are not listed here.",
宏观环境: "Macro conditions",
市场规模: "Market size",
准入: "Market access",
块权重: "Block weight",
项权重: "Item weight",
三年实际GDP增速: "Three-year real GDP growth",
年度CPI: "Annual CPI",
主权评级孰低: "Lowest sovereign rating",
互联网用户占比: "Internet users",
"4G人口覆盖": "4G population coverage",
数字支付使用分位: "Digital-payment percentile",
"私人信贷/GDP分位": "Private credit / GDP percentile",
私人信贷三年CAGR分位: "Private-credit three-year CAGR percentile",
正式账户覆盖: "Formal account ownership",
人均名义GDP: "Nominal GDP per capita",
最大有序贬值: "Largest orderly depreciation",
汇率年化波动: "Annualized FX volatility",
外储覆盖进口月数: "Reserves in months of imports",
"经常账户/GDP": "Current account / GDP",
WGI法治: "WGI rule of law",
"18–59岁人口": "Population aged 18–59",
成年人手机拥有率: "Adult mobile-phone ownership",
正式借款使用率: "Formal borrowing",
银行网点密度: "Bank-branch density",
城镇化率: "Urbanization",
实际贷款利率: "Real lending rate",
存贷利差: "Lending-deposit spread",
牌照与外资准入: "License and foreign entry",
利率与费用空间: "Rate and fee room",
汇出与税务: "Repatriation and tax",
"现金贷 C 卡按规则 V7.7.6：宏观环境 40%、市场规模 20%、准入 40%。综合分 = Σ(有效标准分 × 原权重) ÷ 100。缺项不写 0，原权重留在 100% 里。":
    "Cash-loan C score, rule V7.7.6: macro conditions 40%, market size 20%, market access 40%. Total = sum of each valid standard score times its original weight, divided by 100. A missing item is not written as 0; its original weight stays in the 100% total.",
"宏观环境 18 项、市场规模 7 项。分位项用规则连接器里的非汇总经济体做同行。":
    "Eighteen macro items and seven market-size items. Percentiles use the non-aggregate economies in the rule connector.",
"准入先用已打开且三项齐全的官方原数，否则用 E。E 只计 2026-12-18 该国 Google Play 金融免费榜里筛过的现金贷应用个数，以及这些应用的全球安装档下限。封面数字和 iPhone 个数不进入 E。榜上没有留下应用的国家不把准入写成 0。":
    "Market access uses a complete official reading when all three facts are open. Otherwise it uses E. E counts only the cash-loan apps left on that country's Google Play finance free chart on 2026-12-18, plus those apps' global install floors. Cover figures and iPhone counts are not in E. A chart that keeps no lending app is not scored as 0.",
"主权评级、数字支付使用率，以及没取到的 IMF 政府债务，都按缺失处理。政策利率用规则观察日 2026-12-17 的连接器快照。":
    "Sovereign ratings, digital-payment use, and IMF government debt stay missing when the source was not retrieved. Policy rates use the connector snapshot for the rule date 2026-12-17.",
汉语区: "Chinese-speaking",
"汉语/英语区": "Chinese / English",
"汉语/葡语区": "Chinese / Portuguese",
日语区: "Japanese-speaking",
韩语区: "Korean-speaking",
蒙古语区: "Mongolian-speaking",
印尼语区: "Indonesian-speaking",
越南语区: "Vietnamese-speaking",
"马来语/英语区": "Malay / English",
泰语区: "Thai-speaking",
"他加禄/英语区": "Filipino / English",
"英语/多语区": "English / multilingual",
"印地语/英语区": "Hindi / English",
孟加拉语区: "Bengali-speaking",
"乌尔都语/英语区": "Urdu / English",
"僧伽罗/泰米尔区": "Sinhala / Tamil",
"突厥语/俄语区": "Turkic / Russian",
"波斯语族/俄语区": "Iranian / Russian",
突厥语区: "Turkic",
西语区: "Spanish-speaking",
葡语区: "Portuguese-speaking",
阿语区: "Arabic-speaking",
"阿语/法语区": "Arabic / French",
"阿语/英语区": "Arabic / English",
希伯来语区: "Hebrew-speaking",
土耳其语区: "Turkish-speaking",
波斯语区: "Persian-speaking",
英语区: "English-speaking",
"斯瓦希里/英语区": "Swahili / English",
阿姆哈拉语区: "Amharic-speaking",
法语区: "French-speaking",
"法语/英语区": "French / English",
"英语/法语区": "English / French",
"马达加斯加语/法语区": "Malagasy / French",
德语区: "German-speaking",
荷兰语区: "Dutch-speaking",
意大利语区: "Italian-speaking",
瑞典语区: "Swedish-speaking",
波兰语区: "Polish-speaking",
俄语区: "Russian-speaking",
"简体中文（官方）": "Simplified Chinese (official)",
"繁体中文、英语（官方）": "Traditional Chinese and English (official)",
"繁中+英语": "Traditional Chinese + English",
"繁体中文、葡萄牙语（官方）": "Traditional Chinese and Portuguese (official)",
繁中为主: "Traditional Chinese first",
"繁体中文（官方）": "Traditional Chinese (official)",
繁中: "Traditional Chinese",
"日语（官方）": "Japanese (official)",
日语: "Japanese",
"韩语（官方）": "Korean (official)",
韩语: "Korean",
"蒙古语（官方）；俄语通行": "Mongolian (official); Russian in wide use",
"蒙古语+俄语": "Mongolian + Russian",
"印尼语（官方）；英语商务": "Indonesian (official); English for business",
印尼语为主: "Indonesian first",
"越南语（官方）": "Vietnamese (official)",
越南语: "Vietnamese",
"马来语、英语（官方）；华语通行": "Malay and English (official); Chinese in wide use",
"马来语+英语": "Malay + English",
"泰语（官方）": "Thai (official)",
泰语: "Thai",
"菲律宾语、英语（官方）": "Filipino and English (official)",
"英语+他加禄": "English + Tagalog",
"英语、马来语、华语、泰米尔语（官方）": "English, Malay, Chinese, and Tamil (official)",
英语为主: "English first",
"印地语、英语（联邦）；多邦官方语": "Hindi and English (federal); state official languages",
"英语+印地/本地语": "English + Hindi / local languages",
"孟加拉语（官方）；英语商务": "Bengali (official); English for business",
孟加拉语: "Bengali",
"乌尔都语、英语（官方）": "Urdu and English (official)",
"乌尔都语+英语": "Urdu + English",
"僧伽罗语、泰米尔语（官方）；英语通行": "Sinhala and Tamil (official); English in wide use",
"僧伽罗/泰米尔+英语": "Sinhala / Tamil + English",
"哈萨克语、俄语（官方）": "Kazakh and Russian (official)",
"俄语+哈萨克语": "Russian + Kazakh",
"乌兹别克语（官方）；俄语通行": "Uzbek (official); Russian in wide use",
"乌兹别克语+俄语": "Uzbek + Russian",
"吉尔吉斯语、俄语（官方）": "Kyrgyz and Russian (official)",
"俄语+吉尔吉斯语": "Russian + Kyrgyz",
"塔吉克语（官方）；俄语通行": "Tajik (official); Russian in wide use",
"塔吉克语+俄语": "Tajik + Russian",
"土库曼语（官方）；俄语通行": "Turkmen (official); Russian in wide use",
"土库曼语+俄语": "Turkmen + Russian",
"西班牙语（官方）": "Spanish (official)",
西语: "Spanish",
"葡萄牙语（官方）": "Portuguese (official)",
葡语: "Portuguese",
"西班牙语、克丘亚语等（官方）": "Spanish, Quechua, and others (official)",
西语为主: "Spanish first",
"阿拉伯语（官方）；英语商务": "Arabic (official); English for business",
阿语: "Arabic",
"阿拉伯语、柏柏尔语（官方）；法语通行": "Arabic and Berber (official); French in wide use",
"阿语+法语": "Arabic + French",
"阿拉伯语（官方）；法语通行": "Arabic (official); French in wide use",
"阿拉伯语（官方）": "Arabic (official)",
"阿拉伯语、英语（官方）": "Arabic and English (official)",
"阿语+英语": "Arabic + English",
"阿拉伯语（官方）；英语商务通行": "Arabic (official); English widely used for business",
"阿拉伯语（官方）；英语通行": "Arabic (official); English in wide use",
"阿拉伯语（官方）；法语、英语通行": "Arabic (official); French and English in wide use",
"阿语+法/英": "Arabic + French / English",
"阿拉伯语、库尔德语（官方）": "Arabic and Kurdish (official)",
"希伯来语（官方）；阿拉伯语、英语通行": "Hebrew (official); Arabic and English in wide use",
"希伯来语+英语": "Hebrew + English",
"土耳其语（官方）": "Turkish (official)",
土耳其语: "Turkish",
"波斯语（官方）": "Persian (official)",
波斯语: "Persian",
"英语（官方）；豪萨/约鲁巴/伊博等": "English (official); Hausa, Yoruba, Igbo, and others",
"斯瓦希里语、英语（官方）": "Swahili and English (official)",
"斯瓦希里+英语": "Swahili + English",
"英语（官方）": "English (official)",
英语: "English",
"英语、南非荷兰语等11种官方语": "English, Afrikaans, and 9 other official languages",
"英语（官方）；斯瓦希里通行": "English (official); Swahili in wide use",
"基尼阿卢旺达语、英语、法语（官方）": "Kinyarwanda, English, and French (official)",
"英语+本地语": "English + local languages",
"阿姆哈拉语（联邦工作语）；多民族语": "Amharic (federal working language); other national languages",
"阿姆哈拉语+英语": "Amharic + English",
"法语（官方）": "French (official)",
法语: "French",
"法语（官方）；沃洛夫通行": "French (official); Wolof in wide use",
"法语、英语（官方）": "French and English (official)",
"法语+英语": "French + English",
"英语等16种官方语": "English and 15 other official languages",
"英语（官方）；茨瓦纳语通行": "English (official); Tswana in wide use",
"英语（官方）；法语、克里奥尔通行": "English (official); French and Creole in wide use",
"马达加斯加语、法语（官方）": "Malagasy and French (official)",
"马达加斯加语+法语": "Malagasy + French",
"法语（官方工作语）；多民族语": "French (official working language); other national languages",
"法语（官方）；林加拉/斯瓦希里等": "French (official); Lingala, Swahili, and others",
"英语（事实官方）；西语通行": "English (de facto official); Spanish in wide use",
"英语、法语（官方）": "English and French (official)",
"德语（官方）": "German (official)",
德语: "German",
"荷兰语（官方）；英语高普及": "Dutch (official); English widely spoken",
"荷兰语+英语": "Dutch + English",
"意大利语（官方）": "Italian (official)",
意大利语: "Italian",
"瑞典语（官方）；英语高普及": "Swedish (official); English widely spoken",
"瑞典语+英语": "Swedish + English",
"波兰语（官方）": "Polish (official)",
波兰语: "Polish",
"爱尔兰语、英语（官方）": "Irish and English (official)",
"俄语（官方）": "Russian (official)",
俄语: "Russian",
简中为主: "Simplified Chinese first",

};

const regionNames =
  typeof Intl !== "undefined" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

type LocaleValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (text: string) => string;
};

const LocaleContext = createContext<LocaleValue | null>(null);

export function translate(lang: Lang, text: string): string {
  if (lang !== "en" || !text) return text;
  return EN[text] ?? text;
}

export function countryLabel(code: string, lang: Lang): string {
  if (lang !== "en") return COUNTRY_LABEL_ZH[code] ?? code;
  try {
    return regionNames?.of(code) ?? COUNTRY_LABEL_ZH[code] ?? code;
  } catch {
    return COUNTRY_LABEL_ZH[code] ?? code;
  }
}

export function countryLanguageLine(code: string, lang: Lang): string | undefined {
  const info = getCountryLanguage(code);
  if (!info) return undefined;
  return `${translate(lang, info.zone)} · ${translate(lang, info.languages)}`;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => readSiteHash().lang);
  useEffect(() => {
    const apply = () => setLangState(readSiteHash().lang);
    window.addEventListener("hashchange", apply);
    window.addEventListener("popstate", apply);
    return () => {
      window.removeEventListener("hashchange", apply);
      window.removeEventListener("popstate", apply);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  }, [lang]);
  const value = useMemo<LocaleValue>(
    () => ({
      lang,
      setLang: (next) => {
        writeSiteHash({ lang: next });
        setLangState(next);
      },
      t: (text) => translate(lang, text),
    }),
    [lang],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleValue {
  return useContext(LocaleContext) ?? { lang: "zh", setLang: () => {}, t: (text) => text };
}

export function useT(): (text: string) => string {
  return useLocale().t;
}
