/**
 * 银行页：各玩家独立页已经写下的合作银行共性。
 * 开户行、托管行和还款通道单独标明。额度是当时宣布的，不能加总。
 */

export type BankPlayerRef = {
  name: string;
  slug?: string;
};

export type BankOverlapRow = {
  market: string;
  bank: string;
  players: BankPlayerRef[];
  note: string;
};

export type BankStructureRow = {
  market: string;
  pattern: string;
  examples: string;
};

export type BankRoleRow = {
  kind: string;
  examples: string;
};

export const BANK_NOTES = [
  "这一页只列各玩家独立页「融资方和当地银行」已经写下的机构。121 家有这一节，22 家 2026-12-23 只补了股东、还没有这一节。",
  "开户行、托管行、还款通道和放款到钱包，没有写成出资银行。额度是当时宣布的，不是当前在贷，不能加总。",
  "同一家银行在不同玩家那里角色可能不同。埃及大行有的是银团贷款人，有的是证券化托管，表里按原文分开写。",
];

export const INDONESIA_BANKS: BankOverlapRow[] = [
  {
    market: "印尼",
    bank: "PT Bank DBS Indonesia",
    players: [
      { name: "Kredivo Group", slug: "fpl-capital-pte-ltd" },
      { name: "瓴岳科技", slug: "lingyue" },
      { name: "印闪科技", slug: "yinshan" },
    ],
    note: "loan channeling。Kredivo 额度提到 IDR 3 trillion；Easycash 和 AdaPundi 没有印出额度。",
  },
  {
    market: "印尼",
    bank: "PT Bank Neo Commerce",
    players: [
      { name: "嘉银", slug: "jiayin" },
      { name: "信飞科技", slug: "xinfei" },
    ],
    note: "loan channeling，没有印出额度。Firestorm 把 BNC 写成托管和虚拟账户，不是出资。",
  },
  {
    market: "印尼",
    bank: "PT Super Bank Indonesia",
    players: [
      { name: "嘉银", slug: "jiayin" },
      { name: "信也科技", slug: "xinye" },
    ],
    note: "loan channeling。信也 2024-10-29 新闻稿印出 5,000 亿印尼盾。",
  },
  {
    market: "印尼",
    bank: "Bank Sahabat Sampoerna",
    players: [
      { name: "嘉银", slug: "jiayin" },
      { name: "信飞科技", slug: "xinfei" },
    ],
    note: "loan channeling，没有印出额度。Kredivo 与这家银行的是 Flexi Card，页面没有写成现金贷授信。",
  },
  {
    market: "印尼",
    bank: "PT Bank Ganesha",
    players: [
      { name: "瓴岳科技", slug: "lingyue" },
      { name: "信飞科技", slug: "xinfei" },
    ],
    note: "channeling，没有印出额度。",
  },
  {
    market: "印尼",
    bank: "Standard Chartered",
    players: [
      { name: "Kredivo Group", slug: "fpl-capital-pte-ltd" },
      { name: "领创集团", slug: "lingchuang" },
    ],
    note: "Kredivo 写成向用户提供 BNPL loans，没有金额。Kredit Pintar 稿写最高 7,000 万美元。",
  },
  {
    market: "印尼",
    bank: "BCA / BCA Digital",
    players: [
      { name: "Kredivo Group", slug: "fpl-capital-pte-ltd" },
      { name: "PT Dwi Cermat Indonesia", slug: "pt-dwi-cermat-indonesia" },
    ],
    note: "Kredivo 是 BCA Digital channeling，没有金额。Indodana 是 BCA 融资设施，2026-07-20 写成 Rp1,5 triliun。",
  },
  {
    market: "印尼",
    bank: "Bank Danamas",
    players: [
      { name: "Asiasens Investment Holding Pte. Ltd.", slug: "asiasens-investment-holding-pte-ltd" },
      { name: "Rico Rustombi", slug: "rico-rustombi" },
    ],
    note: "BPR channeling，没有印出额度。",
  },
];

