"""Organize the four missing C-card sources without rewriting the live score.

1. Government debt: IMF WEO GGXWDG_NGDP, October 2026.
2. Sovereign ratings: countryeconomy.com foreign-currency long-term lists. Trial only.
3. Digital payments: Global Findex 2025 country file, g20_any, survey year 2024.
4. Market access: one official-source row per desk country. No legal caps are filled in.
"""

from __future__ import annotations

import csv
import gzip
import json
import math
import re
import ssl
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from html import unescape
from pathlib import Path

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "web" / "data" / "c-score-raw"
OUT = ROOT / "缺失数据源_补齐记录.xlsx"
RULES = ROOT / "CHUAN_C卡现金贷综合评分规则_V7_7_4.xlsx"

HEADER_FILL = PatternFill("solid", fgColor="1F4E79")
HEADER_FONT = Font(color="FFFFFF", bold=True)
MISS_FILL = PatternFill("solid", fgColor="FFF2CC")
TRIAL_FILL = PatternFill("solid", fgColor="FCE4D6")
OK_FONT = Font(color="008000")

ZH = {
    "AE": "阿联酋", "AO": "安哥拉", "AR": "阿根廷", "BD": "孟加拉国", "BF": "布基纳法索",
    "BH": "巴林", "BJ": "贝宁", "BR": "巴西", "BW": "博茨瓦纳", "CA": "加拿大",
    "CD": "刚果（金）", "CI": "科特迪瓦", "CL": "智利", "CM": "喀麦隆", "CN": "中国",
    "CO": "哥伦比亚", "DE": "德国", "DZ": "阿尔及利亚", "EG": "埃及", "ES": "西班牙",
    "ET": "埃塞俄比亚", "FR": "法国", "GA": "加蓬", "GB": "英国", "GH": "加纳",
    "HK": "香港", "ID": "印尼", "IE": "爱尔兰", "IL": "以色列", "IN": "印度",
    "IQ": "伊拉克", "IR": "伊朗", "IT": "意大利", "JO": "约旦", "JP": "日本",
    "KE": "肯尼亚", "KG": "吉尔吉斯斯坦", "KR": "韩国", "KW": "科威特", "KZ": "哈萨克斯坦",
    "LB": "黎巴嫩", "LK": "斯里兰卡", "LY": "利比亚", "MA": "摩洛哥", "MG": "马达加斯加",
    "ML": "马里", "MN": "蒙古", "MU": "毛里求斯", "MX": "墨西哥", "MY": "马来西亚",
    "MZ": "莫桑比克", "NA": "纳米比亚", "NG": "尼日利亚", "NL": "荷兰", "OM": "阿曼",
    "PE": "秘鲁", "PH": "菲律宾", "PK": "巴基斯坦", "PL": "波兰", "PS": "巴勒斯坦",
    "PT": "葡萄牙", "QA": "卡塔尔", "RU": "俄罗斯", "RW": "卢旺达", "SA": "沙特阿拉伯",
    "SD": "苏丹", "SE": "瑞典", "SG": "新加坡", "SN": "塞内加尔", "TH": "泰国",
    "TJ": "塔吉克斯坦", "TM": "土库曼斯坦", "TN": "突尼斯", "TR": "土耳其", "TW": "台湾",
    "TZ": "坦桑尼亚", "UG": "乌干达", "US": "美国", "UZ": "乌兹别克斯坦", "VN": "越南",
    "YE": "也门", "ZA": "南非", "ZM": "赞比亚", "ZW": "津巴布韦",
}

# countryeconomy English name -> ISO2. Only names that appear on the three lists.
RATING_ALIAS = {
    "united states": "US", "united kingdom": "GB", "germany": "DE", "france": "FR",
    "japan": "JP", "spain": "ES", "italy": "IT", "portugal": "PT", "ireland": "IE",
    "united arab emirates": "AE", "angola": "AO", "argentina": "AR", "bangladesh": "BD",
    "burkina faso": "BF", "bahrain": "BH", "benin": "BJ", "brazil": "BR", "botswana": "BW",
    "canada": "CA", "democratic republic of the congo": "CD", "cote d'ivoire": "CI",
    "côte d'ivoire": "CI", "chile": "CL", "cameroon": "CM", "china": "CN", "colombia": "CO",
    "algeria": "DZ", "egypt": "EG", "ethiopia": "ET", "gabon": "GA", "ghana": "GH",
    "hong kong": "HK", "indonesia": "ID", "israel": "IL", "india": "IN", "iraq": "IQ",
    "iran": "IR", "jordan": "JO", "kenya": "KE", "kyrgyzstan": "KG", "kyrgyz republic": "KG",
    "south korea": "KR", "korea": "KR", "kuwait": "KW", "kazakhstan": "KZ", "lebanon": "LB",
    "sri lanka": "LK", "libya": "LY", "morocco": "MA", "madagascar": "MG", "mali": "ML",
    "mongolia": "MN", "mauritius": "MU", "mexico": "MX", "malaysia": "MY", "mozambique": "MZ",
    "namibia": "NA", "nigeria": "NG", "netherlands": "NL", "oman": "OM", "peru": "PE",
    "philippines": "PH", "pakistan": "PK", "poland": "PL", "palestine": "PS",
    "west bank and gaza": "PS", "qatar": "QA", "russia": "RU", "russian federation": "RU",
    "rwanda": "RW", "saudi arabia": "SA", "sudan": "SD", "sweden": "SE", "singapore": "SG",
    "senegal": "SN", "thailand": "TH", "tajikistan": "TJ", "turkmenistan": "TM",
    "tunisia": "TN", "turkiye": "TR", "türkiye": "TR", "turkey": "TR", "taiwan": "TW",
    "tanzania": "TZ", "uganda": "UG", "uzbekistan": "UZ", "viet nam": "VN", "vietnam": "VN",
    "yemen": "YE", "south africa": "ZA", "zambia": "ZM", "zimbabwe": "ZW",
}

