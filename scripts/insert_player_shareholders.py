#!/usr/bin/env python3
"""Insert a 股东 section into unlisted player reports and add missing pages."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path("/Users/yalizhu/Documents/Dev/market-research/web/src/data")
REPORTS = ROOT / "player-reports"
INDEX = ROOT / "playerReportIndex.json"
DATA_REPORTS = Path("/Users/yalizhu/Documents/Dev/market-research/web/data/player-reports")
DATA_INDEX = DATA_REPORTS / "_index.json"

SECTIONS: dict[str, str] = {}


def S(name: str, body: str) -> None:
    SECTIONS[name] = body.strip() + "\n"


S(
    "InVenture Capital Corporation",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。领投没有写成控股的，单独标明。

这次打开的 Tala 投资人页和新闻稿，没有印出 InVenture Capital Corporation 的现行持股比例，也没有印出控股股东。公司仍按私营公司出现在自己的新闻页上。

2021-10-14 公司稿写 Series E 1.45 亿美元，由 Upstart 领投，Stellar Development Foundation 参与；新投资人 Kindred Ventures、J. Safra Group；既有投资人包括 IVP、Revolution Growth、Lowercase Capital、PayPal Ventures。稿子写累计融资超过 3.50 亿美元，并点名 RPS Ventures。这些是股权投资人，稿子没有写成控股股东。Paul Gu 和 Denelle Dixon 因此进入董事会。

2025-03-19 的 Neuberger Berman 1.50 亿美元是债务额度，不是股东。

出处：
- https://tala.co/investors/
- https://tala.co/tala-series-e/
- https://tala.co/press/tala-neuberger-berman-debt-facility/
""",
)

S(
    "Tilt Finance, Inc.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。领投没有写成控股的，单独标明。

这次打开的 Tilt / Empower 新闻稿，没有印出 Tilt Finance, Inc. 的现行持股比例。

已打开新闻点名的股权投资人包括 Sequoia Capital、Initialized Capital、Icon Ventures、Defy Ventures、Quiet Capital、Blisce，以及 David Vélez。2018 年种子轮由 Initialized 领投，Sequoia 参与。2022 年股权和债务由 Blisce 领投。这些名字出现在融资新闻里，稿子没有写成控股股东。

菲律宾 Cashalo：2018 年 Oriente 与 JG Summit 子公司 Express Holdings 合资，当时写三年投入 2 亿美元。Empower 2024-04-09 完成收购 Cashalo。fintech.ph 把 Tilt 写成 2024 年起的母公司，Oriente 和 JG Summit / Express 写成此前一方。

巴西 Blipay：Tilt 2026-07-01 新闻稿写完成收购。巴西登记转载页把 Blipay 的境外股东写成 PROJECT BLUEBIRD LLC。Pipeline Valor 写这次出售是 SRM Ventures 的退出；同一报道把 SRM 的 672 万美元写成债务。

出处：
- https://www.prnewswire.com/news-releases/empower-finance-rebrands-to-tilt-and-launches-tilt-credit-cards-to-accelerate-reliable-access-to-fair-credit-302522406.html
- https://www.prnewswire.com/news-releases/empower-signs-definitive-agreement-to-acquire-petal-and-completes-acquisition-of-cashalo-to-accelerate-access-to-fair-credit-for-underserved-consumers-302111296.html
- https://www.fintechfutures.com/m-a/tilt-acquires-blipay-brazil-expansion
- https://oriente.com/blog/jg-summit-and-oriente-commit-usd-200-million-to-unlock-financial-access-for-underbanked-filipinos/
""",
)

S(
    "Breeze Ventures Holding W.L.L.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。

Skyro 故事页写创始人是 Arsen Liametov 和 Nasim Aliev，资金来自私有资本、债务额度和海湾投资人的战略股权。海湾投资人没有点名。菲律宾两家持牌公司的现行持股比例这次没有打开。

Sterling Bank Asia 新闻写 Skyro backed by Breeze Ventures。页脚法律名称是 Breeze Ventures Holding W.L.L.，巴林。马来西亚主体是 AT Series Capital Sdn. Bhd.。

出处：
- https://www.skyro.ph/skyro-story
- https://www.sterlingbankasia.com/news/sterling-bank-asia-approves-php-370-million-credit-facility-skyro
""",
)

S(
    "Kredivo Group",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。领投没有写成控股的，单独标明。

印尼经营主体 PT Kredivo Finance Indonesia。2022 年可持续报告写 FinAccel Pte. Ltd. 持股 85%，PT Wanteg Selaras Alam 持股 15%。FinAccel Pte. Ltd. 后来与名册上的 FPL Capital Pte. Ltd. 是同一条控股线。2025 年可持续报告写已向 OJK 申请把控股股东改为 PT FinAccel Teknologi Indonesia，打开的报道没有写批准完成。

越南：TNGlobal 写 Kredivo Vietnam 由 FPL Capital Pte. Ltd. 持股 57.5%。其余股东这次没有打开。菲律宾持股比例没有打开。

关于页写 2015 年种子轮由 Jungle Ventures 领投；2023 年 3 月 Series D 约 2.70 亿美元，由 Mizuho 领投。公司稿还点名 Square Peg、Naver Financial、GMO Venture Partners、Openspace。关于页另写 Mirae Asset 和 Victory Park Capital。这些是股权或融资参与方，稿子没有把领投写成控股股东。

出处：
- https://kredivocorp.com/about/
- https://kredivo.com/docs/LaporanKeberlanjutan2022.pdf
- https://kredivocorp.com/2023/03/kredivo-holdings-the-leading-southeast-asian-digital-financial-services-platform-closes-us270m-series-d-equity-round/
""",
)

S(
    "KN Group",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。

关于页写 2014 年成立并获得早期投资，没有点名投资人。菲律宾 PeraSure 由 Sulit Lending Corporation 运营，打开的页面没有印出 Sulit 的股东。墨西哥 MexiCash 法律说明写运营方 IINCHOI, S.A.P.I. de C.V.，放贷方 OPTIMIZA FDP, S.A.P.I. de C.V.，没有印出 KN Group，也没有印出股东。

这次没有打开到 KN Group 的现行股东名册。

出处：
- 既有报告所记 KN Group 关于页与墨西哥法律说明
""",
)

S(
    "Aplaz, S.A. de C.V.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。领投没有写成控股的，单独标明。

这次没有打开到 Aplaz, S.A. de C.V. 的现行持股比例。

2021-11-15 PR Newswire 写 Series A 2,700 万美元，由 Oak HC/FT 领投，Kaszek、Picus 参与。TechCrunch 2024-05-13 写 Series B 4,500 万美元，由 QED Investors 领投，Volpe 新进，Oak、Kaszek、Picus 继续参与。领投不是控股。BusinessWire 原稿这次仍返回 403。

出处：
- https://www.prnewswire.com/news-releases/aplazo-secures-27-million-series-a-to-grow-omni-channel-bnpl-in-mexico-market-301424209.html
- https://techcrunch.com/2024/05/13/aplazo/
""",
)

S(
    "Stitch Money Proprietary Limited",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。领投没有写成控股的，单独标明。

这次没有打开到 Stitch 的现行持股比例。

2025-04-15 公司博文写 Series B 5,500 万美元，由 QED Investors 领投；同轮还有 Flourish Ventures、Norrsken22、Glynn Capital；既有投资人 Ribbit Capital、PayPal Ventures、Firstminute Capital；天使投资人 Trevor Noah。领投不是控股。

StartupNews 2026-12-03 写 Remgro 旗下 Invenfin 对 Stitch 做了战略投资，金额没有印出，并把 Invenfin 写成股东，同时点名 Ribbit、QED、Circle Ventures、Norrsken22。这篇没有印出持股比例。

出处：
- https://stitch.money/blog/stitch-announces-55-million-series-b-funding-round
- https://startupnews.africa/2026/12/03/remgro-invenfin-invests-in-stitch/
""",
)

S(
    "Robocash PTE LTD",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。

既有报告写摘要报表附注：截至 2024-12-31，Fingertip Lending Corp. 有效持股 100%，Una Moliya MFO LLC 有效持股 60%。Una Moliya 关于页写 60% UnaFinancial、40% Mikrokreditbank。其余 40% 的法律名称以关于页为准。

台账曾记 Sedov Sergey 有效持股 97.50%。2024 年商定程序报告的最终控制人一行打开文本残缺，不从这一行抄比例。RecordOwl 写新加坡公司登记有 3 名股东，没有印出名字。

出处：
- https://unamoliya.uz/ru/about
- 既有报告所记 2024 年摘要报表
""",
)

S(
    "瓴岳科技",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。

中国经济网 2025-11-10 转载泰山财经：瓴岳科技法定代表人、董事长及实际控制人为周亚辉。周亚辉持有瓴岳科技 66.70% 股份，为第一大股东；经理、董事刘永延持股 28.30%，为第二大股东。同一篇写 2015 年周亚辉以 3 亿元天使轮投资入股洋钱罐；2016 年和 2017 年昆仑万维将所持洋钱罐股份全部转让给周亚辉控股的 KFH 公司。

印尼主体 PT Indonesia Fintopia Technology 官网股东栏写：Mitou Hongkong Limited 持股 85%，Freddy Karyadi 持股 15%。菲律宾 Mabilis Cash Financing Corp. 的持股比例这次没有打开。

出处：
- http://finance.ce.cn/bank12/scroll/202511/t20251110_2570384.shtml
- https://easycash.id/about/us/company-team
""",
)

