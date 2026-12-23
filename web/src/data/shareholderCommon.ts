/**
 * 股东页：重复出现的投资人，以及创始人或家族控股。
 * 数字只用来源已经写下的口径。领投、加速器和债务单独标明。
 */

export type ShareholderPlayerRef = {
  name: string;
  slug?: string;
  note: string;
};

export type OverlapShareholder = {
  name: string;
  kind: string;
  players: ShareholderPlayerRef[];
  note: string;
};

export type ControlRow = {
  player: string;
  slug?: string;
  holding: string;
  source: string;
};

export type StructureRow = {
  player: string;
  slug?: string;
  majority: string;
  minority: string;
  source: string;
};

export const SHAREHOLDER_NOTES = [
  "这一页只列已经打开的新闻、官网、年报或上市公司名册里写下的股东。领投、加速器和债务额度单独标明，没有写成控股。",
  "同一家上市公司在两个市场各列一行的，这里按一家计。印闪科技和 Yinshan Tech Group 是同一集团口径，Peak XV 只记一次。",
  "冲突数字继续并列，不收成一格。没有打开到股东的玩家，仍写在各自独立页。",
];

export const OVERLAP_SHAREHOLDERS: OverlapShareholder[] = [
  {
    name: "Y Combinator",
    kind: "加速器或种子投资人",
    players: [
      { name: "Facio LLC", slug: "facio-llc", note: "Brazil Journal 2020-11-18 写种子轮由 Monashees、Y Combinator、ONEVC 领投" },
      { name: "Baubap, S.A.P.I. de C.V.", slug: "y-combinator", note: "YC 公司页写批次 Summer 2021。Bloomberg Línea 2022-11-24 点名投资人" },
      { name: "ZIPPI LLC", slug: "zippi-llc", note: "YC 公司页写批次 Summer 2019。Pipeline Valor 2022-06-08 写 Y Combinator 是加速器" },
    ],
    note: "三家都没有印出 Y Combinator 持股比例，也没有写成控股股东。",
  },
  {
    name: "QED Investors",
    kind: "风险投资，Series B 领投",
    players: [
      { name: "Aplaz, S.A. de C.V.", slug: "aplaz-s-a-de-c-v", note: "TechCrunch 2024-05-13 写 Series B 由 QED Investors 领投" },
      { name: "Stitch Money Proprietary Limited", slug: "stitch-money-proprietary-limited", note: "2025-04-15 公司博文写 Series B 由 QED Investors 领投" },
    ],
    note: "两家都只把 QED 写成领投，没有印出控股比例。",
  },
  {
    name: "Credit Saison",
    kind: "日本消费信贷公司，也出现在融资新闻里",
    players: [
      { name: "Julo Holdings Pte. Ltd.", slug: "julo-holdings-pte-ltd", note: "公司稿写 Series B 股权由 Credit Saison 参与" },
      { name: "PAGALEVE HOLDING FINANCEIRA LTDA.", slug: "pagaleve-holding-financeira-ltda", note: "2025-10-08 稿写 Series A2 进入股东" },
      { name: "ZIPPI LLC", slug: "zippi-llc", note: "2026 年进入的是 FIDC 债务，不是股权" },
    ],
    note: "JULO 和 Pagaleve 出现在股权新闻；Zippi 2026 年是债务。领投或参与方没有写成控股。Credit Saison 自己在东京上市，名册写未见支配股东。",
  },
  {
    name: "IFC",
    kind: "发展金融机构",
    players: [
      { name: "Branch International Inc.", slug: "branch-international", note: "IFC 2017 年披露写股权投资最高 300 万美元；2019 年 Series C 仍点名 IFC" },
      { name: "Klar Holdings Limited", slug: "klar-holdings-limited", note: "2025-06-25 公司稿把 IFC 写成既有股权投资人" },
    ],
    note: "M-KOPA 打开的披露里，IFC 出现在贷款安排，2022 年主要股东名单没有把 IFC 写成股东。Coppel 的 IFC 披露写的是家族持股后没有交易，没有把 IFC 写成股东。",
  },
  {
    name: "Peak XV Partners",
    kind: "领投机构投资人",
    players: [
      { name: "印闪科技", slug: "yinshan", note: "Kilde 档案写 Peak XV Partners 作为领投机构投资人 22.0%" },
      { name: "Yinshan Tech Group", slug: "yinshan-tech-group", note: "同一份 Kilde 档案：创始人 Rebecca Wang 约 59.9%，Peak XV 22.0%" },
    ],
    note: "两页写的是同一集团口径。Peak XV 没有被写成控股股东。",
  },
  {
    name: "SoftBank",
    kind: "股权投资人或领投方",
    players: [
      { name: "OPay Limited", slug: "opay-limited", note: "2026-10-23 Form F-1/A 主要股东表印出 Softbank Entities 6.6%" },
      { name: "领创集团", slug: "lingchuang", note: "Warburg Pincus 2021-09-23 写 Series D 由 SoftBank Vision Fund 2 和 Warburg Pincus 领投" },
    ],
    note: "OPay 印出了比例。领创只写成领投之一，没有写成控股。",
  },
  {
    name: "Tiger Global",
    kind: "Series A / Series B 领投",
    players: [
      { name: "Predictus SAS", slug: "predictus-sas", note: "TechCrunch 2021-07-01 写 Tiger Global 领投 FairMoney Series B 4,200 万美元" },
      { name: "ZIPPI LLC", slug: "zippi-llc", note: "Pipeline Valor 2022-06-08 写 Series A 1,600 万美元由 Tiger Global 领投" },
    ],
    note: "两家都没有把领投写成控股。",
  },
  {
    name: "Quona",
    kind: "融资参与方",
    players: [
      { name: "Klar Holdings Limited", slug: "klar-holdings-limited", note: "2025-06-25 公司稿把 Quona 写成既有投资人" },
      { name: "Julo Holdings Pte. Ltd.", slug: "julo-holdings-pte-ltd", note: "公司稿 Series B 点名 Quona" },
    ],
    note: "两家都没有印出 Quona 持股比例。",
  },
  {
    name: "PayPal Ventures",
    kind: "既有投资人",
    players: [
      { name: "InVenture Capital Corporation", slug: "inventure-capital-corporation", note: "2021-10-14 公司稿把 PayPal Ventures 写成既有投资人" },
      { name: "Stitch Money Proprietary Limited", slug: "stitch-money-proprietary-limited", note: "2025-04-15 公司博文把 PayPal Ventures 写成既有投资人" },
    ],
    note: "两家都没有写成控股股东。",
  },
  {
    name: "AEON Financial Service",
    kind: "上市公司控股股东",
    players: [
      { name: "AEON信贷财务（亚洲）", note: "AEON Financial Service 经全资子公司持股 56.86%；AEON日本被视为拥有 70.42%" },
      { name: "AEON Thana Sinsap", note: "AEON Financial Service 持股 35.12%；最终母公司 AEON Co." },
      { name: "AEON Credit Service (M)", note: "截至 2026-04-30 持股 61.50%；AEON Co. 被视为拥有 63.32%" },
    ],
    note: "三家都在上市公司名册。AEON Financial Service 自己也在东京上市，名册写 AEON Co. 持股 48.17%。",
  },
  {
    name: "三菱UFJ金融集团",
    kind: "银行集团，出现在多家上市公司实控人栏",
    players: [
      { name: "Acom", note: "截至 2026-03-31 表决权 40.18%" },
      { name: "JACCS", note: "其他关联公司，截至 2026-03-31 表决权 40.34%；三菱UFJ银行 40.18%" },
      { name: "Adira Finance", note: "Bank Danamon 持股 74.50%，MUFG Bank 持股 18.93%；最终控股股东三菱UFJ金融集团" },
      { name: "Tidlor Holdings", note: "Bank of Ayudhya 持股 46.51%；Bank of Ayudhya 为三菱UFJ银行合并子公司" },
    ],
    note: "玩家总览另有「三菱日联（MUFG）」一行，对应菲律宾和印尼 Home Credit。这些记录用来看同一银行集团出现在多家消费信贷公司。",
  },
];