# iso2, 监管机构, 官网, 牌照与外资, 利率与费用, 汇出与外汇, 怎么取
ACCESS = [
    ("AE", "阿联酋央行 CBUAE", "https://www.centralbank.ae/", "https://www.centralbank.ae/", "https://www.centralbank.ae/", "https://www.centralbank.ae/", "银行和融资公司牌照、消费者收费、汇出都从央行法规页单开。本次只登记入口。"),
    ("AO", "安哥拉国家银行 BNA", "https://www.bna.ao/", "https://www.bna.ao/", "https://www.bna.ao/", "https://www.bna.ao/", "牌照、利率和外汇规定都在国家银行。本次只登记入口。"),
    ("AR", "阿根廷央行 BCRA", "https://www.bcra.gob.ar/", "https://www.bcra.gob.ar/", "https://www.bcra.gob.ar/", "https://www.bcra.gob.ar/", "金融机构牌照和外汇管制在央行。非银消费贷主体要在央行名录里单独核对。"),
    ("BD", "孟加拉国银行；微型金融另看 MRA", "https://www.bb.org.bd/", "https://www.mra.gov.bd/", "https://www.bb.org.bd/", "https://www.bb.org.bd/", "银行和 NBFI 在央行，微型金融机构牌照在 MRA。两套名单不要并成一行。"),
    ("BF", "西非国家中央银行 BCEAO（布基纳法索）", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "银行牌照在西非货币联盟银行委员会。本国微型金融还要看本国财政部，不能只用区域银行首页代替。"),
    ("BH", "巴林央行 CBB", "https://www.cbb.gov.bh/", "https://www.cbb.gov.bh/", "https://www.cbb.gov.bh/", "https://www.cbb.gov.bh/", "牌照规则集、费用和外汇在央行 Rulebook。本次只登记入口。"),
    ("BJ", "西非国家中央银行 BCEAO（贝宁）", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "与布基纳法索同属西非货币联盟，但仍按贝宁单独建档。微型金融看本国财政部。"),
    ("BR", "巴西央行 BCB", "https://www.bcb.gov.br/", "https://www.bcb.gov.br/", "https://www.bcb.gov.br/", "https://www.bcb.gov.br/", "金融科技放贷主体（SCD 等）和外汇都在央行。利率上限要按产品决议单查，本次不填数字。"),
    ("BW", "博茨瓦纳银行", "https://www.bankofbotswana.bw/", "https://www.bankofbotswana.bw/", "https://www.bankofbotswana.bw/", "https://www.bankofbotswana.bw/", "银行牌照和非银贷款人规定都从央行法规页单开。"),
    ("CA", "金融消费者机构 FCAC；银行审慎监管在 OSFI", "https://www.canada.ca/en/financial-consumer-agency.html", "https://www.osfi-bsif.gc.ca/", "https://www.canada.ca/en/financial-consumer-agency.html", "https://www.bankofcanada.ca/", "发薪贷和消费信贷利率上限多在省法，不是一条联邦上限。外汇在加拿大银行。"),
    ("CD", "刚果央行 BCC", "https://www.bcc.cd/", "https://www.bcc.cd/", "https://www.bcc.cd/", "https://www.bcc.cd/", "牌照、利率和汇出都从刚果央行单开。"),
    ("CI", "西非国家中央银行 BCEAO（科特迪瓦）", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "银行牌照在区域银行委员会。科特迪瓦微型金融和电信支付要另看本国批文。"),
    ("CL", "金融市场委员会 CMF；外汇在智利央行", "https://www.cmfchile.cl/", "https://www.cmfchile.cl/", "https://www.cmfchile.cl/", "https://www.bcentral.cl/", "银行和非银牌照、约定最高利率在 CMF。汇出看央行外汇规定。最高利率数字本次不填。"),
    ("CM", "中非国家银行 BEAC / 银行委员会 COBAC（喀麦隆）", "https://www.beac.int/", "https://www.beac.int/", "https://www.beac.int/", "https://www.beac.int/", "银行牌照在 COBAC。喀麦隆微型金融还要看本国部委，不能只用区域银行代替。"),
    ("CN", "金融监管总局 NFRA；汇率和支付在人民银行", "https://www.nfra.gov.cn/", "https://www.nfra.gov.cn/", "https://www.pbc.gov.cn/", "https://www.pbc.gov.cn/", "消费金融公司在金融监管总局。小额贷款公司在地方金融局，不在同一张牌照名单。汇出看外汇管理规定。利率司法保护上限在最高人民法院司法解释，和牌照不是同一来源。"),
    ("CO", "金融监管局 SFC", "https://www.superfinanciera.gov.co/", "https://www.superfinanciera.gov.co/", "https://www.superfinanciera.gov.co/", "https://www.banrep.gov.co/", "放贷牌照和法定高利上限由金融监管局公布。汇出看共和国银行。上限数字本次不填。"),
    ("DE", "联邦金融监管局 BaFin；外汇在德意志联邦银行", "https://www.bafin.de/", "https://www.bafin.de/", "https://www.bafin.de/", "https://www.bundesbank.de/", "信贷机构牌照在 BaFin。德国没有一条面向所有消费贷的单一利率上限，暴利看民法判例。本次不把判例写成上限。"),
    ("DZ", "阿尔及利亚银行", "https://www.bank-of-algeria.dz/", "https://www.bank-of-algeria.dz/", "https://www.bank-of-algeria.dz/", "https://www.bank-of-algeria.dz/", "牌照、利率和外汇都从阿尔及利亚银行单开。"),
    ("EG", "埃及央行 CBE；非银金融在 FRA", "https://www.cbe.org.eg/", "https://fra.gov.eg/", "https://www.cbe.org.eg/", "https://www.cbe.org.eg/", "银行在央行，消费金融和非银公司在 FRA。两套牌照分开记。"),
    ("ES", "西班牙银行", "https://www.bde.es/", "https://www.bde.es/", "https://www.bde.es/", "https://www.bde.es/", "信贷机构牌照在西班牙银行。消费贷利率更多由高利判例约束，本次不填单一上限。"),
    ("ET", "埃塞俄比亚国家银行", "https://nbe.gov.et/", "https://nbe.gov.et/", "https://nbe.gov.et/", "https://nbe.gov.et/", "牌照、利率和外汇都从国家银行指令单开。"),
    ("FR", "审慎监管与处置局 ACPR；高利利率在法兰西银行", "https://acpr.banque-france.fr/", "https://acpr.banque-france.fr/", "https://www.banque-france.fr/", "https://www.banque-france.fr/", "牌照在 ACPR。法定高利利率由法兰西银行按产品类别定期公布，要取现金贷对应类别，本次不填数字。"),
    ("GA", "中非国家银行 BEAC / COBAC（加蓬）", "https://www.beac.int/", "https://www.beac.int/", "https://www.beac.int/", "https://www.beac.int/", "与喀麦隆同属中非货币联盟，但仍按加蓬单独建档。"),
    ("GB", "金融行为监管局 FCA", "https://www.fca.org.uk/", "https://www.fca.org.uk/", "https://www.fca.org.uk/", "https://www.bankofengland.co.uk/", "消费信贷牌照和高成本短期信贷价格上限在 FCA。汇出看英格兰银行和财政部制裁名单，不是同一页。"),
    ("GH", "加纳银行", "https://www.bog.gov.gh/", "https://www.bog.gov.gh/", "https://www.bog.gov.gh/", "https://www.bog.gov.gh/", "银行、专项存款机构和数字贷款指引都在加纳银行。"),
    ("HK", "金管局 HKMA；放债人牌照在公司注册处", "https://www.hkma.gov.hk/", "https://www.cr.gov.hk/en/services/money-lenders.htm", "https://www.cr.gov.hk/en/services/money-lenders.htm", "https://www.hkma.gov.hk/", "银行和数字银行在金管局。无吸储的放债人在公司注册处《放债人条例》。本地旧文案里的 36% 和 48% 本次不回填，等打开条例原文。"),
    ("ID", "金融服务管理局 OJK；汇率在印尼央行", "https://ojk.go.id/", "https://ojk.go.id/id/regulasi/Pages/POJK-40-Tahun-2024-Layanan-Pendanaan-Bersama-Berbasis-Teknologi-Informasi.aspx", "https://ojk.go.id/", "https://www.bi.go.id/", "牌照和外资先看 POJK 40/2024。利率上限在 SEOJK 19/06/2023，本次未重下全文。汇出看印尼央行。"),
    ("IE", "爱尔兰央行", "https://www.centralbank.ie/", "https://www.centralbank.ie/", "https://www.centralbank.ie/", "https://www.centralbank.ie/", "零售信贷牌照和费用规则在央行消费者保护栏。"),
    ("IL", "以色列银行；非银信贷在资本市场、保险和储蓄局", "https://www.boi.org.il/", "https://www.gov.il/en/departments/capital_market_insurance_and_savings", "https://www.boi.org.il/", "https://www.boi.org.il/", "银行在以色列银行。非银信贷牌照在资本市场局。两套分开记。"),
    ("IN", "印度储备银行 RBI", "https://www.rbi.org.in/", "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12382&Mode=0", "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12514&Mode=0", "https://www.rbi.org.in/", "数字贷款必须落在银行或 NBFC。本地已有条文写明没有单一法定利率上限，只要求披露 APR。外资持股本次仍标未收录。汇出看 RBI 外汇管理规定。"),
    ("IQ", "伊拉克央行", "https://cbi.iq/", "https://cbi.iq/", "https://cbi.iq/", "https://cbi.iq/", "牌照、利率和外汇都从伊拉克央行单开。"),
    ("IR", "伊朗中央银行", "https://www.cbi.ir/", "https://www.cbi.ir/", "https://www.cbi.ir/", "https://www.cbi.ir/", "牌照、利率和外汇都从伊朗中央银行单开。站点可能受访问限制。"),
    ("IT", "意大利银行", "https://www.bancaditalia.it/", "https://www.bancaditalia.it/", "https://www.bancaditalia.it/", "https://www.bancaditalia.it/", "信贷机构牌照在意大利银行。法定高利门槛按产品类别公布，本次不填数字。"),
    ("JO", "约旦中央银行", "https://www.cbj.gov.jo/", "https://www.cbj.gov.jo/", "https://www.cbj.gov.jo/", "https://www.cbj.gov.jo/", "牌照、利率和外汇都从约旦中央银行单开。"),
    ("JP", "金融厅；利率上限在利息限制法和出资法", "https://www.fsa.go.jp/", "https://www.fsa.go.jp/", "https://www.fsa.go.jp/", "https://www.boj.or.jp/", "贷金业牌照在金融厅。利率上限是法律条文，不是金融厅每月公布的一个数。汇出看日本银行和财务省外汇法。"),
    ("KE", "肯尼亚中央银行", "https://www.centralbank.go.ke/", "https://www.centralbank.go.ke/", "https://www.centralbank.go.ke/", "https://www.centralbank.go.ke/", "数字信贷提供者牌照和收费规则在央行。"),
    ("KG", "吉尔吉斯共和国国家银行", "https://www.nbkr.kg/", "https://www.nbkr.kg/", "https://www.nbkr.kg/", "https://www.nbkr.kg/", "牌照、利率和外汇都从国家银行单开。"),
    ("KR", "金融委员会 FSC / 金融监督院 FSS", "https://www.fsc.go.kr/", "https://www.fss.or.kr/", "https://www.fsc.go.kr/", "https://www.bok.or.kr/", "放贷业牌照在金融监管体系。法定利率上限在利息限制和借贷业法律，本次不填数字。汇出看韩国银行和企划财政部。"),
    ("KW", "科威特央行", "https://www.cbk.gov.kw/", "https://www.cbk.gov.kw/", "https://www.cbk.gov.kw/", "https://www.cbk.gov.kw/", "牌照、利率和外汇都从科威特央行单开。"),
    ("KZ", "金融市场监管与发展局；汇率在国家银行", "https://www.gov.kz/memleket/entities/ardfm?lang=en", "https://www.gov.kz/memleket/entities/ardfm?lang=en", "https://www.gov.kz/memleket/entities/ardfm?lang=en", "https://www.nationalbank.kz/", "银行和非银牌照、利率规则在金融监管局。汇出看国家银行。"),
    ("LB", "黎巴嫩银行", "https://www.bdl.gov.lb/", "https://www.bdl.gov.lb/", "https://www.bdl.gov.lb/", "https://www.bdl.gov.lb/", "牌照和外汇管制都在黎巴嫩银行。资本管制时期的汇出规则要按最新通函，不能用旧文。"),
    ("LK", "斯里兰卡中央银行", "https://www.cbsl.gov.lk/", "https://www.cbsl.gov.lk/", "https://www.cbsl.gov.lk/", "https://www.cbsl.gov.lk/", "持牌金融公司和非银牌照、利率、外汇都从央行单开。"),
    ("LY", "利比亚中央银行", "https://cbl.gov.ly/", "https://cbl.gov.ly/", "https://cbl.gov.ly/", "https://cbl.gov.ly/", "的黎波里和东部机构并立时，以本次能打开的央行官网为准，并在备注里记实际打开的站点。"),
    ("MA", "摩洛哥银行 Bank Al-Maghrib", "https://www.bkam.ma/", "https://www.bkam.ma/", "https://www.bkam.ma/", "https://www.bkam.ma/", "银行牌照、利率和外汇都从摩洛哥银行单开。"),
    ("MG", "马达加斯加中央银行", "https://www.banque-centrale.mg/", "https://www.banque-centrale.mg/", "https://www.banque-centrale.mg/", "https://www.banque-centrale.mg/", "牌照、利率和外汇都从中央银行单开。banky-foibe.mg 这次连不上，改记能打开的 banque-centrale.mg。"),
    ("ML", "西非国家中央银行 BCEAO（马里）", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "与科特迪瓦同属西非货币联盟，但仍按马里单独建档。"),
    ("MN", "蒙古银行；非银在金融监管委员会 FRC", "https://www.mongolbank.mn/", "https://www.frc.mn/", "https://www.mongolbank.mn/", "https://www.mongolbank.mn/", "银行在蒙古银行。非银金融机构和部分放贷牌照在 FRC。两套分开记。"),
    ("MU", "毛里求斯银行；非银在金融服务委员会", "https://www.bom.mu/", "https://www.fscmauritius.org/", "https://www.bom.mu/", "https://www.bom.mu/", "银行在毛里求斯银行。持牌非银和部分放贷主体在 FSC。"),
    ("MX", "国家银行与证券委员会 CNBV；汇率在墨西哥银行；消费者保护在 Condusef", "https://www.cnbv.gob.mx/", "https://www.cnbv.gob.mx/SECTORES-SUPERVISADOS/Fintech/Paginas/NORMATIVIDAD-FINTECH.aspx", "https://www.condusef.gob.mx/", "https://www.banxico.org.mx/", "金融科技机构法下的支付或众筹牌照不等于放贷牌照。现金贷主体还要核对银行或 SOFOM。利率上限本地此前未收录，本次仍不填数字。"),
    ("MY", "国家银行 BNM；放债人法在地方政府部", "https://www.bnm.gov.my/", "https://www.bnm.gov.my/", "https://www.kpkt.gov.my/", "https://www.bnm.gov.my/", "银行和部分消费金融在国家银行。传统放债人牌照和利率上限在地方政府部的放债人法，不是同一页。"),
    ("MZ", "莫桑比克银行", "https://www.bancomoc.mz/", "https://www.bancomoc.mz/", "https://www.bancomoc.mz/", "https://www.bancomoc.mz/", "牌照、利率和外汇都从莫桑比克银行单开。"),
    ("NA", "纳米比亚银行", "https://www.bon.com.na/", "https://www.bon.com.na/", "https://www.bon.com.na/", "https://www.bon.com.na/", "银行和非银牌照、利率、外汇都从纳米比亚银行单开。"),
    ("NG", "尼日利亚央行 CBN；数字放贷另有 FCCPC", "https://www.cbn.gov.ng/", "https://fccpc.gov.ng/", "https://www.cbn.gov.ng/", "https://www.cbn.gov.ng/", "银行和持牌金融科技在央行。面向个人的数字放贷登记还要看联邦竞争和消费者保护委员会。两套都要记。"),
    ("NL", "金融市场管理局 AFM；银行牌照在荷兰央行", "https://www.afm.nl/", "https://www.dnb.nl/", "https://www.afm.nl/", "https://www.dnb.nl/", "消费信贷行为监管在 AFM，银行牌照在荷兰央行。"),
    ("OM", "阿曼中央银行", "https://cbo.gov.om/", "https://cbo.gov.om/", "https://cbo.gov.om/", "https://cbo.gov.om/", "牌照、利率和外汇都从阿曼中央银行单开。"),
    ("PE", "银行、保险和养老金监管局 SBS；汇率在中央储备银行", "https://www.sbs.gob.pe/", "https://www.sbs.gob.pe/", "https://www.sbs.gob.pe/", "https://www.bcrp.gob.pe/", "银行和金融公司牌照、利率透明度在 SBS。汇出看中央储备银行。"),
    ("PH", "央行 BSP（银行）；放贷和融资公司在证券交易委员会 SEC", "https://www.bsp.gov.ph/", "https://www.sec.gov.ph/", "https://www.bsp.gov.ph/Regulations/Issuances/2021/1133.pdf", "https://www.bsp.gov.ph/", "线上放贷公司牌照在 SEC，不是 BSP 银行牌照。利率上限已有 BSP Circular 1133 这条官方 PDF，具体适用产品本次不重新解释。汇出看 BSP 外汇规则。"),
    ("PK", "巴基斯坦国家银行；非银在证券交易委员会 SECP", "https://www.sbp.org.pk/", "https://www.secp.gov.pk/", "https://www.sbp.org.pk/", "https://www.sbp.org.pk/", "银行在国家银行。NBFC 和部分数字放贷在 SECP。两套分开记。"),
    ("PL", "金融监督委员会 KNF", "https://www.knf.gov.pl/", "https://www.knf.gov.pl/", "https://www.knf.gov.pl/", "https://www.nbp.pl/", "消费信贷机构和银行牌照在 KNF。汇出看波兰国家银行。"),
    ("PS", "巴勒斯坦货币管理局", "https://www.pma.ps/", "https://www.pma.ps/", "https://www.pma.ps/", "https://www.pma.ps/", "牌照、利率和支付规则都从货币管理局单开。没有本币央行政策利率，准入仍单独建档。"),
    ("PT", "葡萄牙银行", "https://www.bportugal.pt/", "https://www.bportugal.pt/", "https://www.bportugal.pt/", "https://www.bportugal.pt/", "信贷机构牌照和最高利率规定在葡萄牙银行。上限按产品类别，本次不填数字。"),
    ("QA", "卡塔尔中央银行", "https://www.qcb.gov.qa/", "https://www.qcb.gov.qa/", "https://www.qcb.gov.qa/", "https://www.qcb.gov.qa/", "牌照、利率和外汇都从卡塔尔中央银行单开。"),
    ("RU", "俄罗斯银行", "https://www.cbr.ru/", "https://www.cbr.ru/", "https://www.cbr.ru/", "https://www.cbr.ru/", "小额信贷机构牌照和全口径信贷成本上限都由俄罗斯银行公布。上限按产品和金额分档，本次不填数字。"),
    ("RW", "卢旺达国家银行", "https://www.bnr.rw/", "https://www.bnr.rw/", "https://www.bnr.rw/", "https://www.bnr.rw/", "银行、微型金融和支付机构牌照都在国家银行。"),
    ("SA", "沙特中央银行 SAMA", "https://www.sama.gov.sa/", "https://www.sama.gov.sa/", "https://www.sama.gov.sa/", "https://www.sama.gov.sa/", "消费金融公司牌照、费用和外汇都从沙特中央银行单开。"),
    ("SD", "苏丹中央银行", "https://cbos.gov.sd/", "https://cbos.gov.sd/", "https://cbos.gov.sd/", "https://cbos.gov.sd/", "牌照、利率和外汇都从苏丹中央银行单开。站点可能不稳定。"),
    ("SE", "金融监管局 Finansinspektionen", "https://www.fi.se/", "https://www.fi.se/", "https://www.fi.se/", "https://www.riksbank.se/", "消费信贷牌照和高成本信贷利率规则在金融监管局。汇出看瑞典央行。"),
    ("SG", "金融管理局 MAS；放债人在律政部", "https://www.mas.gov.sg/", "https://www.mlaw.gov.sg/", "https://www.mas.gov.sg/", "https://www.mas.gov.sg/", "银行和持牌金融公司在 MAS。无银行牌照的放债人在律政部放债人法，利率上限不是 MAS 的同一页。"),
    ("SN", "西非国家中央银行 BCEAO（塞内加尔）", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "https://www.bceao.int/", "与科特迪瓦同属西非货币联盟，但仍按塞内加尔单独建档。"),
    ("TH", "泰国银行 BOT", "https://www.bot.or.th/", "https://www.bot.or.th/", "https://www.bot.or.th/content/dam/bot/documents/th/our-services/bot-license-check/interest.pdf", "https://www.bot.or.th/", "个人贷、Nano Finance 和牌照都在泰国银行。利率表是这条已落库的官方 PDF。外资持股和汇出税率本次仍不从旧文案回填。"),
    ("TJ", "塔吉克斯坦国家银行", "https://nbt.tj/", "https://nbt.tj/", "https://nbt.tj/", "https://nbt.tj/", "牌照、利率和外汇都从国家银行单开。"),
    ("TM", "土库曼斯坦中央银行", "https://www.cbt.tm/", "https://www.cbt.tm/", "https://www.cbt.tm/", "https://www.cbt.tm/", "牌照、利率和外汇都从中央银行单开。"),
    ("TN", "突尼斯中央银行", "https://www.bct.gov.tn/", "https://www.bct.gov.tn/", "https://www.bct.gov.tn/", "https://www.bct.gov.tn/", "牌照、利率和外汇都从突尼斯中央银行单开。"),
    ("TR", "银行监管局 BDDK；汇率在土耳其中央银行", "https://www.bddk.org.tr/", "https://www.bddk.org.tr/", "https://www.bddk.org.tr/", "https://www.tcmb.gov.tr/", "银行和融资公司牌照、消费贷利率上限通告在 BDDK。汇出看土耳其中央银行。上限通告本次不填数字。"),
    ("TW", "金融监督管理委员会；汇率在中央银行", "https://www.fsc.gov.tw/", "https://www.fsc.gov.tw/", "https://www.fsc.gov.tw/", "https://www.cbc.gov.tw/", "银行和消费金融牌照在金管会。台湾不在规则的 217 国连接器里，宏观分仍缺，但准入官网单独登记。利率上限在民法和银行法，本次不填数字。"),
    ("TZ", "坦桑尼亚银行", "https://www.bot.go.tz/", "https://www.bot.go.tz/", "https://www.bot.go.tz/", "https://www.bot.go.tz/", "银行、微型金融和外汇都从坦桑尼亚银行单开。"),
    ("UG", "乌干达银行；四级机构在 UMRA", "https://www.bou.or.ug/", "https://www.umra.go.ug/", "https://www.bou.or.ug/", "https://www.bou.or.ug/", "银行和较大微型金融机构在乌干达银行。四级微型金融和部分放债人在 UMRA。"),
    ("US", "消费者金融保护局 CFPB；银行牌照按联邦或州", "https://www.consumerfinance.gov/", "https://www.consumerfinance.gov/", "https://www.consumerfinance.gov/", "https://www.federalreserve.gov/", "没有一条覆盖全部消费贷的联邦利率上限。军人贷款有 36% 的联邦规则，州牌照和州上限要按放贷所在州另开。本次不填单一数字。"),
    ("UZ", "乌兹别克斯坦中央银行", "https://cbu.uz/", "https://cbu.uz/", "https://cbu.uz/", "https://cbu.uz/", "银行、小额信贷和外汇都从中央银行单开。"),
    ("VN", "越南国家银行", "https://www.sbv.gov.vn/", "https://www.sbv.gov.vn/", "https://www.sbv.gov.vn/", "https://www.sbv.gov.vn/", "银行和金融公司牌照在国家银行。民法利率上限和金融公司产品上限不是同一条，本次不填数字。"),
    ("YE", "也门中央银行", "https://www.centralbank.gov.ye/", "https://www.centralbank.gov.ye/", "https://www.centralbank.gov.ye/", "https://www.centralbank.gov.ye/", "亚丁和萨那机构并立时，以本次能打开的官网为准，并记下实际站点。"),
    ("ZA", "国家信贷监管局 NCR；汇率在南非储备银行", "https://www.ncr.org.za/", "https://www.ncr.org.za/", "https://www.ncr.org.za/", "https://www.resbank.co.za/", "信贷提供者登记和《国家信贷法》利率上限由 NCR 公布。汇出看储备银行。上限按产品档，本次不填数字。"),
    ("ZM", "赞比亚银行", "https://www.boz.zm/", "https://www.boz.zm/", "https://www.boz.zm/", "https://www.boz.zm/", "银行、非银和外汇都从赞比亚银行单开。"),
    ("ZW", "津巴布韦储备银行", "https://www.rbz.co.zw/", "https://www.rbz.co.zw/", "https://www.rbz.co.zw/", "https://www.rbz.co.zw/", "银行、微型金融和外汇都从储备银行单开。"),
]