S(
    "AS Sun Finance Group",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的年报。

2025 年合并年报写母公司股东：AS ALPPES Capital 34.65%，SIA Sofi Investment 18.53%，AS EMK Ventures 11.55%，AS Obelo Capital 11.55%，SIA Nevia Finance 11.55%，其他股东 12.17%。关联方附注把主要最终受益股东写成 Aigars Kesenfelds。没有单一股东印出超过 50%。

同一年报写肯尼亚 Zenka Digital Limited 和 Pocco Digital Limited 截至 2025-12-31 持股 100.00%。

出处：
- https://nasdaqbaltic.com/market/upload/reports/sun/2025_ar_en_con.pdf
""",
)

S(
    "Fingular",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。

公司新闻写 Fingular 2021 年 10 月在新加坡成立，创始人 Maxim Chernushchenko，合作方是塞浦路斯投资人 Vadim Gurinov。新闻把 Gurinov 写成战略支持方，没有印出持股比例。

马来西亚运营主体 Kilde 页写成 Wawasan Cojaya Sdn. Bhd.。现行 SSM 持股比例这次没有打开。Silverstreak 和 Kilde 的额度是债务，不是股东。

出处：
- https://fingular.com/news/fingular-launches-integrated-consumer-financing-for-aha-pay-clients-via-tambadana
- https://www.kilde.sg/our-borrowers/wawasan
""",
)

S(
    "Prsshiv",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的商店页和登记摘录。

Google Play 上 Money Kash 的开发者写成 Prsshiv，关于开发者写成 DataFlash Limited，香港。crhk.guru 写 DataFlash Limited 商业登记号 78390798，2025-07-01 成立，没有显示股东姓名。

这次没有打开到股东。

出处：
- Google Play 开发者栏，既有报告已记
""",
)

S(
    "MINDSETTERS MAS'ULIYATI CHEKLANGAN JAMIYAT",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的登记摘录和产品页。名册玩家名带引号，这里按登记写法记录。

Paystep 说明页写平台运营方 "AINNOVATION" MCHJ，债权人 MFO "PRIME SARMOYA"。myorg 写 Prime Sarmoya 的唯一设立人是 "mindsetters" mchj，100%。iHamkor 写 Mindsetters 的设立人 PAK KONSTANTIN ANDREYEVICH 79.41%，BAXRAMOVA GULBAXOR BAXADIRXODJAYEVNA 20.59%。

Ainnovation 是另一家公司。myorg 写其唯一设立人 zubov dmitriy sergeyevich，100%。

出处：
- https://paystep.uz/information-sheet.html
- https://myorg.uz/en/company/uz/1444328
- https://ihamkor.uz/ru/subject/9a14e657f5a301626d9e5119c55ac2f2
""",
)

S(
    '"MINDSETTERS" MAS\'ULIYATI CHEKLANGAN JAMIYAT',
    SECTIONS["MINDSETTERS MAS'ULIYATI CHEKLANGAN JAMIYAT"],
)

S(
    "Alif Capital Holdings Limited",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的登记页、评级页和公司页。

英国公司登记号 12257549。Companies House 重要控制人页：Mr Khofiz Shakhidi，2025-12-19 通知，持股超过 25% 但不超过 50%，身份是 firm 成员。Jefferson Capital Holdings Limited 同日停止作为重要控制人；它从 2021-07-10 起曾持有超过 25% 但不超过 50%。Belphar Limited 2019-11-08 停止，此前持股 75% 以上。

iHamkor 写 ALIF CAPITAL HOLDINGS LIMITED 是乌兹别克斯坦 ALIF MOLIYA 的 100.00% 设立人。VIS 2026-09-10 把巴基斯坦 Alif Finance Private Limited 写成 ACHL 的全资子公司。巴基斯坦 99.99% 这一数字这次没有重新打开原附注。

公司沿革页写 2019 年 11 月 Khofiz Shakhidi 取得 25% 并任董事长；2020 年 2 月 CBH Bank 成为股东；2021 年 7 月 Jefferson Capital 投入 800 万美元股权和 5,000 万美元债务。这些是沿革，不是当前名册上的全部股东。

出处：
- https://find-and-update.company-information.service.gov.uk/company/12257549/persons-with-significant-control
- https://www.alif.holdings/
- https://vis.com.pk/Home/PressRelease?mRatingId=01113401001
""",
)

S(
    "Afinit",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的页面。两处数字冲突，并列保留。

Naver 非上市页写截至 2026-05-04：NH New Growth PE 51.84%，이철원 16.2%，장병규 9.7%，이영태 等 46 人 7.79%，이영진 等 50 人 5.22%。KIND 上市审查页把最大股东写成 이철원 13%。两处日期和口径不同，不收成一格。

2026-02-22 公司稿写 Series E 参与方：既有 구름인베스트먼트、코오롱인베스트먼트；新进 더블캐피탈、미래에셋벤처투자、스마일게이트、빅무브벤처、하나벤처투자。稿子没有印出领投，也没有印出投后比例。

既有报告写印度主体评级理由把母公司写成 wholly owned，没有另印百分比。

出处：
- https://ustock.naver.com/stock/497430
- https://kind.krx.co.kr/listinvstg/listinvstgcom.do?bizProcNo=20260128000276&method=searchListInvstgCorpDetail
""",
)

S(
    "Branch International Inc.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或监管页。领投没有写成控股的，单独标明。

这次打开的关于页有 Investors 标题，抽出正文没有列出投资人名字，也没有印出 Branch International Inc. 的现行持股比例。

IFC 2017 年披露点名联合创始人 Matthew Flannery、Daniel Jung、Random Bares，没有印出创始人比例，并写 IFC 股权投资最高 300 万美元；当时点名的投资人包括 Andreessen Horowitz、Formation 8、Khosla Impact Fund。

TechCrunch 2019-04-08 写 Series C 1.70 亿美元，由 Foundation Capital 和 Visa 领投；参与方 Andreessen Horowitz、Trinity Ventures、Formation 8、IFC、CreditEase、Victory Park、Greenspring、Foxhaven、B Capital。领投不是控股。

肯尼亚央行 2022 年报写 Branch International Limited of Mauritius 自 2022-01-01 起收购 Century MFB 84.89%。既有报告写印度主体是美国 Branch International Inc. 的全资子公司。

出处：
- https://www.branch.co/about-us
- https://disclosures.ifc.org/project-detail/SII/40402/branch
- https://techcrunch.com/2019/04/08/partnering-with-visa-emerging-market-lender-branch-international-raises-170-million/
- https://www.centralbank.go.ke/uploads/banking_sector_annual_reports/284521465_2022%20Annual%20Report.pdf
""",
)

S(
    "Capfront Technologies",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的年报和招股书。不同日期的比例并列保留。

Vaibhav Vyapaar 招股书写 Capfront 成员：Itha Venkata Raghava Gowrinath 93,792 股、93.79%；Akshay R. Shah 2,580 股、2.58%；M L Srinivasa Rao 3,628 股、3.63%。同一招股书写 Capfront 持有 Vaibhav Vyapaar 99.98%。

截至 2022-03-31 的 MGT-7 写发起人执行董事 46.99%，Gowrinath Venkata 97,420 股。这份表和招股书不是同一天，不收成一格。

出处：
- https://vaibhav-vyapaar.com/assets/PDF/ipo/VVL_Prospectus.pdf
- https://capfront.in/assets/PDF/Annual_Return_2021-22_V1.pdf
""",
)

