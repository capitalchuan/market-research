#!/usr/bin/env python3
"""Write C-A official preferred inputs into the score workbook.

Values are filled only from opened official text or the policy-rate connector.
A regulator homepage is a source, not a value. This sheet does not change scores.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
RULES = ROOT / "CHUAN_C卡现金贷综合评分规则_V7_7_4.xlsx"
DOSSIER = ROOT / "web" / "data" / "access-sources"
OUT_XLSX = ROOT / "现金贷国家C卡_数据与打分.xlsx"
CENSUS = ROOT / "web" / "data" / "c-score-raw" / "a1-census" / "summary.json"
OBS = "2026-12-17"
SHEET = "C-Access"

FIELDS = [
    ("foreign_equity_cap_pct", "外资持股上限"),
    ("direct_lending_allowed", "能否直接放贷"),
    ("license_status", "牌照状态"),
    ("apr_cap_pct", "利率上限"),
    ("fee_cap_pct", "费用上限"),
    ("policy_rate_pct", "政策利率"),
    ("repatriation_allowed", "能否汇出"),
    ("withholding_tax_pct", "预提税"),
    ("hedge_cost_pct", "对冲成本"),
    ("transfer_fee_pct", "汇款费用"),
]

# Readings taken from opened official text on 2026-12-18.
# A blank value means the text was read and still does not yield that field.
OVERRIDES = {
    ("PH", "apr_cap_pct"): {
        "value": None,
        "status": "已定位，本次打开返回 403",
        "source": "央行第 1133 号通函 https://www.bsp.gov.ph/Regulations/Issuances/2021/1133.pdf 于 2026-12-18 返回 403，本地保存的不是 PDF。利率上限未摘出。",
    },
    ("PH", "fee_cap_pct"): {
        "value": None,
        "status": "已定位，本次打开返回 403",
        "source": "费用上限和利率上限在同一类通函里。第 1133 号通函本次返回 403，费用上限未摘出。",
    },
    ("PH", "repatriation_allowed"): {
        "value": None,
        "status": "已定位，本次打开返回 403",
        "source": "央行外汇交易监管手册 https://www.bsp.gov.ph/Regulations/MORFXT/MORFXT.pdf 于 2026-12-18 返回 403。能否汇出未摘出。",
    },
    ("PH", "foreign_equity_cap_pct"): {
        "value": 100,
        "status": "已摘出",
        "source": (
            "共和国法第10881号，Lawphil 转载页（官报和参议院页面返回 403）。"
            "第5条：放贷公司可由外国国民持有至 100%。第6条：融资公司可由外国国民持有至 100%。"
            "银行不在这条法律内。土地例外括号里的 (46%) 与 forty 不一致，不采用。"
            "本地副本 web/data/access-sources/_raw/PH/ra10881-lawphil.html"
        ),
    },
    ("TH", "apr_cap_pct"): {
        "value": 25,
        "status": "已摘出",
        "source": (
            "泰国银行利率表，公告 สนส. 12/2563（2020-07-31）。"
            "无担保个人贷向消费者收取的利息、罚息、服务费或任何费用，按有效利率合计不超过每年 25%。"
            "以车辆登记为担保的是 24%，不并入这一项。Nano、信用卡、汽车租购是其他产品。"
            "本地副本 web/data/access-sources/_raw/TH/interest.pdf"
        ),
    },
    ("TH", "fee_cap_pct"): {
        "value": None,
        "status": "已读原文，费用含在合计利率内，不单列",
        "source": "同上 สนส. 12/2563。费用已经含在每年 25% 的合计有效利率里，不另填 fee_cap_pct。",
    },
    ("HK", "apr_cap_pct"): {
        "value": 48,
        "status": "公报已读，条例正文未复核",
        "source": (
            "政府新闻处 2022-12-29 公报 https://www.info.gov.hk/gia/general/202212/29/P2022122800417.htm 。"
            "自 2022-12-30 起，《放债人条例》第163章法定利率上限由每年 60% 改为每年 48%。"
            "电子法例英文页没有第24条正文。36% 是法院可重开交易的推定，不是第二个上限。"
            "财经事务及库务局的立法会摘要不是条例正文。"
        ),
    },
    ("ID", "foreign_equity_cap_pct"): {
        "value": None,
        "status": "已读原文，不是全国单一上限",
        "source": (
            "OJK POJK 40/2024 Pasal 3(6)。对象是信息科技联合融资平台的实缴资本："
            "政府条例生效前，外资直接或间接持股不得超过 85%；已持牌且之后不变更股权的可以维持原比例。"
            "银行和多融公司不在这份规章。不填成全国单一的 foreign_equity_cap_pct。"
            "本地副本 web/data/access-sources/_raw/ID/pojk40.pdf"
        ),
    },
    ("ID", "direct_lending_allowed"): {
        "value": None,
        "status": "已读原文，未形成是否字段",
        "source": "POJK 40/2024 把资金提供方和资金接受方分开，并定义了以平台名义开立的托管账户。没有摘出平台能否用自有资本直接放贷。",
    },
    ("ID", "repatriation_allowed"): {
        "value": None,
        "status": "已读原文，不是是否字段",
        "source": (
            "印尼央行 PBI 9/2024《外汇往来管理》。居民可以自由持有和使用外汇，"
            "央行可以就汇回、结汇或转换另定规则。不是 repatriation_allowed 的是或否。"
            "本地副本 web/data/access-sources/_raw/ID/pbi9-2024.pdf"
        ),
    },
    ("IN", "direct_lending_allowed"): {
        "value": None,
        "status": "已读原文，未形成是否字段",
        "source": (
            "印度储备银行《数字贷款方向》2025-05-08，RBI/2025-26/36。"
            "除联合放贷和指定用途外，款项不得拨到贷款服务商等第三方账户。放贷机构是银行或 NBFC。"
            "没有形成能否直接放贷的是或否。本地副本 web/data/access-sources/_raw/IN/rbi-12848.html"
        ),
    },
    ("IN", "apr_cap_pct"): {
        "value": None,
        "status": "已读原文，没有单一法定上限",
        "source": "同上 2025 年方向。APR 指向 2024-04-15 关键事实声明通函，要求披露，没有单一法定上限。不把“没有上限”写成 0。",
    },
    ("IN", "fee_cap_pct"): {
        "value": None,
        "status": "已读原文，没有单一法定上限",
        "source": "同上 2025 年方向。没有单独的法定费用上限。",
    },
}


def normalize_status(text: str) -> str:
    if text.startswith("已有原始值"):
        return "已有原始值"
    if text.startswith("已定位"):
        return "已定位未摘出"
    if text.startswith("只有"):
        return "只有入口"
    if text.startswith("没有"):
        return "没有官方序列"
    return text or "未摘出"


def parse_dossier(iso2: str) -> dict[str, dict]:
    path = DOSSIER / f"{iso2}.md"
    text = path.read_text(encoding="utf-8") if path.exists() else ""
    found = {}
    for field_id, _label in FIELDS:
        match = re.search(
            rf"### [^\n]* `{field_id}`\n+- 状态：(.+)\n- 参数值：(.+)\n- 来源链：(.+)",
            text,
        )
        if not match:
            found[field_id] = {"value": None, "status": "档案里没有这一项", "source": ""}
            continue
        status, value, source = match.groups()
        status_text = normalize_status(status.strip())
        source_text = source.strip()
        # “没有官方序列”只用于对冲成本和汇款费用。来源句以“没有”开头的入口仍是入口。
        if status_text == "没有官方序列" and "没有官方统计序列" not in source_text:
            status_text = "只有入口"
        found[field_id] = {
            "value": None if value.strip() in ("", "未摘出") else value.strip(),
            "status": status_text,
            "source": source_text,
        }
    return found


def load_policy_rates() -> dict[str, dict]:
    wb = openpyxl.load_workbook(RULES, data_only=True, read_only=True)
    ws = wb["V761_C-Core政策利率连接器"]
    header = [c.value for c in next(ws.iter_rows(min_row=1, max_row=1))]
    idx = {name: header.index(name) for name in header}
    rates = {}
    for row in ws.iter_rows(min_row=2, values_only=True):
        iso3 = row[idx["ISO3"]]
        if not iso3:
            continue
        date = row[idx["日期"]]
        rates[iso3] = {
            "iso2": row[idx["ISO2"]] or "",
            "rate": row[idx["可用政策利率"]],
            "date": "" if date is None else str(date)[:10],
            "source": row[idx["选择来源"]] or "",
            "tool": row[idx["工具/机构"]] or "",
            "coverage": row[idx["覆盖状态"]] or "",
        }
    wb.close()
    return rates


def countries_from_score(wb) -> list[dict]:
    ws = wb["综合分"]
    rows = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row[0]:
            continue
        rows.append({"iso2": row[0], "iso3": row[1] or "", "name": row[2] or row[0]})
    return rows


def policy_cell(iso3: str, rates: dict[str, dict]) -> dict:
    row = rates.get(iso3)
    if row is None:
        return {
            "value": None,
            "status": "不在政策利率连接器内",
            "source": "规则表 V761_C-Core政策利率连接器没有这个经济体。不用拆借或国债收益率代替。",
        }
    source = (
        f"规则表 V761_C-Core政策利率连接器。观察日 {OBS}。"
        f"选择来源：{row['source']}。工具/机构：{row['tool']}。"
        f"日期：{row['date']}。覆盖状态：{row['coverage']}。"
    )
    rate = row["rate"]
    if isinstance(rate, (int, float)) and not isinstance(rate, bool):
        return {"value": float(rate), "status": "已摘出", "source": source}
    return {"value": None, "status": "连接器无读数", "source": source}


def build_rows(countries: list[dict], rates: dict[str, dict]) -> list[dict]:
    rows = []
    for country in countries:
        iso2 = country["iso2"]
        fields = parse_dossier(iso2)
        fields["policy_rate_pct"] = policy_cell(country["iso3"], rates)
        for (key_iso, field_id), override in OVERRIDES.items():
            if key_iso == iso2:
                fields[field_id] = dict(override)
        if iso2 == "MX":
            for field_id in ("foreign_equity_cap_pct", "direct_lending_allowed"):
                current = fields[field_id]
                fields[field_id] = {
                    "value": None,
                    "status": "已定位，本次打开超时",
                    "source": current["source"] + " 2026-12-18 打开超时，没有摘出参数。",
                }
        rows.append({**country, "fields": fields})
    return rows


GROUPS = [
    ("C-A1", "1F4E79", [
        ("foreign_equity_cap_pct", "foreign_equity_cap_pct"),
        ("direct_lending_allowed", "direct_lending_allowed"),
        ("license_status", "license_status"),
    ]),
    ("C-A2", "0F6E56", [
        ("APR_cap_pct", "apr_cap_pct"),
        ("fee_cap_pct", "fee_cap_pct"),
        ("policy_rate_pct", "policy_rate_pct"),
    ]),
    ("C-A3", "5C4B8A", [
        ("repatriation_allowed", "repatriation_allowed"),
        ("withholding_tax_pct", "withholding_tax_pct"),
        ("hedge_cost_pct", "hedge_cost_pct"),
        ("transfer_fee_pct", "transfer_fee_pct"),
    ]),
]


STORE_GROUP = ("商店", "B85C38", [
    ("iPhone个数", "iphone_count"),
    ("iPhone下载量", "iphone_downloads"),
    ("Google Play个数", "google_count"),
    ("Google Play下载量", "google_downloads"),
])


PLAY_CHART = ROOT / "web" / "data" / "c-score-raw" / "play-chart" / "summary.json"


def load_census() -> dict[str, dict]:
    if not CENSUS.exists():
        return {}
    return {row["iso2"]: row for row in json.loads(CENSUS.read_text(encoding="utf-8"))}


def load_play_chart() -> dict[str, dict]:
    if not PLAY_CHART.exists():
        return {}
    return {row["iso2"]: row for row in json.loads(PLAY_CHART.read_text(encoding="utf-8"))}


def store_fields(iso2: str, census: dict[str, dict], play: dict[str, dict]) -> dict[str, dict]:
    row = census.get(iso2) or {}
    complete = bool(row.get("complete"))
    count = row.get("appCount")
    if complete and isinstance(count, int):
        iphone_count = {
            "value": count,
            "status": "已摘出",
            "source": (
                "2026-12-18 iTunes Search。country 为该国，五个英文词："
                "personal loan、cash loan、instant loan、payday loan、online loan。"
                "只留 Finance 且通过现金贷筛选的应用，按 trackId 去重。"
                + ("结果为 0 只表示这组英文查询没有留下应用，不是该国没有现金贷应用。" if count == 0 else "")
            ),
        }
    else:
        errors = "；".join(row.get("errors") or []) or "没有普查记录"
        iphone_count = {"value": None, "status": "", "source": f"App Store 查询没有完成。{errors}"}
    chart = play.get(iso2) or {}
    if chart.get("ok") and isinstance(chart.get("kept"), int):
        kept = chart["kept"]
        chart_count = chart.get("chartCount")
        google_count = {
            "value": kept,
            "status": "已摘出",
            "source": (
                f"2026-12-18 Google Play 金融免费榜。接口 vyAe2，gl={iso2}，"
                "collection=topselling_free，category=FINANCE，请求 200 个。"
                f"榜单返回 {chart_count} 个应用，按名称去掉银行、钱包、信用卡、保险、交易和计算器后留下 {kept} 个。"
                "这是该国金融免费榜上的个数，不是全市场个数。"
                "开发者名称里带 bank、banco、banca 的应用被去掉。"
                + ("留下 0 个只说明这张榜上没有通过筛选的应用，不是该国没有现金贷。" if kept == 0 else "")
            ),
        }
        floors = chart.get("withFloor")
        total = chart.get("installFloor")
        if isinstance(floors, int) and floors > 0 and isinstance(total, int):
            missing = kept - floors
            google_downloads = {
                "value": total,
                "status": "已摘出",
                "source": (
                    f"上述留下的应用里，{floors} 个带有安装档，下限合计 {total}。"
                    "10,000,000+ 记 10000000。这是各应用的全球累计安装下限，不是该国单独的下载量。"
                    + (f"另外 {missing} 个没有安装档，不计入，也不当 0。" if missing else "留下的应用都有安装档。")
                ),
            }
        else:
            google_downloads = {
                "value": None,
                "status": "",
                "source": "没有留下带安装档的现金贷应用，下载量不写成 0。",
            }
    else:
        error = chart.get("error") or "没有榜单记录"
        google_count = {
            "value": None,
            "status": "",
            "source": f"金融免费榜没有取到（{error}）。不写成 0。",
        }
        google_downloads = {
            "value": None,
            "status": "",
            "source": "金融免费榜没有取到，下载量不写成 0。",
        }
    return {
        "iphone_count": iphone_count,
        "iphone_downloads": {
            "value": None,
            "status": "",
            "source": "App Store 公开搜索接口没有下载量，不估算。",
        },
        "google_count": google_count,
        "google_downloads": google_downloads,
    }


def add_official_sheet(wb) -> list[dict]:
    for name in (SHEET, "官方首选输入"):
        if name in wb.sheetnames:
            del wb[name]
    ws = wb.create_sheet(SHEET, 2)
    header_font = Font(color="FFFFFF", bold=True)
    input_font = Font(color="0000FF")
    miss_fill = PatternFill("solid", fgColor="FFF2CC")
    center = Alignment(horizontal="center", vertical="center", wrap_text=True)
    wrap = Alignment(vertical="center", wrap_text=True)
    value_groups = list(GROUPS) + [STORE_GROUP]
    columns = [(header, key) for _group, _color, pairs in value_groups for header, key in pairs]

    ws.merge_cells("A1:C1")
    id_cell = ws.cell(1, 1, "国家")
    id_cell.fill = PatternFill("solid", fgColor="1F4E79")
    id_cell.font = header_font
    id_cell.alignment = center
    for col, title in enumerate(("ISO2", "ISO3", "经济体"), 1):
        cell = ws.cell(2, col, title)
        cell.fill = PatternFill("solid", fgColor="1F4E79")
        cell.font = header_font
        cell.alignment = center

    col = 4
    for group, color, pairs in value_groups:
        fill = PatternFill("solid", fgColor=color)
        ws.merge_cells(start_row=1, start_column=col, end_row=1, end_column=col + len(pairs) - 1)
        group_cell = ws.cell(1, col, group)
        group_cell.fill = fill
        group_cell.font = header_font
        group_cell.alignment = center
        for offset, (header, _key) in enumerate(pairs):
            cell = ws.cell(2, col + offset, header)
            cell.fill = fill
            cell.font = header_font
            cell.alignment = center
        col += len(pairs)
    source_start = col
    for group, color, pairs in value_groups:
        fill = PatternFill("solid", fgColor=color)
        ws.merge_cells(start_row=1, start_column=col, end_row=1, end_column=col + len(pairs) - 1)
        group_cell = ws.cell(1, col, f"{group} 来源")
        group_cell.fill = fill
        group_cell.font = header_font
        group_cell.alignment = center
        for offset, (header, _key) in enumerate(pairs):
            cell = ws.cell(2, col + offset, f"{header} 来源")
            cell.fill = fill
            cell.font = header_font
            cell.alignment = center
        col += len(pairs)

    rates = load_policy_rates()
    census = load_census()
    play = load_play_chart()
    countries = countries_from_score(wb)
    built = build_rows(countries, rates)
    for country in built:
        country["fields"].update(store_fields(country["iso2"], census, play))
    for r, country in enumerate(built, 3):
        ws.cell(r, 1, country["iso2"]).font = input_font
        ws.cell(r, 2, country["iso3"]).font = input_font
        ws.cell(r, 3, country["name"]).font = input_font
        for offset, (_header, key) in enumerate(columns):
            item = country["fields"][key]
            value_cell = ws.cell(r, 4 + offset, item["value"])
            value_cell.alignment = center
            source_text = item["source"]
            if item["status"] and item["status"] != "已摘出":
                source_text = f"{item['status']}。{source_text}"
            source_cell = ws.cell(r, source_start + offset, source_text)
            source_cell.alignment = wrap
            if isinstance(item["value"], (int, float)) and not isinstance(item["value"], bool):
                value_cell.number_format = "#,##0" if key in ("iphone_count", "google_count", "google_downloads") else "0.##"
                value_cell.font = input_font
            elif item["value"] is None:
                value_cell.fill = miss_fill
        ws.row_dimensions[r].height = 32

    last_col = get_column_letter(source_start + len(columns) - 1)
    ws.freeze_panes = "D3"
    ws.auto_filter.ref = f"A2:{last_col}{2 + len(built)}"
    ws.column_dimensions["A"].width = 10
    ws.column_dimensions["B"].width = 10
    ws.column_dimensions["C"].width = 28
    for offset, (header, _key) in enumerate(columns):
        ws.column_dimensions[get_column_letter(4 + offset)].width = 24 if header.startswith(("iPhone", "Google")) else 26
        ws.column_dimensions[get_column_letter(source_start + offset)].width = 42
    ws.row_dimensions[1].height = 22
    ws.row_dimensions[2].height = 32
    ws.sheet_properties.tabColor = "1F4E79"
    return built


def main():
    wb = openpyxl.load_workbook(OUT_XLSX)
    built = add_official_sheet(wb)
    note = wb["计算说明"]
    line = "C-Access 页的 Google Play 个数和下载量来自 2026-12-18 该国金融免费榜。综合分里的 E 用这两列。iPhone 个数不进入 E，iPhone 没有公开下载量。下载量是全球安装档下限，不是该国单独下载量，也不是全市场个数。"
    previous = {
        "C-A 官方首选输入见「官方首选输入」。参数值只来自已打开的原文和政策利率连接器。监管首页不是参数值。这页不改综合分。",
        "C-Access 页在官方首选输入后单列 iPhone 个数、iPhone 下载量、Google Play 个数、Google Play 下载量。iPhone 个数是 2026-12-18 的 App Store 英文查询。iPhone 没有公开下载量。Google Play 没有独立的该国应用个数；下载量只填写标题回查得到的安装档下限。这页不改综合分。",
        "C-Access 页在官方首选输入后单列 iPhone 个数、iPhone 下载量、Google Play 个数、Google Play 下载量。iPhone 个数是 2026-12-18 的 App Store 英文查询。iPhone 没有公开下载量。Google Play 个数和下载量来自 2026-12-18 该国金融免费榜，去掉银行、钱包和非信贷后计数；下载量是这些应用的全球安装档下限合计，不是该国单独下载量，也不是全市场个数。榜没有取到的留空。这页不改综合分。",
        line,
    }
    replaced = False
    for i in range(1, note.max_row + 1):
        if note.cell(i, 1).value in previous:
            note.cell(i, 1, line)
            replaced = True
    if not replaced:
        note.cell(note.max_row + 1, 1, line)
    wb.save(OUT_XLSX)
    filled = {label: 0 for _field_id, label in FIELDS}
    for country in built:
        for field_id, label in FIELDS:
            if country["fields"][field_id]["value"] is not None:
                filled[label] += 1
    print("countries", len(built))
    for label, count in filled.items():
        print(f"  {label}: {count}")


if __name__ == "__main__":
    main()