def percentrank(peers: list[float], x: float | None) -> float | None:
    vals = [v for v in peers if v is not None and math.isfinite(v)]
    if x is None or len(vals) < 2:
        return None
    below = sum(1 for v in vals if v < x)
    equal = sum(1 for v in vals if v == x)
    if equal == 0:
        return None
    avg_rank = below + (equal + 1) / 2
    return (avg_rank - 1) / (len(vals) - 1) * 100


def debt_band(x: float | None) -> tuple[int | None, float | None]:
    if x is None:
        return None, None
    if x < 60:
        return 2, 100
    if x <= 90:
        return 1, 50
    return 0, 0


SP = ["AAA", "AA+", "AA", "AA-", "A+", "A", "A-", "BBB+", "BBB", "BBB-", "BB+", "BB", "BB-", "B+", "B", "B-", "CCC+", "CCC", "CCC-", "CC", "C", "SD", "D", "RD"]
MO = ["Aaa", "Aa1", "Aa2", "Aa3", "A1", "A2", "A3", "Baa1", "Baa2", "Baa3", "Ba1", "Ba2", "Ba3", "B1", "B2", "B3", "Caa1", "Caa2", "Caa3", "Ca", "C"]
IG_MAX = SP.index("BBB-")
BB_MAX = SP.index("BB-")