S(
    "Finture Pte. Ltd.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或年报。领投没有写成控股的，单独标明。

SamaKita 关于页写股东是 Humuntal Rumapea 和 Finture Pte. Ltd.，没有印出比例。Fortuna 2025 年报写 2025-11-17 之后 Finture Pte Ltd 持股 85%，Harry Fernandez T 持股 15%。这是 Fortuna / SamaKita 主体，不是 Yup 印尼运营公司自己的名册。

Yup 2025-09-29 公司稿写 C-1 轮 3,200 万美元，支持方 Moore Strategic Ventures、Spice Expeditions、Platanus。FinTech Futures 写 2024 年 9 月 Series B 3,000 万美元由 MindWorks Capital 领投，并点名 XVC 领投此前 2,000 万美元，以及 SWC Global、Richen Pioneer、Antao Capital。领投不是控股。Finture / Yup 自身现行持股比例这次没有打开。

出处：
- https://www.samakita.co.id/about
- https://www.prnewswire.com/news-releases/yup-the-southeast-asia-nubank-raises-32-million-in-c-1-round-bringing-total-equity-funding-to-over-100-million-302569166.html
- https://www.fintechfutures.com/venture-capital-funding/digital-credit-platform-yup-raises-32m-in-push-for-profitability
""",
)

S(
    "Georg Steiger、Huyen Nguyen、Ritche Weekun",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻和公司稿。领投没有写成控股的，单独标明。

既有报告写公司新闻稿称 Georg Steiger、Huyen Nguyen、Ritche Weekun 继续主导经营并合计持有多数股权，没有印出各自比例。

BusinessWorld 2022 和 Asian Banking & Finance 2026 都写 First Digital Finance Corporation 是新加坡 Jin Chan Invest Pte. Ltd. 的全资子公司。现行菲律宾 GIS 持股比例这次没有打开。

TPG 2024-09-03 写 The Rise Fund 领投 Series C，Burda Principal Investments 参与。e27 写 Burda 曾领投 Series B。股权投资人不是控股股东。Helicap、Lendable、Saison 在新闻里是债务或额度。

出处：
- https://www.tpg.com/news/tpgs-the-rise-fund-leads-strategic-investment-in-billease/
- https://bworldonline.com/research/2022/05/31/451551/state-of-bnpls-in-the-country-a-qa-with-billease/
- https://asianbankingandfinance.net/retail-banking/exclusive/foreign-owners-scale-digital-credit-philippine-rural-banks
""",
)

S(
    "Klar Holdings Limited",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或审计附注。领投没有写成控股的，单独标明。

既有报告写截至 2025-12-31 经审计附注：直接控股股东 Clearscope Holdings, S.A.P.I. de C.V. 持股 75.13%，最终母公司 Klar Holdings Limited。这次没有重新打开那份附注。

2025-06-25 公司稿写一轮 1.90 亿美元，由 General Atlantic 领投；新进股权投资人 Grupo Santander、DEG、Grupo Televisa、Grupo Fórmula、Citius；既有 Prosus、IFC、Mouro、Quona。WTI 是债务。领投不是控股，稿子没有印出投后比例。

出处：
- https://www.klar.mx/press/klar-recauda-190-millones
- https://www.bloomberglinea.com/latinoamerica/mexico/klar-suma-a-santander-televisa-y-grupo-formula-como-inversionistas-en-ronda-de-us190-millones/
""",
)

S(
    "M-KOPA Holdings Limited",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的登记页和公司稿。

Companies House 重要控制人页写当前没有在册重要控制人，并声明没有可登记的人或法律实体。Nicholas Hughes 持股 75% 至 100% 的记录已于 2018-04-26 停止。

IFC 2022 年 11 月披露把主要股东写成 Generation Investment Management、British International Investment、Lightrock 和 Sumitomo，没有印出比例。Sumitomo 2023-05-15 写增资 3,650 万美元，没有印出比例。

Funding Spotter 转述截至 2026-07-30 的确认声明：股东 312 名，Sumitomo Corporation 4,740,521 股、20.2%。确认声明原 PDF 这次没有打开，这一比例只作为转述保留。

出处：
- https://find-and-update.company-information.service.gov.uk/company/10891868/persons-with-significant-control
- https://disclosures.ifc.org/project-detail/SII/45894/m-kopa-holdings-ltd
- https://www.sumitomocorp.com/en/europe/news/release/2023/group/16700
""",
)

S(
    "Powerup Latam Holdings, Inc.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的报表和新闻稿。领投没有写成控股的，单独标明。

Stori 2025 年 12 月报表附注写：自 2023-09-15 起，子公司由 Powerup Latam Holdings, Inc. 控股，持股 95.66%。2025-10-03 墨西哥监管允许 PowerUp Technology Inc. 把直接持股提高到 50.1%，Powerup Latam 可能降到 49.9%；附注写章程尚未改完。Powerup Latam Holdings 自己的股东这次没有打开。

2024-08-06 公司稿写股权 1.05 亿美元，由 Notable Capital 和 BAI 领投；同轮还有 ACE Redpoint、GIC、General Catalyst、Goodwater、Lightspeed、Tresalia。Goldman Sachs 和 Davidson Kempner 是债务。领投不是控股。

出处：
- https://www.storicard.com/files/stori-cuentamas/informacion-financiera/EEFF-Diciembre-2025.pdf?v=20260415
- https://www.prnewswire.com/news-releases/stori-the-mexican-unicorn-secures-us212-million-investment-to-advance-its-leadership-in-mexicos-financial-sector-302214928.html
""",
)

S(
    "Predictus SAS",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的年报和新闻。领投没有写成控股的，单独标明。

MyCredit Investments 2025 年报写 Predictus SAS 持股按报表印出为 100%，Laurin Hainy 持股印成 0%。Predictus SAS 自己的法国股东名册这次没有打开。创始人 Laurin Hainy、Matthieu Gendreau、Nicolas Berthozat 被新闻点名，没有印出比例。

TechCrunch 2021-07-01 写 Tiger Global 领投 Series B 4,200 万美元，DST Partners、Flourish Ventures、Newfund、Speedinvest 参与。BII 写自己是 FairMoney Series C 的 lead investor。领投不是控股。

出处：
- https://fmdqgroup.com/exchange/download/4565/corporate-disclosure/1092656/annual-report-for-the-year-ended-december-31-2025-3.pdf
- https://techcrunch.com/2021/07/01/tiger-global-leads-42m-series-b-in-nigerian-credit-led-neobank-fairmoney/
- https://www.bii.co.uk/en/our-impact/investment/predictus-sas-investment-01/
""",
)

S(
    "Vartis Platforms",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的公司摘录和融资新闻。领投没有写成控股的，单独标明。

Tofler 2026-10-16 更新页把 Bhavin Govindbhai Patel、Dipesh Karki、Rital Bhavin Patel 写成董事兼股东，没有印出比例。这是第三方摘录，不是 MCA 原页。

VCCircle 2021-12-07 写 LenDenClub Series A 1,000 万美元，由 Tuscan Ventures、Ohm Stock Brokers、Artha Venture Fund 共同领投，并点名 Kunal Shah 等天使。领投不是控股。

出处：
- https://www.tofler.in/vartis-platforms-private-limited/company/U74999MH2018PTC318128
- https://www.vccircle.com/lendenclub-raises-10-million-in-series-a-funding-from-tuscan-ventures-kunal-shah-others
""",
)

S(
    "Baubap, S.A.P.I. de C.V.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、YC 页和监管页。加速器没有写成控股。

这次没有打开到 Baubap 的现行持股比例。YC 公司页写批次 Summer 2021，创始人 Roberto Salcedo、Luis Villarreal，没有印出 YC 持股比例。

Bloomberg Línea 2022-11-24 点名投资人 Grupo Alfin、Y Combinator、Goodwater Capital、500 Startups、Harvard Management Company、Cathexis Ventures。Y Combinator 和 500 Startups 是加速器。Park Cities / Six Point 和后来的 BBVA Spark 是债务。

出处：
- https://www.ycombinator.com/companies/baubap
- https://www.bloomberglinea.com/2022/11/24/fintech-mexicana-baubap-obtiene-financiamiento-de-deuda-por-us20-millones/
""",
)

S(
    "ZIPPI LLC",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的登记转载和新闻。领投没有写成控股的，单独标明。

巴西登记转载页写运营公司 Zippi Soluções de Crédito Ltda. 的股东是 ZIPPI LLC，没有印出比例。ZIPPI LLC 自己的特拉华名册这次没有打开。

Pipeline Valor 2022-06-08 写 Series A 1,600 万美元，由 Tiger Global 领投；Y Combinator 是加速器；同轮还有 Globo Ventures、Volpe、Rainfall、Hummingbird、Mantis、MSA、Soma。2026 年 Credit Saison 进入的是 FIDC 债务，不是股权。

出处：
- https://cnpjaberto.com.br/cnpj/29934678000123
- https://pipelinevalor.globo.com/startups/noticia/zippi-fintech-do-credito-semanal-para-autonomos-capta-us-16-milhoes-e-atrai-tiger-global.ghtml
""",
)

S(
    "信飞科技",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的官网和新闻。

KrediOne 关于页写新加坡 XINFEI DIGITAL PTE. LTD. 持股 85%，PT Solusi Perkasa Manajemen 持股 15%。Bisnis 2025-05-27 写 Xinfei 持股 85%，并写这家公司由 360DigiTech Inc.（NASDAQ: QFIN）拥有。打开的奇富 2025 年 20-F 正文没有点名 Xinfei、KrediOne 或 360 Fintech Asia。两处原文并列，不把 20-F 没有印出的关系写成已核实控股。

出处：
- https://www.kredione.id/about
- https://finansial.bisnis.com/read/20250527/563/1880462/p2p-kredione-sudah-penuhi-ketentuan-ekuitas-minimum-rp125-miliar
""",
)