export const OTHER_BANKS: BankOverlapRow[] = [
  {
    market: "菲律宾",
    bank: "Maya Bank",
    players: [
      { name: "InVenture Capital Corporation", slug: "inventure-capital-corporation" },
      { name: "信也科技", slug: "xinye" },
    ],
    note: "loan channeling。Tala 新闻稿 $48.5 million；信也新闻稿 27.5 亿比索。",
  },
  {
    market: "菲律宾",
    bank: "PBCOM",
    players: [
      { name: "Breeze Ventures Holding W.L.L.", slug: "breeze-ventures-holding-w-l-l" },
      { name: "Georg Steiger、Huyen Nguyen、Ritche Weekun", slug: "georg-steiger-huyen-nguyen-ritche-weekun" },
    ],
    note: "credit facility。Skyro Php200M；Billease 2026-11-12 写成 ₱500 million。",
  },
  {
    market: "墨西哥",
    bank: "BBVA Spark",
    players: [
      { name: "Aplaz, S.A. de C.V.", slug: "aplaz-s-a-de-c-v" },
      { name: "Baubap, S.A.P.I. de C.V.", slug: "y-combinator" },
      { name: "Kueski, S.A.P.I. de C.V., SOFOM, E.N.R.", slug: "stepstone-group" },
    ],
    note: "Aplazo 额度扩大到 5,000 万美元。Baubap 与 SixPoint 合计 400 百万比索。Kueski 访谈没有印出额度。",
  },
  {
    market: "巴西",
    bank: "BMP SCD",
    players: [
      { name: "PAGALEVE HOLDING FINANCEIRA LTDA.", slug: "pagaleve-holding-financeira-ltda" },
      { name: "ZIPPI LLC", slug: "zippi-llc" },
      { name: "Tilt Finance, Inc.", slug: "tilt-finance-inc" },
    ],
    note: "出具 CCB 或写成银行合作方。SuperSim 的 BMP 只出现在品牌内容。",
  },
  {
    market: "巴西",
    bank: "QI SCD",
    players: [
      { name: "Facio LLC", slug: "facio-llc" },
      { name: "PAGALEVE HOLDING FINANCEIRA LTDA.", slug: "pagaleve-holding-financeira-ltda" },
    ],
    note: "出具 CCB 的直接信贷公司，不是商业银行授信。",
  },
  {
    market: "巴西",
    bank: "Socinal",
    players: [
      { name: "GIBBOR PARTICIPACOES S.A.", slug: "gibbor-participacoes-s-a" },
      { name: "BRAFINTECH HOLDINGS, LLC", slug: "brafintech-holdings-llc" },
    ],
    note: "银行代理对应的信贷机构。",
  },
  {
    market: "巴西",
    bank: "Itaú",
    players: [
      { name: "Prosus N.V.", slug: "despegar-com-corp" },
      { name: "PAGALEVE HOLDING FINANCEIRA LTDA.", slug: "pagaleve-holding-financeira-ltda" },
      { name: "ZIPPI LLC", slug: "zippi-llc" },
    ],
    note: "Koin 是 FIDC 结构安排和分销。Pagaleve 和 Zippi 是 FIDC 出资或协调，不是同一口径的授信余额。",
  },
  {
    market: "印度",
    bank: "ICICI Bank",
    players: [
      { name: "Branch International Inc.", slug: "branch-international" },
      { name: "Afinit", slug: "afinit" },
    ],
    note: "评级工具表里的定期贷款。Capfront 招股书把 ICICI 写成开户行，不是贷款人。",
  },
  {
    market: "印度",
    bank: "Suryoday Small Finance Bank",
    players: [
      { name: "Branch International Inc.", slug: "branch-international" },
      { name: "Afinit", slug: "afinit" },
    ],
    note: "评级工具表里的定期贷款。",
  },
  {
    market: "埃及",
    bank: "National Bank of Egypt",
    players: [
      { name: "EFG Holding Company", slug: "efg-holding-company" },
      { name: "GB Corp (S.A.E.)", slug: "gb-corp-s-a-e" },
      { name: "Raya Holding Company for Financial Investments (S.A.E.)", slug: "raya-holding-company-for-financial-investments-s-a-e" },
    ],
    note: "Valu 最高 30 亿埃及镑短期融资。Drive 银团份额约 11.68 亿埃及镑。Aman 2021 年融资点名，2024 年证券化里是托管和承销。",
  },
  {
    market: "埃及",
    bank: "Commercial International Bank",
    players: [
      { name: "GB Corp (S.A.E.)", slug: "gb-corp-s-a-e" },
      { name: "MNT Investments B.V.", slug: "mnt-investments-b-v" },
      { name: "بنك مصر", slug: "banque-misr" },
    ],
    note: "Drive 是银团贷款人。Halan 和 Souhoola 是证券化承销或安排，稿子没有写成贷款余额。",
  },
  {
    market: "埃及",
    bank: "Arab African International Bank",
    players: [
      { name: "GB Corp (S.A.E.)", slug: "gb-corp-s-a-e" },
      { name: "EFG Holding Company", slug: "efg-holding-company" },
      { name: "Raya Holding Company for Financial Investments (S.A.E.)", slug: "raya-holding-company-for-financial-investments-s-a-e" },
      { name: "Clever Holding Limited", slug: "clever-holding-limited" },
    ],
    note: "Drive 是银团贷款人。其余几家打开的稿子是托管、认购或预付卡合作。",
  },
  {
    market: "非洲",
    bank: "Standard Bank / Stanbic",
    players: [
      { name: "M-KOPA Holdings Limited", slug: "m-kopa-holdings-limited" },
      { name: "Predictus SAS", slug: "predictus-sas" },
    ],
    note: "M-KOPA 是可持续挂钩债务和肯尼亚合作。FairMoney 年报写 Stanbic IBTC 透支额度 N5billion。OPay 打开的是拟投资和 IPO 承销，不是已生效额度。",
  },
];