def notch_rank(token: str, scale: list[str]) -> int | None:
    token = token.strip().upper() if scale is SP else token.strip()
    if scale is SP:
        token = token.upper()
    if token in {"", "NR", "WD", "WR", "N/A", "NA", "-"}:
        return None
    try:
        return scale.index(token if scale is MO else token.upper())
    except ValueError:
        return None


def rating_band(rank: int | None) -> tuple[int | None, float | None, str]:
    if rank is None:
        return None, None, "没有可用的外币长期档，不把空白或 NR 写成确认无评级"
    if rank <= IG_MAX:
        return 2, 100, "投资级"
    if rank <= BB_MAX:
        return 1, 50, "BB 档"
    return 0, 0, "B 档及以下"


def parse_agency(path: Path) -> list[tuple[str, str]]:
    text = path.read_text(errors="replace")
    found = []
    for row in re.findall(r"<tr>(.*?)</tr>", text, flags=re.S):
        tds = re.findall(r"<td>(.*?)</td>", row, flags=re.S)
        if len(tds) < 5:
            continue
        name = unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", tds[0]))).replace("[+]", "").strip()
        match = re.search(r'class="padleft">\s*([^<]+)', tds[1])
        fc = unescape(match.group(1)).strip() if match else ""
        found.append((name, fc))
    return found