S(
    "印闪科技",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的官网、审计报表和第三方档案。

AdaPundi 关于页列出股东 Digital Technologies HK Limited 和 PT Info Tekno Selaras，没有印比例。Mintos 所载 2025 年审计报表写 Digital Technologies HK Limited 68,000 股、85%，PT Info Tekno Selaras 12,000 股、15%。

Kilde 档案写顶层持股主体 Digital Technologies Limited（BVI），创始人兼首席执行官 Rebecca Wang 约 59.9%，Peak XV Partners 作为领投机构投资人 22.0%。Peak XV 没有被写成控股股东。印闪科技这个中文名和香港公司是否同一法律主体，公司自己的集团主页这次没有打开。

出处：
- https://www.adapundi.com/about/
- https://assets.mintos.com/9C30E895-6C17-4534-FB66-3076F9DE7554.pdf
- https://www.kilde.sg/our-borrowers/yinshan
""",
)

S(
    "领创集团",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的官网和融资新闻。领投没有写成控股的，单独标明。

Kredit Pintar 关于页列出股东 Neuroncredit Pte. Ltd. 和 PT Karya Widura Utama，没有印出比例，并写 Neuroncredit 由开曼 Advance Intelligence Group Limited 控制。

Warburg Pincus 2021-09-23 写 Advance Intelligence Group Series D 超过 4 亿美元，由 SoftBank Vision Fund 2 和 Warburg Pincus 领投，并点名 Northstar、Vision Plus Capital、Gaorong Capital、EDBI。Tech in Asia 2023 写后续 8,000 万美元，其他投资人 Warburg Pincus、Northstar Group。领投不是控股。

出处：
- https://www.kreditpintar.com/en-us/about-us
- https://warburgpincus.com/2021/09/23/singapore-tech-startup-advance-intelligence-group-announces-usd400m-series-d-round-financing-led-by-softbank-vision-fund-2-warburg-pincus/
""",
)

S(
    "OPay Limited",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的招股文件和官网。

OPay Limited 2026-10-23 Form F-1/A 写发行前受益持股：James Zhou 21.3%，通过其全资持有的 AFintronic Limited 13.9% 和 Bright Holding Limited 7.4%。主要股东表还印出：Opay Technology Limited 10.1%，Bloom Haven Limited 9.1%，Opera Limited 8.6%，Softbank Entities 6.6%，SCC Entities 6.1%，IDG Entities 6.0%。Bloom Haven 持有的股份用于 2026 年股权激励信托。打开的主要股东表没有点名 Sequoia / HSG。

同一文件写 OPay Digital UK 持有 OPay Microfinance Bank Limited 99.99%，余下 1 股由 OPay Digital Services Pte. Ltd. 持有。印尼 RupiahCepat 主体 KUFI：F-1 写 OPay 通过合同安排并表，不等于直接持股。KUFI 关于页写 Green Mobile Limited 85%，PT Teknologi Tropis Indonesia 15%。

出处：
- https://www.sec.gov/Archives/edgar/data/2103076/000119312526430437/d56487df1a.htm
- https://www.rupiahcepat.co.id/about/index.html
""",
)

S(
    "PT Dwi Cermat Indonesia",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的关于页和既有台账。

既有报告写 2025-12-31 审计附注：PT Dwi Cermat Indonesia 349,650 股、99.90%；Andhy Koesnandar 350 股、0.10%。最终控股公司写成 PT Dwimuria Investama Andalan。Indodana 关于页列出 PT Artha Mandiri Investama 和 PT Dwi Cermat Indonesia，抽出正文没有把它们标成股东，也没有印比例。

Cermati 融资新闻点名的 MDI Ventures、Djarum / Central Capital Ventura 是集团融资投资人，没有写成 Indodana 运营公司的控股股东。

出处：
- https://www.indodanafintech.co.id/tentang-kami
- 既有报告所记 2025-12-31 审计附注
""",
)

S(
    "Kawan Lama",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻和官网。

Kontan 2020 年写 Danakini 是 Kawan Lama Group 的子公司，主体 PT Dana Kini Indonesia。Bisnis 2026-02-27 写股东将把全部股权卖给 Wetech Digital Technologeis 和 PT Tekno Bagi Bangsa，并写这两家将成为新的控股股东。Kontan 2026-03-06 写 OJK 称 Danakini 自 2025 年 10 月起因股权变更过渡停止运营。

当前名册应用是 BantuFazz。官网写运营主体 PT Kami Inovasi Fintek，没有印出股东。BantuFazz 的现行持股比例这次没有打开。

出处：
- https://finansial.bisnis.com/read/20260227/563/1956373/pinjol-danakini-milik-konglomerasi-azko-umumkan-dijual
- https://www.bantufazz.id/
""",
)

S(
    "PT Arthatama Nusa Sejahtera",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的官网。

Danaku 关于页写 PT Trust Teknologi Finansial 的股东：PT Arthatama Nusa Sejahtera 99.3%，PT Artha Nusa Sembada 0.7%。页面写 ANS Group 于 2019-11-18 取得 TTF 全部股权。

出处：
- https://danaku.id/tentang
""",
)

S(
    "Kuai Kuai Belt And Road Holdings PTE. LTD",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的审计报表。

既有报告写 2025-12-31 附注：Kuai Kuai Belt And Road Holdings PTE. LTD 85%，PT Budidjaja Integrasi Lawyerindo 15%。Mintos 所载报表与这一比例一致。2023 年本地股东曾写成 PT Lawyerindo Integrasi Jaspro 15%。

出处：
- https://assets.mintos.com/C59CF78E-E19E-B681-A4F5-E25B638FAA73.pdf
""",
)

S(
    "Yinshan Tech Group",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的审计报表和第三方档案。

Nexus Digital Technologies Limited 2025 年合并报表写子公司 Yinshan Lending Inc. 持股 100%。唯一董事写成 WANG Yige。最终控股公司写成 Dana Plus Limited（BVI）。

Kilde 档案写集团顶层 Digital Technologies Limited（BVI），Rebecca Wang 约 59.9%，Peak XV Partners 领投 22.0%。Peak XV 没有被写成控股股东。

出处：
- https://assets.mintos.com/BBFBC415-BDD0-0799-6ED6-CE50C9D2B0A2.pdf
- https://www.kilde.sg/our-borrowers/yinshan
""",
)

S(
    "Facio LLC",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的登记转载和新闻。领投没有写成控股的，单独标明。

巴西登记转载页写 Facio Holding Br LTDA 和 Facio Pagamentos LTDA 的股东是 FACIO LLC，没有印出比例。Facio LLC 自己的登记页写没有登记股东或管理人。

Brazil Journal 2020-11-18 写种子轮由 Monashees、Y Combinator、ONEVC 领投，天使投资人 Igor Marchesini、Gabriel Braga、Michael Seibel。Y Combinator 是加速器。关于页投资人栏目这次仍是空的。

出处：
- https://cnpjaberto.com.br/cnpj/31703183000135
- https://braziljournal.com/para-a-facio-o-cheque-especial-dos-bancoes-e-um-produto-jurassico
""",
)

S(
    "Kueski, S.A.P.I. de C.V., SOFOM, E.N.R.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的公司博客和新闻。领投没有写成控股的，单独标明。

这次没有打开到 Kueski 的现行持股比例。

2021-12-02 公司博客写 Series C 股权由 StepStone Group 领投，同轮点名 OnePrime Capital、Glisco Partners、Altos Ventures、Cometa、Richmond Global Ventures、Cathay Innovation、Rise Capital、Angel Ventures Mexico。Victory Park Capital 是债务领投。

FintechExpert 2025-06-12 写 Attom Capital 成为新股东，条款没有披露，并点名 Altos、StepStone、Victory Park、TelevisaUnivision、Cometa、CrunchFund、Core Ventures。领投和新股东都没有被写成控股。

出处：
- https://www.kueski.com/blog/kueski-closes-200million-in-financing
- https://www.fintechexpert.mx/p/attom-capital-se-incorpora-como-nuevo
""",
)