export const BANK_STRUCTURE: BankStructureRow[] = [
  { market: "印尼", pattern: "多家平台共用同一批 channeling 银行", examples: "DBS、BNC、Superbank、BSS、Ganesha 反复出现。数字银行和中小银行比国有大行更常被点名。" },
  { market: "巴西", pattern: "平台做银行代理，SCD 出具 CCB，FIDC 接资产", examples: "BMP、QI、Socinal、Celcoin、UY3 反复出现。Itaú、Bradesco、BV 出现在基金份额或协调。" },
  { market: "埃及", pattern: "大行既做银团，也做证券化托管", examples: "NBE、CIB、AAIB 跨 Valu、Drive、Aman、Halan、Klivvr。角色要分开写。" },
  { market: "墨西哥", pattern: "打开到的银行额度集中在 BBVA Spark", examples: "Klar、Stori、DiDi 这次没有打开到点名的墨西哥当地银行贷款协议。Victory Park、Goldman 是私人信贷。" },
  { market: "菲律宾", pattern: "数字银行和商业银行都给 channeling 或授信", examples: "Maya、SeaBank、PBCOM、UnionBank、Security Bank、PNB、RCBC 被点名。额度多数是当时宣布的。" },
  { market: "印度", pattern: "银行定期贷款和小额金融银行，加上 NBFC 联合放贷", examples: "ICICI 和 Suryoday 跨 Branch、True Credits。True Balance 和 InstaMoney 的放贷伙伴多数是 NBFC。" },
  { market: "越南", pattern: "委托贷款或银行渠道介绍客户", examples: "Home Credit 与 Techcombank、Standard Chartered 做委托贷款。F88 与 CIMB、MB 做表外渠道。" },
];

export const BANK_NOT_FUNDING: BankRoleRow[] = [
  { kind: "开户行或往来银行", examples: "Aventus 的 Fidelity、Zenith、UBA；LendPlus 的 Capitec、FNB；Sun Finance 2021 年的 NCBA、Stanbic Kenya；AEON 马来西亚简介里的 11 家往来银行。" },
  { kind: "托管、虚拟账户、还款通道", examples: "Firestorm 的 OCBC NISP、BNI、BNC；BantuSaku 的 Permata、BNI；A money 的 Bangkok Bank、Krungthai；SMBC 泰国首页的还款银行。" },
  { kind: "放款到钱包或银行卡", examples: "M-PESA、GCash、Maya 钱包、Uzcard、Humo。这些是收款通道，页面没有写成资金方。" },
  { kind: "匿名或只写家数", examples: "OPay 招股书 Bank A 到 Bank D；信也年报 18 家机构资金方没有名单；BantuFazz 写 12 家机构出资方没有名字；MIDBank 写与 12 家银行合作没有点名。" },
  { kind: "母行或集团银行", examples: "ADIB Egypt、Banque Misr、Cooperative Bank of Oromia、Choice Bank、MSB、SCB、BanCoppel。资金首先来自集团自己。" },
];

export function banksHash(): string {
  return "#/banks";
}

export function readBanksFromHash(hash = window.location.hash): boolean {
  return hash === "#/banks" || hash.startsWith("#/banks/");
}