def norm_name(name: str) -> str:
    return name.replace("’", "'").strip().lower()


def load_peers() -> set[str]:
    wb = openpyxl.load_workbook(RULES, read_only=True, data_only=True)
    ws = wb["V761_C-Core政策利率连接器"]
    peers = set()
    rows = ws.iter_rows(values_only=True)
    next(rows)
    for row in rows:
        if row and row[0]:
            peers.add(str(row[0]).strip())
    return peers


def load_debt() -> dict[str, float]:
    out = {}
    with gzip.open(CACHE / "weo_2026oct_imfweo.csv.gz", "rt", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row["series_id"] == "GGXWDG_NGDP" and row["year"] == "2025" and row["value"]:
                out[row["entity_id"]] = float(row["value"])
    return out


def load_findex() -> dict[str, float]:
    out = {}
    with (CACHE / "GlobalFindexDatabase2025.csv").open(newline="", encoding="utf-8-sig") as handle:
        for row in csv.DictReader(handle):
            if row["year"] != "2024" or row["group"] != "all" or row["group2"] != "all":
                continue
            raw = (row.get("g20_any") or "").strip()
            if raw in {"", "NA", "na"}:
                continue
            out[row["codewb"]] = float(raw)
    return out


def probe(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=18, context=ssl.create_default_context()) as res:
            return f"{res.status} {res.geturl()}"
    except urllib.error.HTTPError as exc:
        return f"HTTP {exc.code}"
    except Exception as exc:
        return type(exc).__name__


def style_header(ws, ncol: int) -> None:
    for cell in ws[1]:
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(wrap_text=True, vertical="center")
    ws.auto_filter.ref = f"A1:{get_column_letter(ncol)}{ws.max_row}"
    ws.freeze_panes = "A2"
    ws.row_dimensions[1].height = 32


def paint_missing(ws, cols: list[int]) -> None:
    for row in ws.iter_rows(min_row=2):
        for idx in cols:
            value = row[idx - 1].value
            if value in (None, ""):
                row[idx - 1].fill = MISS_FILL


def main() -> None:
    score = json.loads((ROOT / "web/src/data/cashloanCScore.json").read_text())
    countries = score["countries"]
    peers = load_peers()
    debt = load_debt()
    findex = load_findex()
    abridged = {"DZA", "CHN", "IRN", "LBY", "MUS", "UKR"}

    sp = {norm_name(n): v for n, v in parse_agency(CACHE / "countryeconomy_ratings_standardandpoors.html")}
    mo = {norm_name(n): v for n, v in parse_agency(CACHE / "countryeconomy_ratings_moodys.html")}
    fi = {norm_name(n): v for n, v in parse_agency(CACHE / "countryeconomy_ratings_fitch.html")}
    by_iso_rating: dict[str, dict[str, str]] = {}
    unknown = []
    for source, table in (("sp", sp), ("mo", mo), ("fi", fi)):
        for name, notch in table.items():
            iso = RATING_ALIAS.get(name)
            if not iso:
                unknown.append(name)
                continue
            by_iso_rating.setdefault(iso, {})[source] = notch

    peer_pays = [findex[iso] for iso in sorted(peers) if iso in findex]
    print(f"debt 2025 countries {len(debt)}")
    print(f"findex numeric {len(findex)}; peer numeric {len(peer_pays)}")
    print(f"rating names not in desk map {len(set(unknown))}")

    wb = openpyxl.Workbook()
    note = wb.active
    note.title = "说明"
    notes = [
        "这四项目前都还没有写进站点综合分。债务和数字支付是按规则做的试算，评级是非官网试取，准入只登记官网。",
        "债务：规则要 IMF WEO GGXWDG_NGDP 的 2025 年一般政府总债务/GDP。官网全库 xlsx 直链返回 403，www.imf.org 页面 Access Denied。data.imf.org 的 Data Explorer 能打开该指标。安哥拉 2017 年页面读数 59.607，与本地这份 2026-11-10 imfweo 提取一致，所以 2025 年用这份提取做分析。",
        "提取文件：web/data/c-score-raw/weo_2026oct_imfweo.csv.gz。对照文件 web/data/c-score-raw/weo_2026oct_by_country.csv 来自 datasets/imf-world-economic-outlook，2026-10 版，债务四舍五入到 1 位，方向一致。",
        "分档：小于 60 为 2 分，60 到 90 含端点为 1 分，大于 90 为 0 分。标准分 = 原分 / 2 × 100。",
        "评级：试取 countryeconomy.com 的标普、穆迪、惠誉外币长期列，页面标题是 2026 清单。清单没有展望，也没有评级行动日期，所以不满足规则要求的 rating / outlook / action_date。NR、空白、WD 不写成确认无评级，也不记 0 分。这列不进入综合分。",
        "数字支付：世界银行 Global Findex 2025 国家级 CSV，列 g20_any，筛选 2024 年、group=all、group2=all。原值是 0–1 的比例，表里同时给出百分数。百分位只用规则连接器 217 个非汇总经济体里有读数的国家，算法与现有打分脚本的平均秩一致。高收入经济体很多是调查未问支付题，记为缺失，不补 0。阿尔及利亚、中国、伊朗、利比亚、毛里求斯、乌克兰是简版电话问卷，中国读数要单独看这个口径。",
        "准入：84 国各一行。登记主管机构、官网，以及牌照/外资、利率费用、汇出各自该打开的官方入口。本次不把旧文案里的利率数字回填成 A1/A2/A3。首页探测只说明这个网址当时能不能打开。",
    ]
    note.append(["项", "内容"])
    for i, line in enumerate(notes, 1):
        note.append([i, line])
    note.column_dimensions["A"].width = 8
    note.column_dimensions["B"].width = 140
    style_header(note, 2)

    debt_ws = wb.create_sheet("债务试算")
    debt_ws.append(["ISO2", "中文", "ISO3", "英文", "2025债务/GDP", "原分", "标准分试算", "来源", "是否写入综合分"])
    for iso2 in sorted(countries):
        row = countries[iso2]
        iso3 = row.get("iso3") or ""
        value = debt.get(iso3) if iso3 else None
        raw, std = debt_band(value)
        debt_ws.append([
            iso2, ZH.get(iso2, ""), iso3, row.get("name"),
            None if value is None else round(value, 3),
            raw, std,
            "IMF WEO October 2026 GGXWDG_NGDP，imfweo 提取，已用官网页面的安哥拉 2017 年读数核对",
            "否",
        ])
    for col, width in enumerate([10, 16, 10, 28, 16, 10, 14, 72, 16], 1):
        debt_ws.column_dimensions[get_column_letter(col)].width = width
    style_header(debt_ws, 9)
    paint_missing(debt_ws, [5, 6, 7])

    rate_ws = wb.create_sheet("评级试取")
    rate_ws.append(["ISO2", "中文", "标普外币长期", "穆迪外币长期", "惠誉外币长期", "孰低档", "档位", "原分试算", "标准分试算", "处理", "是否写入综合分"])
    for iso2 in sorted(countries):
        pack = by_iso_rating.get(iso2, {})
        ranks = []
        labels = []
        for key, scale in (("sp", SP), ("mo", MO), ("fi", SP)):
            token = pack.get(key, "")
            rank = notch_rank(token, scale) if token else None
            if rank is not None:
                ranks.append(rank)
                labels.append(token if key == "mo" else token.upper())
        if not ranks:
            raw, std, band = None, None, "清单没有可用外币长期档"
            lowest = ""
        else:
            worst = max(ranks)
            lowest = labels[ranks.index(worst)]
            raw, std, band = rating_band(worst)
        rate_ws.append([
            iso2, ZH.get(iso2, ""),
            pack.get("sp") or None, pack.get("mo") or None, pack.get("fi") or None,
            lowest or None, band, raw, std,
            "countryeconomy.com 2026 清单，非三家官网，无展望和行动日期",
            "否",
        ])
    for col, width in enumerate([10, 16, 16, 16, 16, 12, 28, 12, 14, 62, 16], 1):
        rate_ws.column_dimensions[get_column_letter(col)].width = width
    style_header(rate_ws, 11)
    paint_missing(rate_ws, [3, 4, 5, 8, 9])
    for row in rate_ws.iter_rows(min_row=2, min_col=11, max_col=11):
        row[0].fill = TRIAL_FILL

    pay_ws = wb.create_sheet("数字支付")
    pay_ws.append(["ISO2", "中文", "ISO3", "g20_any比例", "百分数", "同行百分位", "口径备注", "来源", "是否写入综合分"])
    for iso2 in sorted(countries):
        iso3 = countries[iso2].get("iso3") or ""
        value = findex.get(iso3) if iso3 else None
        pct = None if value is None else percentrank(peer_pays, value)
        remark = ""
        if not iso3:
            remark = "不在规则连接器，没有 ISO3"
        elif iso3 in abridged and value is not None:
            remark = "简版电话问卷，支付口径与完整问卷不完全相同"
        elif value is None:
            remark = "2024 年国家级表里 g20_any 为 NA。高收入经济体通常是问卷没有支付题；其他国家是这次调查没有这项读数"
        pay_ws.append([
            iso2, ZH.get(iso2, ""), iso3,
            None if value is None else round(value, 6),
            None if value is None else round(value * 100, 2),
            None if pct is None else round(pct, 2),
            remark,
            "Global Findex Database 2025，g20_any，2024，group=all",
            "否",
        ])
    for col, width in enumerate([10, 16, 10, 14, 12, 14, 52, 48, 16], 1):
        pay_ws.column_dimensions[get_column_letter(col)].width = width
    style_header(pay_ws, 9)
    paint_missing(pay_ws, [4, 5, 6])

    urls = []
    for item in ACCESS:
        urls.append(item[2])
    unique_urls = sorted(set(urls))
    status = {}
    with ThreadPoolExecutor(max_workers=12) as pool:
        futs = {pool.submit(probe, url): url for url in unique_urls}
        for fut in as_completed(futs):
            status[futs[fut]] = fut.result()
            print("url", futs[fut], status[futs[fut]][:80])

    acc = wb.create_sheet("准入官网")
    acc.append(["ISO2", "中文", "监管机构", "官网", "牌照与外资入口", "利率与费用入口", "汇出与外汇入口", "怎么取", "首页探测", "是否已打分"])
    order = {item[0]: item for item in ACCESS}
    missing_rows = [iso for iso in countries if iso not in order]
    if missing_rows:
        raise SystemExit(f"access rows missing: {missing_rows}")
    for iso2 in sorted(countries):
        _, agency, home, lic, rate, fx, how = order[iso2]
        acc.append([iso2, ZH.get(iso2, ""), agency, home, lic, rate, fx, how, status.get(home, ""), "否，本次只登记来源"])
        for cell in acc[acc.max_row]:
            cell.alignment = Alignment(wrap_text=True, vertical="top")
    for col, width in enumerate([10, 16, 42, 42, 46, 46, 36, 62, 42, 18], 1):
        acc.column_dimensions[get_column_letter(col)].width = width
    style_header(acc, 10)

    focus = wb.create_sheet("已投与重点")
    focus.append(["ISO2", "中文", "债务/GDP", "债务标准分", "评级孰低", "评级标准分", "数字支付%", "数字支付分位", "准入入口"])
    for iso2 in ["ID", "TH", "IN", "PH", "MX", "NG", "CN", "HK", "US"]:
        iso3 = countries[iso2].get("iso3") or ""
        value = debt.get(iso3)
        _, dstd = debt_band(value)
        pack = by_iso_rating.get(iso2, {})
        ranks = []
        labels = []
        for key, scale in (("sp", SP), ("mo", MO), ("fi", SP)):
            token = pack.get(key, "")
            rank = notch_rank(token, scale) if token else None
            if rank is not None:
                ranks.append(rank)
                labels.append(token if key == "mo" else token.upper())
        if ranks:
            worst = max(ranks)
            lowest = labels[ranks.index(worst)]
            _, rstd, _ = rating_band(worst)
        else:
            lowest, rstd = None, None
        pay = findex.get(iso3)
        focus.append([
            iso2, ZH.get(iso2, ""),
            None if value is None else round(value, 3), dstd,
            lowest, rstd,
            None if pay is None else round(pay * 100, 2),
            None if pay is None else round(percentrank(peer_pays, pay), 2),
            order[iso2][2],
        ])
    for col, width in enumerate([10, 12, 14, 14, 12, 14, 14, 14, 36], 1):
        focus.column_dimensions[get_column_letter(col)].width = width
    style_header(focus, 9)
    for row in focus.iter_rows(min_row=2, min_col=5, max_col=6):
        for cell in row:
            cell.fill = TRIAL_FILL

    wb.save(OUT)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