S(
    "PAGALEVE HOLDING FINANCEIRA LTDA.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的央行转载、登记页和融资稿。领投没有写成控股的，单独标明。

央行 Comunicado 44.932 的转载写直接控股 Pagaleve Holding Financeira Ltda.，最终控制人 Henrique Eduardo Martins Weaver、Sergio Kulikovsky、Michael Stephen Greer。登记转载页写控股公司股东是境外 P4 HOLDINGS PTY LTD，没有印出比例。

Sun Hung Kai 2025-10-08 稿写 Series A2 由 OIF Ventures 领投、Sun Hung Kai & Co 共同领投，并写 Credit Saison、Endeavor Catalyst 进入；当时股东还包括 Salesforce Ventures、BB Ventures、Founder Collective。领投不是控股。

出处：
- https://okai.com.br/banco-central/documentos/2026-03-19/comunicado-n-44-932
- https://shkco.com/pdf/Pagaleve_raises_USD_30_million_v1_en.pdf
""",
)

S(
    "BRAFINTECH HOLDINGS, LLC",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的登记转载和新闻稿。领投没有写成控股的，单独标明。

登记转载页写 SuperSim 运营公司的境外股东是 BRAFINTECH HOLDINGS, LLC，没有印出比例。BRAFINTECH HOLDINGS, LLC 自己的登记页写没有登记股东。

PRWeb 写 Series A 由 IDC Ventures 领投。2020 年稿点名投资人 Al Goldstein、Bruno Balduccini、Distrito Ventures。领投不是控股。

出处：
- https://juridicoonline.com.br/empresa/33030944000160-supersim-analise-de-dados-e-correspondente-bancario-ltda
- https://www.prweb.com/releases/brazilian-credit-fintech-supersim-closes-series-a-financing-813666175.html
""",
)