export const FAMILY_OR_FOUNDER_CONTROL: ControlRow[] = [
  { player: "瓴岳科技", slug: "lingyue", holding: "周亚辉持有 66.70%，为第一大股东；刘永延持股 28.30%。报道写周亚辉是实际控制人", source: "中国经济网 2025-11-10 转载泰山财经" },
  { player: "Even", slug: "even", holding: "Tuan EVEN 持股 77.38%，Tuan PUTRA YURIS DWIKARYA 持股 22.62%。页面把 Even 写成最大股东", source: "Modal Nasional 官网 2023-10-23 公告" },
  { player: "Tn. Liu Yi", slug: "tn-liu-yi", holding: "Tn. Liu Yi 84.96%，Tn. Steven Adrianus 15.04%。Liu Yi 同时列为监事", source: "PT Teknologi Merlin Sejahtera 审计报表" },
  { player: "印闪科技", slug: "yinshan", holding: "创始人兼首席执行官 Rebecca Wang 约 59.9%。Peak XV 22.0% 没有写成控股", source: "Kilde 第三方档案" },
  { player: "Yinshan Tech Group", slug: "yinshan-tech-group", holding: "同一份 Kilde 档案：创始人 Rebecca Wang 约 59.9%", source: "Kilde 第三方档案" },
  { player: "Grupo Coppel", slug: "grupo-coppel", holding: "Coppel 家族持股 100%。家族成员各自比例这次没有打开", source: "Forbes；IFC 披露；El Financiero 2025-03-07" },
  { player: "PPF Group a.s.", slug: "home-credit-n-v", holding: "Home Credit 集团结构页写 PPF Group N.V. 股东是 Renáta Kellnerová 及其家族 100%。2025 年报另写 2025 年 10 月收购结果为 Renáta Kellnerová 66.67%，三个女儿各 11.11%", source: "Home Credit 集团结构页；PPF 2025 年报" },
  { player: "Kennedy Muthonge Mwongela", slug: "kennedy-muthonge-mwongela", holding: "Ceres Tech Limited 只有一名董事和唯一股东 Kennedy Muthonge Mwongela，没有印出比例", source: "Business Daily 2025-04-14" },
  { player: "Capfront Technologies", slug: "capfront-technologies", holding: "Itha Venkata Raghava Gowrinath 93.79%。招股书另写 Capfront 持有 Vaibhav Vyapaar 99.98%", source: "Vaibhav Vyapaar 招股书" },
  { player: "Muthoot Pappachan Group", slug: "muthoot-pappachan-group", holding: "发行前全面摊薄后发起人合计 91.24%。Thomas John Muthoot、Thomas George Muthoot、Thomas Muthoot 各 9.82%；三份家族信托各约 14.80%、14.68%、14.80%。没有单一自然人超过 50%", source: "SEBI 2026-08-12 DRHP" },
  { player: "Clever Holding Limited", slug: "clever-holding-limited", holding: "2026-10-12 稿写 Klivvr 是 Sawiris 家族所有的 Klivvr Holding Limited 的子公司。Clever Holding 和 Klivvr Holding 的自然人股东这次没有打开", source: "Arab Finance 2026-10-12" },
  { player: "BT Holding", slug: "bt-holding", holding: "零售公司 BTech 其余 66% 由 Khattab 家族的 BT Holding 持有。mylo / B.TECH Finance 自己的股东名册这次没有打开", source: "The National 2022-10-03" },
  { player: "Wakanda Network Limited", slug: "wakanda-network-limited", holding: "Capital FM 写 Wakanda 由 Robin Duan Wei 全资拥有。Companies House 重要控制人页另写 Wei Duan 持股超过 50% 但低于 75%，Peng Liu 超过 25% 但不超过 50%", source: "Capital FM 2021-12-14；Companies House" },
  { player: "Robocash PTE LTD", slug: "robocash-pte-ltd", holding: "台账写 Sedov Sergey 有效持股 97.50%，Valin Paul Jacques Thierry 有效持股 2.50%。打开的报表最终控制人一行数字残缺，不从这一行抄比例", source: "台账；摘要报表由这两位董事签署" },
  { player: "nurmuxamedov zakir gayratovich", slug: "nurmuxamedov-zakir-gayratovich", holding: "myorg 写 Neo Solution 的设立人持股 100%。iHamkor 写 Finsprint 的设立人同一人 100%", source: "myorg.uz；iHamkor" },
  { player: "FARES ELSAKA", slug: "fares-elsaka", holding: "重要控制人页写持股和表决权 75% 或以上，没有印出 100%", source: "英国公司登记 16843473" },
  { player: "OPay Limited", slug: "opay-limited", holding: "创始人 James Zhou 发行前受益持股 21.3%。主要股东表没有单一股东超过 50%", source: "Form F-1/A 2026-10-23" },
  { player: "信也科技", slug: "xinye", holding: "顾少丰，经 PPD Investment Limited 持有，截至 2026-03-31 投票权 66.4%", source: "上市公司名册" },
  { player: "乐信", holding: "肖文杰，截至 2026-02-28 投票权 74.82%", source: "上市公司名册" },
  { player: "小赢科技", holding: "唐越，截至 2026-03-31 投票权 93.60%", source: "上市公司名册" },
  { player: "嘉银", slug: "jiayin", holding: "严定贵，截至 2026-03-31 投票权约 91.5%", source: "上市公司名册" },
  { player: "宜人智科", holding: "截至 2026-03-31 宜信持股 82.0%。2026 年 6 月重组后，唐宁经宜信实益拥有约 82.0%", source: "上市公司名册" },
  { player: "维信金科", holding: "马廷雄，截至 2025-12-31 持股 50.68%", source: "上市公司名册" },
  { player: "Sea", holding: "李小冬，截至 2026-03-31 投票权约 57.6%", source: "上市公司名册" },
  { player: "Nu Holdings", holding: "创始股东兼首席执行官 David Vélez，持有 Class B 股 88.3%，投票权 74.3%；风险因素另写 74.4%", source: "上市公司名册" },
  { player: "Pagaya", holding: "未见单一实控人。创始人合计投票权约 61.1%", source: "上市公司名册" },
  { player: "Affirm", holding: "未见单一实控人。年报写创始人、董事长兼首席执行官 Max Levchin 持有大量投票权", source: "上市公司名册" },
  { player: "Dave", holding: "Jason Wilk，截至 2026-02-17 投票权约 52.7%", source: "上市公司名册" },
  { player: "K Cash集团", holding: "李氏家族经 Konew Group 持股 75.0%", source: "上市公司名册" },
  { player: "Srisawad", holding: "Kaewbootta 家族，截至 2025-10-08 合计 46.61%", source: "上市公司名册" },
  { player: "Banco BMG", holding: "控股集团，截至 2026-02-10 合计总股本 72.6%，含 BMG Participações，属 Guimarães 家族主体", source: "上市公司名册" },
  { player: "泉州汇鑫小额贷款", holding: "福建七匹狼集团持股 29.99%；周永伟控制七匹狼集团三分之一以上投票权", source: "上市公司名册" },
];