S(
    "GIBBOR PARTICIPACOES S.A.",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的登记转载和新闻。冲突数字并列保留。

登记转载页写 Jeitto 的股东是 GIBBOR PARTICIPACOES S.A.，没有印出比例。Gibbor 自己的登记页列出董事和监事，没有印出持股比例。

Brazil Journal 2021-12-23 写 Banco Master 买下 Jeitto 50%。Valor 2025-02-11 写 Master 2019 年取得少数股权。两处原文并列。Rise Ventures、Accion Venture Lab 出现在融资新闻里，没有印出当前比例。

出处：
- https://cnpjcheck.com.br/empresa/jeitto-solucoes-digitais-ltda-20937849000101
- https://braziljournal.com/no-master-um-outsider-comeca-a-fazer-barulho
- https://valor.globo.com/financas/noticia/2025/02/11/jeitto-anuncia-aquisicao-da-pilla-e-entra-no-consignado-privado.ghtml
""",
)

S(
    "Grupo Coppel",
    """
## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻和开发金融披露。

Forbes 页面写 Coppel 家族持股 100%。IFC 披露写公司虽在墨西哥交易所挂牌，但因股东只有 Coppel 家族而没有交易。El Financiero 2025-03-07 写 Agustín Coppel 表示没有上市兴趣，并希望保持私营。家族成员各自比例这次没有打开。

出处：
- https://www.forbes.com/profile/agustin-coppel-luken/
- https://disclosures.ifc.org/project-detail/SPI/10809/coppel-s-a-de-c-v
- https://www.elfinanciero.com.mx/bloomberg-businessweek/2025/03/07/una-charla-con-agustin-coppel-luken/
""",
)

# Remaining shorter sections for players whose reports already have some holder facts,
# plus gaps that research could not fill.
SHORT = {
    "Kennedy Muthonge Mwongela": "Business Daily 2025-04-14 写 Ceres Tech Limited 只有一名董事和唯一股东 Kennedy Muthonge Mwongela，没有印出比例。出处：https://www.businessdailyafrica.com/bd/economy/digital-lenders-risk-cbk-purge-on-rising-breaches-6076988",
    "Wakanda Network Limited": "肯尼亚央行 2021 年报写 Wakanda Network Limited 自 2021-10-22 起持有 Choice MFB 85%。Companies House 重要控制人页：Wei Duan 持股超过 50% 但低于 75%，Peng Liu 超过 25% 但不超过 50%，通知日 2025-07-28。Choice 其余 15% 这次没有打开。出处：https://www.centralbank.go.ke/uploads/banking_sector_annual_reports/1033515790_2021%20Annual%20Report.pdf ；https://find-and-update.company-information.service.gov.uk/company/12483433/persons-with-significant-control",
    "Asiasens Investment Holding Pte. Ltd.": "既有报告写巴基斯坦经审计附注：Asiasens Investment Holding Pte. Ltd. 持股 99.9997%。印尼 2023 年 PT Sens 报表写 Asiasens Investment Holding Company Pte Ltd 85%，Neldy Lion Zaldy 15%。Asiasens 自身现行股东名册这次没有打开。",
    "Quark International Holdings PTE Ltd.": "Bisnis 2022-10-07 写收购后 PT Quark International Indonesia 持股 85%，PT Tahta Inti Prima 15%。Quark 关于页写股权结构归到 Jiaozi Pte. Ltd.，没有印出现行比例。巴基斯坦 PaisaGhur 股东这次没有打开。出处：https://finansial.bisnis.com/read/20221007/563/1585320/pinjol-kredinesia-dicaplok-quark-international-kuasai-85-persen-saham ；https://quarksg.com/about.html",
    "Rico Rustombi": "RpDana 关于页写股东 Rico Rustombi、Shelby Januar Reoli、Aloysius Nathan，都没有比例。Rico Rustombi 写成创始人、监事会主席兼股东。出处：https://www.rpdana.co.id/tentang-kami/",
    "Jun Zhang": "PinjamDuit 关于页列出董事 Hendri、Jun Zhang 和监事 Bayu Priguna，没有印出股东。既有报告写关于页曾把 Jun Zhang 写成主要股东、Hendri 写成股东。这次打开的关于页正文没有印出股东栏。出处：https://www.pinjamduit.co.id/about",
    "Ooi Chuan Hock": "BantuSaku 关于页列出董事 Arnoldyth Rodes Medo、Hui Wang 和监事 Alan Yazid Ali，没有印出股东，也没有出现 Ooi Chuan Hock。这次没有打开到股东。出处：https://bantusaku.id/about",
    "Lighting Pioneer Technology (SMC-Private) Limited": "既有报告写母公司 Lighting Pioneer Technology (SMC-Private) Limited 持有 99.99%。Gold Lion 官网列出董事和高管，没有印出比例。Lighting Pioneer 自己的股东这次没有打开。",
    "Aventus Capital Nigeria Limited": "CashXpress 2025 年经审计报表写 Aventus Capital Nigeria Limited 持有 19,999,999 / 20,000,000 股，Temitope Adetunji 持有 1 股。董事报告写控股公司持股 99%。Aventus 自己的股东这次没有打开。出处：https://peerberry-prod-wp-storage.storage.googleapis.com/CashX-NG-Financial-Statements-2025.pdf",
    "UAB \"DN Invest\" LLC": "LendPlus 2024 年审计报表写股东 UAD DN Invest LLC，Holding 100%。立陶宛登记摘录写 UAB DN Invest 有 1 名参与人，没有公布姓名。出处：https://peerberry-prod-wp-storage.storage.googleapis.com/Lend-Plus-ZA-Financial-Statements-2024.pdf",
    "FeverTree Finance": "CBN 2023-08-30 写 2023 年 7 月 Payflex 被 FeverTree Finance 收购。Zip 2023 年报写出售已于 2023-06-30 完成。FeverTree 自己的持股比例这次没有打开。",
    "MNT Investments B.V.": "既有报告写 2026-10-20 披露表：MNT Investments B.V. 持股 78.476667%，同一表另印 28.17%，两数并列。本仓库既有整理写 2026-12-16 新闻：增资后持股升至 80.47%。MNT-Halan 已在埃及交易所披露。",
    "BT Holding": "The National 2022-10-03 写沙特公共投资基金全资子公司 Saudi Egyptian Investment Company 购入零售公司 BTech 34%，其余 66% 由 Khattab 家族的 BT Holding 持有。这是零售公司口径。mylo / B.TECH Finance 自己的股东名册这次没有打开。出处：https://www.thenationalnews.com/business/2022/10/03/pif-owned-saudi-egyptian-investment-company-acquires-34-stake-in-egypts-btech/",
    "Clever Holding Limited": "Arab Finance 2025-05-13 写 Orascom Financial Holding 把 Clever for Electronics 98.99% 卖给 Klivvr Holding Limited。2026-10-12 稿写 Klivvr 是 Sawiris 家族所有的 Klivvr Holding Limited 的子公司。Clever Holding 和 Klivvr Holding 的自然人股东这次没有打开。",
    "Công ty Cổ phần Đầu tư F88": "Vietstock 写截至 2025-12-31 的大股东：Skydom PTE.LTD 30.55%，Phùng Anh Tuấn 12.04%，Ngô Quang Hưng 10.87%，Bronze Blade Limited 9.50%，Asia Investment Company S.À.R.L 8.25%，Winter Flame PTE.LTD 5.50%。页面显示股份在 UPCoM 交易。没有单一股东超过 50%。出处：https://finance.vietstock.vn/F88/co-dong-lon.htm",
    "PPF Group a.s.": "Home Credit 集团结构页写 PPF Group N.V. 股东是 Renáta Kellnerová 及其家族 100%，并通过 PPF Financial Holdings 持有 Home Credit Group 100%。PPF 2025 年报写 Home Credit Vietnam 有效持股 100.00%。同一年报写 2025 年 10 月收购结果为 Renáta Kellnerová 66.67%，三个女儿各 11.11%。出处：https://www.homecredit.net/corporate-structure/",
    "Oromia Agricultural Cooperatives Farmers Federation": "招股书截至 2025-06-30 写该联合会持股 4.44%，并写没有任何人或实体直接或间接持有 5% 或以上。这是整家银行，不是 Michu 单独股东。Kifiya 的 30% 是利润分成，不是股权。",
    "TECHNO FUTURE TRADE MAS'ULIYATI CHEKLANGAN JAMIYAT": "iHamkor 写 Techno Future Trade 的唯一设立人是 MAKESENSE MCHJ XK，100%。Makesense 的唯一设立人是 NASIYA SPV 2 LTD，100%。Makesense 2024 年 IFRS 写该公司属于 Uzum Nasiya 集团。",
    '"TECHNO FUTURE TRADE" MAS\'ULIYATI CHEKLANGAN JAMIYAT': "iHamkor 写 Techno Future Trade 的唯一设立人是 MAKESENSE MCHJ XK，100%。Makesense 的唯一设立人是 NASIYA SPV 2 LTD，100%。Makesense 2024 年 IFRS 写该公司属于 Uzum Nasiya 集团。出处：https://ihamkor.uz/ru/subject/94cdc96b2d835b0bf74db8c1132cdcee",
    "nurmuxamedov zakir gayratovich": "myorg 写 Neo Solution 的设立人 nurmuxamedov zakir gayratovich 持股 100%。iHamkor 写 Finsprint 的设立人同一人 100%。打开的 Variant Retail Finance 和 Techrise IT 设立人不是他。商店应用和这两家公司的对应关系仍按既有报告保留。",
    "Ain-Ivar Tupp": "爱沙尼亚商业登记写 AR Reklaam OÜ 股东 Ain-Ivar Tupp 持股 100.00%，自 2023-09-01。这是商店开发者公司，不是已打开的乌兹别克斯坦放贷主体名册。出处：https://ariregister.rik.ee/eng/company/10942648",
    "Space Crew Asia": "Hiredly 写 Constance Infinity Sdn Bhd 由新加坡母公司 Space Crew Asia Pte Ltd 支持，没有印出比例。AmanahKredit 官网没有写这家母公司。现行 SSM 名册这次没有打开。",
    "Puncak Semangat": "MYDATA 关于页写 We're part of Puncak Semangat，没有印出比例。The Edge 旧文写 Puncak Semangat Sdn Bhd 由 Syed Mokhtar Al-Bukhary 拥有，是 Al Bukhary Group 全资公司。MYDATA 现行股东这次没有打开。",
    "Go Yoong Chang、Kee Wee Chong": "2019-06-18 资料备忘录写当时 Go Yoong Chang 直接持股 25%，Kee Wee Chong 直接持股 25%。现行名册这次没有打开。",
    "Matīss Ansviesulis、Dāvis Barons": "Esketit 2026-04-24 写 Nimbura 由 Esketit 联合创始人 Matīss Ansviesulis 和 Dāvis Barons 创立，没有印出持股比例。现行 SSM 名册这次没有打开。",
    "Adeniran Adekunle Oluwatoyosi": "既有报告写登记镜像把此人写成重要控制人、持股 100%。CAC 公开页这次没有印出股东。B2BHint 检索摘录写 Share 100%，原页返回 403，不升级成已核实控股。",
    "Saliu Alimot Omobolanle": "既有报告写登记镜像把此人写成股东。CAC 公开页没有印出股东姓名。B2BHint 检索摘录写 Share 100%，原页返回 403。",
    "FEAT FACTORY LTD": "Companies House 写 FEAT FACTORY LTD 重要控制人 Andrew Link 持股 75% 以上。隐私政策把数据控制者写成 Naija Kudi Vertex Ltd。尼日利亚运营公司股东这次没有打开。",
    "FARES ELSAKA": "Companies House 写 ELCOOKIES LTD 重要控制人 Fares Elsaka 持股 75% 以上。坦桑尼亚运营公司股东这次没有打开。",
    "Sushanth Sugumaran": "Companies House 写 SUNDRANY CAR SALES LIMITED 重要控制人 Sushanth Sugumaran 持股 75% 以上。该公司已于 2026-12-08 解散。",
    "Eugene Erwin": "第三方摘录写 Desert Aberdeen Properties LLC 的成员是 Eugene Erwin，没有印出比例。这不是亚利桑那登记机关原页。",
    "GB-IX Growth Fund Investment Limited Partnership": "Global Brain 2024-06-10 写通过该基金投资 Rise，没有印出比例，也没有写成控股。Clairmont / Lucid 的股东这次没有打开。没有打开的页面把 GB-IX 写成 كليرمونت 的股东。",
    "ธิดารัตน์ ธนภานนท์": "Isranews 2018-04-12 转述截至 2017-04-30 的登记：ธิดารัตน์ ธนภานนท์ 51%，ไล เทียน หลง 44.5%，คิม มิงไล 3%，ชูน ฟง โลว 1.5%。这是旧名单。现行股东这次没有打开。",
    "إجيبشان جلف القابضة للاستثمارات المالية": "EGBANK 截至 2026-06-30 的报表写银行持有 Egyptian Gulf Holding 99.997%。同一合并范围写 Shahri for Consumer Finance 81.29%。2020 年 Wamda 只写种子轮来自 EGBANK 投资部门，没有印比例。",
    "Grupo Empresarial F.Cube, S.A. de C.V.": "SIPRES 列出 F.Cube 的唯一管理人 Adrián Rolando Montes López，没有印出股东。Pla Pla 商店页写运营方 Madaeli, S.A. de C.V.。两家公司的股东这次都没有打开。",
    "DAVID SADAN DAMASCENO VIANA": "登记转载页写 DAVID SADAN DAMASCENO VIANA 是 Rocket Media Tecnologia S.A. 的董事，不是印出的股东。这次没有打开到股东。",
    "Jovelyn Barrina": "Dun & Bradstreet 把 Jovelyn Barrina 写成 Key Principal，没有印出持股比例。GIS 这次没有打开。",
    "Hussain Alnezir": "Forbes 中东写其为 Dar Afia Hospital 主席和多数股东，没有印出比例。现行登记名册这次没有打开。",
    "Erim Eroglu": "商店开发者栏是 Erim Eroglu。关于开发者另写 Le Thi Nhan。税务登记摘录写 VINA MONEE 法定代表人 Trần Văn Hạnh。三处都不是印出的股东名册。",
    "NUR HASAN ARIFIEN": "商店开发者栏是这个人名。这次没有打开到越南运营公司或股东。",
    "Tomi Al Azim": "商店关于开发者写成 Tomi Al Azim。这次没有打开到乌兹别克斯坦运营公司或股东。",
    "thomaasT": "商店开发者账户名是 thomaasT，关于开发者写成 THOMAS TAKA AND COMPANY LIMITED。这次没有打开到股东。",
    "nursema": "商店开发者显示名是 nursema。这次没有打开到法律姓名或股东。",
    "WILLIAM J JONES": "商店开发者栏出现 WILLIAM J JONES 和 Redwan Hossain。这次没有打开到股东。",
    "KENNETH KIPNGETICH NGENO": "商店开发者栏是这个人名。这次没有打开到股东。",
    "MD. Abdullah Al Shahariar Kabir": "商店开发者栏是这个人名，关于开发者另写 Ghulam Mustafa。这次没有打开到股东。",
    "Aida Sari": "商店开发者栏是 Aida Sari。央行数字信贷名单上的运营主体是 Payablu Credit Limited。这次没有打开到股东。",
    "鄧栢濠": "商店关于开发者写成鄧栢濠。Magnet Lending 主页没有印出股东。这次没有打开到股东。",
    "Asiasens Investment Holding Company Pte. Ltd.": "既有报告写 2023-12-31 审计附注：Asiasens Investment Holding Company Pte Ltd 85%，Neldy Lion Zaldy 15%。2025 年报表抽出正文没有股东名单。",
}

for name, text in SHORT.items():
    if name not in SECTIONS:
        S(name, f"## 股东\n\n股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。\n\n{text}\n")

NEW_PAGES = [
    {
        "name": "Mocasa Holding Ltd",
        "slug": "mocasa-holding-ltd",
        "file": "2026-12-23-mocasa-holding-ltd.md",
        "app": "菲律宾 Mocasa: Pay Later & Quick Loan，信贷名次 21",
        "body": "Income 页写 Mocasa Holding Ltd（香港）向 Philippine Cashtrout Lending Corporation 提供业务贷款，并写有母公司担保，没有点名母公司。2022 年融资稿写募集数千万美元，没有点名投资人。这次没有打开到股东。",
        "urls": [
            "https://getincome.com/loan-originators/mocasa/",
            "https://en.prnasia.com/releases/apac/innovative-mobile-payment-provider-mocasa-received-tens-of-millions-of-us-dollars-of-fundraising-375774.shtml",
        ],
    },
    {
        "name": "YENEPOYA MOHAMMED FARHAD",
        "slug": "yenepoya-mohammed-farhad",
        "file": "2026-12-23-yenepoya-mohammed-farhad.md",
        "app": "坦桑尼亚 Pesa Rahisi - Fast Cash Loans，信贷名次 21",
        "body": "Pesa Rahisi 官网和商店页写运营方 FOOTIE SPORTS VENTURES LLP。ZaubaCorp 列出合伙人 YENEPOYA MOHAMMED FARHAD、YENEPOYA MOIDEEN RIZWAN、FATHIMATHUL ZUHRA、LEFEER MUHAMED MARAKKARACKAYIL、HANIF MOHAMMED MARAKKARACKAYIL，没有印出比例。Farhad 是具名合伙人，页面没有写成唯一控制人。",
        "urls": [
            "https://pesarahisi.com/",
            "https://www.zaubacorp.com/FOOTIE-SPORTS-VENTURES-LLP-AAG-0988",
        ],
    },
    {
        "name": "Hadoop Fintech (Hong Kong) Limited",
        "slug": "hadoop-fintech-hong-kong-limited",
        "file": "2026-12-23-hadoop-fintech-hong-kong-limited.md",
        "app": "印度尼西亚 KTA KILAT - Pinjaman Online，信贷名次 23",
        "body": "KTA Kilat 关于页写 Hadoop Fintech (Hong Kong) Limited 持有 PT Pendanaan Teknologi Nusa 85% 多数股权，PT Martin Inovasi Digital 持股 15%。",
        "urls": ["https://www.pendanaan.com/about-us"],
    },
    {
        "name": "Even",
        "slug": "even",
        "file": "2026-12-23-even.md",
        "app": "印度尼西亚 Modal Nasional-Pinjaman Daring，信贷名次 24",
        "body": "Modal Nasional 关于页公告写，2023-10-23 股东决定后，Tuan EVEN 持股 77.38%，Tuan PUTRA YURIS DWIKARYA 持股 22.62%。页面把 Even 写成最大股东。",
        "urls": ["https://modalnasional.co.id/about-us"],
    },
    {
        "name": "Santo Venture Capital",
        "slug": "santo-venture-capital",
        "file": "2026-12-23-santo-venture-capital.md",
        "app": "泰国 SiamDL สินเชื่อส่วนบุคคล，信贷名次 24",
        "body": "公司 2026-04-30 稿写 Series A 股权 780 万美元。新资金只写成一家德国基金管理人、两家德国家族办公室和一家香港投资机构，没有点名。Ruth Mörkved 代表股东 Santo Venture Capital 和 Cloudberry Ventures 发言。稿子没有印出比例，也没有把这两家写成控股或领投。",
        "urls": ["https://www.einpresswire.com/article/909214080/thai-fintech-siam-digital-lending-raises-usd-7-8-million-in-series-a-funding-to-accelerate-ai-lending-in-thailand"],
    },
    {
        "name": "ELISABETH HELENE DIOUF",
        "slug": "elisabeth-helene-diouf",
        "file": "2026-12-23-elisabeth-helene-diouf.md",
        "app": "马来西亚 Pinjaman-Kilat，信贷名次 25",
        "body": "这次没有打开到马来西亚运营公司或股东。打开的英国公司 Energies SS Ltd 把她写成重要控制人，那家公司不是这款马来西亚应用。",
        "urls": [],
    },
    {
        "name": "CHEN CHENGZHAO",
        "slug": "chen-chengzhao",
        "file": "2026-12-23-chen-chengzhao.md",
        "app": "肯尼亚 RocketPesa - Easy Cash Loan，信贷名次 26",
        "body": "当前商店页写开发者 Natal Tech Company Limited，关于开发者写成 CHEN CHENGZHAO。Natal Tech 的股东这次没有打开。2025 年 Business Daily 把旧的 Rocketpesa 商号写到 Ceres Tech / Kennedy Muthonge Mwongela，和当前商店开发者不是同一条记录。",
        "urls": ["https://www.rocketpesa.com/privacy/"],
    },
    {
        "name": "Tn. Liu Yi",
        "slug": "tn-liu-yi",
        "file": "2026-12-23-tn-liu-yi.md",
        "app": "印度尼西亚 UKU - Pinjaman Dana Digital，信贷名次 26",
        "body": "台账和打开的审计报表写 PT Teknologi Merlin Sejahtera 股东：Tn. Liu Yi 50,125 股、84.96%；Tn. Steven Adrianus 8,875 股、15.04%。Liu Yi 同时列为监事。",
        "urls": ["https://yajiada-oss.oss-ap-southeast-5.aliyuncs.com/product/202606/19-06-2026/a5eb6ba5-b772-4159-b745-f41e07e8a719.pdf"],
    },
    {
        "name": "Hui Yik Seong、Lim Soon Tak",
        "slug": "hui-yik-seong-lim-soon-tak",
        "file": "2026-12-23-hui-yik-seong-lim-soon-tak.md",
        "app": "马来西亚 Lenda Pay by Direct Lending，信贷名次 28",
        "body": "Lenda 页写产品由 Direct Lending Sdn. Bhd. 提供。Hui Yik Seong 和 Lim Soon Tak 出现在创始人介绍里，不是打开的股东名册。现行 SSM 持股比例这次没有打开。",
        "urls": [],
    },
    {
        "name": "Julo Holdings Pte. Ltd.",
        "slug": "julo-holdings-pte-ltd",
        "file": "2026-12-23-julo-holdings-pte-ltd.md",
        "app": "印度尼西亚 JULO: Pinjaman & Kredit Online，信贷名次 29",
        "body": "Bisnis 2023-01-19 引 Berita Negara：PT Julo Teknologi Perdana 持有 PT Julo Teknologi Finansial 52.63% A 系列，JULO Holdings Pte. Ltd. 持有 47.37% B 系列。Miko Brammada 说 PT Julo Teknologi Perdana 仍是控股股东。Perdana 的股东写成 PT Adi Citra Indonesia、Adrianus Victor Hitijahubessy、Pascal International Pte. Ltd.。这是 2023 年报道，2026 年现行名册这次没有打开。公司稿写 Series B 股权由 Credit Saison 参与，并点名 Skystar、Saratoga、East Ventures、Quona、CCV、MDI、Gobi。领投或参与方没有写成控股。",
        "urls": [
            "https://finansial.bisnis.com/read/20230119/563/1619827/manajemen-pinjol-julo-buka-suara-soal-akuisisi-investor-singapura",
            "https://www.julo.co.id/blog/pendanaan-seri-B-Credit-Saison",
        ],
    },
    {
        "name": "PROZINO E-COMMERCE PRIVATE LIMITED",
        "slug": "prozino-e-commerce-private-limited",
        "file": "2026-12-23-prozino-e-commerce-private-limited.md",
        "app": "印度尼西亚 Uang Sahabat - Dana Terpercaya，信贷名次 30",
        "body": "商店开发者是 PROZINO E-COMMERCE PRIVATE LIMITED。打开的站点还出现 PROZINO AGENCIES PRIVATE LIMITED。这次没有打开到股东。",
        "urls": ["https://uangsahabat.prozinoecommerce.com/"],
    },
    {
        "name": "CIL",
        "slug": "cil",
        "file": "2026-12-23-cil.md",
        "app": "印度尼西亚 KlikKami - Pinjaman Daring，信贷名次 31",
        "body": "Klik Kami 关于页写 Change International Leasing, Co Ltd 持股 85%，I Dewa Gde Suthapa 持股 15%。",
        "urls": ["https://www.klikkami.co.id/about"],
    },
    {
        "name": "Muthoot Pappachan Group",
        "slug": "muthoot-pappachan-group",
        "file": "2026-12-23-muthoot-pappachan-group.md",
        "app": "印度 Muthoot FinCorp ONE，信贷名次 31",
        "body": "SEBI 2026-08-12 DRHP 写发行前全面摊薄后，发起人合计 91.24%。Thomas John Muthoot、Thomas George Muthoot、Thomas Muthoot 各 9.82%；三份家族信托各约 14.80%、14.68%、14.80%。没有单一自然人超过 50%。这是已递交上市申请的非银行金融公司，不是早期创业公司。",
        "urls": ["https://www.sebi.gov.in/sebi_data/attachdocs/aug-2026/1787032236785.pdf"],
    },
    {
        "name": "Abadi AI Technology Pte Ltd",
        "slug": "abadi-ai-technology-pte-ltd",
        "file": "2026-12-23-abadi-ai-technology-pte-ltd.md",
        "app": "印度尼西亚 Singa Fintech-Pinjaman Daring，信贷名次 32",
        "body": "这次打开的 Singa 关于页没有印出股东。第三方 1001startup.id 写 PT Abadi Sejahtera Finansindo 由 Abadi AI Technology Pte Ltd 多数持股，属于上海 Abadi Group，没有印出比例。",
        "urls": ["https://www.singa.id/tentang-kami/", "https://1001startup.id/company/singa-fintech"],
    },
    {
        "name": "Hero Group",
        "slug": "hero-group",
        "file": "2026-12-23-hero-group.md",
        "app": "印度 Hero Digital Lending & UPI App，信贷名次 34",
        "body": "Hero FinCorp 2025-26 年报写截至 2026-03-31 持股超过 5% 的股东：Hero MotoCorp Ltd. 40.45%，Bahadur Chand Investment Pvt. Ltd. 19.98%，Otter Limited 9.94%。发起人表还印出 Brijmohan Lal Om Parkash 合伙 9.35%。最大股东是上市的 Hero MotoCorp，单独未超过 50%。",
        "urls": ["https://drive.altiusinvestech.com/docs/AnnualReports/HERO%20FINCORP/Hero-Fincorp_FY2025-26_Annual_Report.pdf"],
    },
    {
        "name": "Sino Ronhui New Material Co., Limited",
        "slug": "sino-ronhui-new-material-co-limited",
        "file": "2026-12-23-sino-ronhui-new-material-co-limited.md",
        "app": "印度尼西亚 PinjamanGo-Pinjaman Uang Cepat，信贷名次 34",
        "body": "PinjamanGo 关于页列出股东 Sino Ronhui New Material Co., Limited 和 PT Lucky Eight Success，没有印比例。Kontan 2026-02-10 写 Sinar Mas Multiartha 出售全部股权后，Sino Ronhui 成为控股股东，19,720 股、85%；PT Lucky Eight Success 3,480 股、15%。",
        "urls": [
            "https://www.pinjamango.co.id/about/",
            "https://keuangan.kontan.co.id/news/sinar-mas-multiartha-jual-seluruh-kepemilikan-sahamnya-di-dana-pinjaman-inklusif",
        ],
    },
    {
        "name": "PT Indo Empower Ocean",
        "slug": "pt-indo-empower-ocean",
        "file": "2026-12-23-pt-indo-empower-ocean.md",
        "app": "印度尼西亚 Pinjamin - Pinjaman Dana，信贷名次 35",
        "body": "Bisnis 2023-12-11 写 PT Indo Empower Ocean 将收购股份并成为新的控制人，没有印出成交后比例。收购前报表股东写成 James Susanto 40%、Florence Nathania 24%、Darmawan 18%、Alexsandaria Iskandar Gunawan 18%。当前官网没有印出股东。",
        "urls": ["https://finansial.bisnis.com/read/20231211/563/1722652/indo-empower-ocean-akuisisi-pinjol-winwin-pengendali-berubah"],
    },
    {
        "name": "SMART BRIGHT TECHNOLOGY PTE. LTD.",
        "slug": "smart-bright-technology-pte-ltd",
        "file": "2026-12-23-smart-bright-technology-pte-ltd.md",
        "app": "印度尼西亚 KlikCair - Pinjaman Daring，信贷名次 36",
        "body": "KlikCair 公司页写 SMART BRIGHT TECHNOLOGY PTE. LTD. 持股 85%，KSP Maju Wijaya 持股 15%。",
        "urls": ["https://www.klikcair.com/profil-perusahaan"],
    },
    {
        "name": "PT.Alfa Software Technology",
        "slug": "pt-alfa-software-technology",
        "file": "2026-12-23-pt-alfa-software-technology.md",
        "app": "印度尼西亚 Ada Modal-Pinjaman Uang Online，信贷名次 39",
        "body": "AdaModal 团队页写 PT.Alfa Software Technology 持股 90%，Mutiara 持股 10%。Bisnis 2022-07-26 写当时股东是 Geogre Santos 95%、Allan Benner Lumbantobing 5%，两处日期不同，并列保留。",
        "urls": [
            "https://www.adamodal.co.id/teamus",
            "https://finansial.bisnis.com/read/20220726/563/1559534/pinjol-adamodal-dijual-ini-penjelasan-direksi",
        ],
    },
    {
        "name": "HANA MOTORS LIMITED",
        "slug": "hana-motors-limited",
        "file": "2026-12-23-hana-motors-limited.md",
        "app": "菲律宾 AgadCash - line credit cash，信贷名次 42",
        "body": "商店开发者写成 AVAN FINANCE CO.LTD，关于开发者写成 HANA MOTORS LIMITED。这次没有打开到菲律宾放贷公司的股东。",
        "urls": [],
    },
    {
        "name": "AIFIN PTE LTD",
        "slug": "aifin-pte-ltd",
        "file": "2026-12-23-aifin-pte-ltd.md",
        "app": "印度尼西亚 Cairin: Pinjaman Daring Cepat，信贷名次 48",
        "body": "Cairin 关于页列出 AIFIN PTE LTD 和 PT Persada Ciptanusa，并写后者由 PT Indonusa Dwitama 全资持有。关于页没有印出持股比例。",
        "urls": ["https://www.cairin.id/about/"],
    },
    {
        "name": "PRIMA FINTECH (PHILIPPINES) LENDING Corporation",
        "slug": "prima-fintech-philippines-lending-corporation",
        "file": "2026-12-23-prima-fintech-philippines-lending-corporation.md",
        "app": "菲律宾 LIGHT KREDIT PH - Online Loan，信贷名次 49",
        "body": "商店页写开发者 PRIMA FINTECH SOFTWARE DEVELOPMENT CORPORATION，母公司 Prima Fintech (Philippines) Lending Corp.，商号 LIGHT KREDIT。这次没有打开到自然人股东。",
        "urls": [],
    },
]


def insert_section(path: Path, section: str) -> None:
    text = path.read_text()
    if "\n## 股东\n" in text:
        return
    marker = "\n## 公司主页和背景\n"
    if marker not in text:
        raise SystemExit(f"missing heading in {path}")
    path.write_text(text.replace(marker, "\n" + section + marker, 1))


def write_new_page(page: dict) -> None:
    urls = "\n".join(f"- {url}" for url in page["urls"]) or "- 这次没有打开到可引用的股东页"
    content = f"""# {page['name']}：股东

检索日：2026-12-23。这一页先记股东。名册上的应用是{page['app']}。这一款只有一个应用，信贷名次不在前 20，所以玩家总览原先没有独立报告。

## 股东

股东检索日：2026-12-23。下面只记已经打开的新闻、官网或登记页。领投没有写成控股的，单独标明。

{page['body']}

## 出处

{urls}
- 名册数字：本仓库现金贷台账，观察日 2026-12-17
"""
    (REPORTS / page["file"]).write_text(content)


def main() -> None:
    index = json.loads(INDEX.read_text())
    by_name = {row["name"]: row for row in index}
    updated = 0
    missing = []
    for name, section in SECTIONS.items():
        row = by_name.get(name)
        if not row:
            missing.append(name)
            continue
        insert_section(REPORTS / row["file"], section)
        updated += 1
    for page in NEW_PAGES:
        write_new_page(page)
        if page["name"] not in by_name:
            index.append({"name": page["name"], "slug": page["slug"], "file": page["file"]})
    INDEX.write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n")
    DATA_INDEX.write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n")
    leftovers = {
        "2026-12-22-asiasens-investment-holding-company-pte-ltd.md": SECTIONS["Asiasens Investment Holding Company Pte. Ltd."],
        "2026-12-22-alif-capital-holdings-limited-2.md": SECTIONS["Alif Capital Holdings Limited"],
    }
    for file_name, section in leftovers.items():
        insert_section(REPORTS / file_name, section)
    for path in REPORTS.glob("*.md"):
        (DATA_REPORTS / path.name).write_text(path.read_text())
    print("updated", updated)
    print("new", len(NEW_PAGES))
    print("missing names", missing)
    print("index", len(index))


if __name__ == "__main__":
    main()