export const INDONESIA_8515: StructureRow[] = [
  { player: "Kredivo Group", slug: "fpl-capital-pte-ltd", majority: "FinAccel Pte. Ltd. 85%", minority: "PT Wanteg Selaras Alam 15%", source: "2022 可持续报告" },
  { player: "瓴岳科技", slug: "lingyue", majority: "Mitou Hongkong Limited 85%", minority: "Freddy Karyadi 15%", source: "Easycash 官网" },
  { player: "Asiasens Investment Holding Pte. Ltd.", slug: "asiasens-investment-holding-pte-ltd", majority: "Asiasens 85%", minority: "Neldy Lion Zaldy 15%", source: "2023 年 PT Sens 报表" },
  { player: "Finture Pte. Ltd.", slug: "finture-pte-ltd", majority: "Finture Pte Ltd 85%", minority: "Harry Fernandez T 15%", source: "Fortuna 2025 年报" },
  { player: "Kuai Kuai Belt And Road Holdings PTE. LTD", slug: "kuai-kuai-belt-and-road-holdings-pte-ltd", majority: "Kuai Kuai Belt And Road 85%", minority: "PT Budidjaja Integrasi Lawyerindo 15%", source: "2025-12-31 附注" },
  { player: "OPay Limited", slug: "opay-limited", majority: "Green Mobile Limited 85%", minority: "PT Teknologi Tropis Indonesia 15%", source: "KUFI 关于页" },
  { player: "Quark International Holdings PTE Ltd.", slug: "quark-international-holdings-pte-ltd", majority: "Quark 85%", minority: "PT Tahta Inti Prima 15%", source: "Bisnis 2022-10-07" },
  { player: "信飞科技", slug: "xinfei", majority: "XINFEI DIGITAL 85%", minority: "PT Solusi Perkasa Manajemen 15%", source: "KrediOne 关于页" },
  { player: "印闪科技", slug: "yinshan", majority: "Digital Technologies HK 85%", minority: "PT Info Tekno Selaras 15%", source: "2025 年审计报表" },
  { player: "Hadoop Fintech (Hong Kong) Limited", slug: "hadoop-fintech-hong-kong-limited", majority: "Hadoop Fintech (Hong Kong) 85%", minority: "PT Martin Inovasi Digital 15%", source: "KTA Kilat 关于页" },
  { player: "CIL", slug: "cil", majority: "Change International Leasing 85%", minority: "I Dewa Gde Suthapa 15%", source: "Klik Kami 关于页" },
  { player: "Sino Ronhui New Material Co., Limited", slug: "sino-ronhui-new-material-co-limited", majority: "Sino Ronhui 85%", minority: "PT Lucky Eight Success 15%", source: "Kontan 2026-02-10" },
  { player: "SMART BRIGHT TECHNOLOGY PTE. LTD.", slug: "smart-bright-technology-pte-ltd", majority: "SMART BRIGHT TECHNOLOGY 85%", minority: "KSP Maju Wijaya 15%", source: "KlikCair 公司页" },
];

export function shareholdersHash(): string {
  return "#/shareholders";
}

export function readShareholdersFromHash(hash = window.location.hash): boolean {
  return hash === "#/shareholders" || hash.startsWith("#/shareholders/");
}
