"""Write one access-parameter dossier per desk country.

Each file keeps the source chain. A regulator homepage is an entry, not a value.
Numbers are copied only when a cell already says the raw value is in hand,
or when the policy-rate connector has a numeric rate. Located statutes stay
unextracted until the original file is opened.
"""

from __future__ import annotations

import importlib.util
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / "缺失数据源_补齐记录.xlsx"
RULES = ROOT / "CHUAN_C卡现金贷综合评分规则_V7_7_4.xlsx"
OUT = ROOT / "web" / "data" / "access-sources"
BUILT = "2026-12-18"

PARAMS = [
    ("foreign_equity_cap_pct", "外资持股上限"),
    ("direct_lending_allowed", "能否直接放贷"),
    ("license_status", "牌照状态"),
    ("app_count", "App个数"),
    ("installs_m", "安装量"),
    ("fad_counts", "F/A/D"),
    ("apr_cap_pct", "利率上限"),
    ("fee_cap_pct", "费用上限"),
    ("policy_rate_pct", "政策利率"),
    ("repatriation_allowed", "能否汇出"),
    ("withholding_tax_pct", "预提税"),
    ("hedge_cost_pct", "对冲成本"),
    ("transfer_fee_pct", "汇款费用"),
]


def load_access():
    path = Path(__file__).resolve().parent / "build_missing_source_pack.py"
    spec = importlib.util.spec_from_file_location("missing_pack", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return {row[0]: row for row in mod.ACCESS}


def classify(text: str) -> str:
    if text.startswith("已有原始值"):
        return "已有原始值"
    if text.startswith("已定位"):
        return "已定位原文，尚未摘成参数值"
    if text.startswith("没有"):
        return "没有这项原始数"
    return "只有监管入口，尚未打开原文"


def policy_rates():
    wb = openpyxl.load_workbook(RULES, data_only=True)
    ws = wb["V761_C-Core政策利率连接器"]
    rows = list(ws.iter_rows(values_only=True))
    header = rows[0]
    idx = {name: header.index(name) for name in header if name}
    out = {}
    for row in rows[1:]:
        iso2 = row[idx["ISO2"]]
        if not iso2:
            continue
        out[iso2] = {
            "rate": row[idx["可用政策利率"]],
            "date": row[idx["日期"]],
            "source": row[idx["选择来源"]],
            "tool": row[idx["工具/机构"]],
            "status": row[idx["覆盖状态"]],
        }
    return out


def sheet_rows():
    wb = openpyxl.load_workbook(PACK, data_only=True)
    ws = wb["各国参数来源"]
    rows = list(ws.iter_rows(values_only=True))
    header = list(rows[0])
    parsed = []
    for row in rows[1:]:
        if not row[0]:
            continue
        parsed.append({header[i]: row[i] for i in range(len(header))})
    return parsed


def fmt_rate(rate) -> str:
    if rate is None or rate == "":
        return "无"
    if isinstance(rate, float) and rate.is_integer():
        return f"{int(rate)}%"
    return f"{rate}%"


def render(row: dict, access: tuple, rate: dict | None) -> str:
    iso2 = row["ISO2"]
    name = row["中文"]
    counts = {"已有原始值": 0, "已定位原文，尚未摘成参数值": 0, "没有这项原始数": 0, "只有监管入口，尚未打开原文": 0}
    blocks = []
    for key, label in PARAMS:
        text = str(row.get(label) or "").strip()
        status = classify(text)
        counts[status] += 1
        value = "未摘出"
        if key == "policy_rate_pct" and rate and isinstance(rate.get("rate"), (int, float)):
            value = fmt_rate(rate["rate"])
            status = "已有原始值"
        elif status == "已有原始值":
            value = "见下来源链，不在本档另造一个数"
        extra = ""
        if key == "policy_rate_pct" and rate:
            when = rate.get("date") or ""
            if hasattr(when, "isoformat"):
                when = when.isoformat()[:10]
            extra = (
                "\n规则连接器摘录（观察日 2026-12-17，本次没有再向该国央行重下）：\n"
                f"- 工具/机构：{rate.get('tool') or '无'}\n"
                f"- 选择来源：{rate.get('source') or '无'}\n"
                f"- 日期：{when or '无'}\n"
                f"- 可用政策利率：{fmt_rate(rate.get('rate'))}\n"
                f"- 覆盖状态：{rate.get('status') or '无'}\n"
            )
        blocks.append(
            f"### {label} `{key}`\n\n"
            f"- 状态：{status}\n"
            f"- 参数值：{value}\n"
            f"- 来源链：{text}\n"
            f"{extra}"
            "- 本次打开的原文：还没有。监管首页不算原文。\n"
        )
    # policy rate status may have been upgraded after the count
    if rate and isinstance(rate.get("rate"), (int, float)):
        # recount policy if the sheet text was not already 已有原始值
        sheet_status = classify(str(row.get("政策利率") or ""))
        if sheet_status != "已有原始值":
            counts[sheet_status] -= 1
            counts["已有原始值"] += 1
    agency, home, license_url, rate_url, fx_url, note = access[1:]
    lines = [
        f"# {name}（{iso2}）准入参数",
        "",
        f"- 建档日期：{BUILT}",
        "- 规则观察日：2026-12-17",
        f"- 监管机构：{agency}",
        f"- 官网：{home}",
        f"- 牌照与外资入口：{license_url}",
        f"- 利率与费用入口：{rate_url}",
        f"- 汇出与外汇入口：{fx_url}",
        f"- 建档说明：{note}",
        "",
        "参数值只在打开原始文件并摘出原文后填写。监管首页、法律索引和旧文案都不是参数值。",
        "对冲成本和汇款费用没有官方统计序列，不借用世界银行侨汇价格。",
        "本档不改综合分。三项准入要等各自的原始参数齐了，才按规则重算。",
        "",
        "## 参数计数",
        "",
        f"- 已有原始值：{counts['已有原始值']}",
        f"- 已定位原文、尚未摘成参数值：{counts['已定位原文，尚未摘成参数值']}",
        f"- 只有监管入口：{counts['只有监管入口，尚未打开原文']}",
        f"- 没有这项原始数：{counts['没有这项原始数']}",
        "",
        "## 逐项来源",
        "",
        *blocks,
    ]
    return "\n".join(lines).rstrip() + "\n"


def main():
    access = load_access()
    rates = policy_rates()
    OUT.mkdir(parents=True, exist_ok=True)
    index = [
        "# 准入参数分国档案",
        "",
        f"建档日期：{BUILT}",
        "",
        "每个国家一个文件。文件前半是来源链，文末才是这次打开原文后的摘录。",
        "已定位的法规还要打开原文后才摘数字。综合分没有用这批档案改写。",
        "2026-12-18 已把原文摘录写进文末的国家：印尼、泰国、菲律宾、印度、香港。墨西哥只记录了众议院站点超时，没有摘出参数。",
        "",
        "| 代码 | 国家 | 已有原始值 | 已定位未摘出 | 只有入口 | 没有原始数 |",
        "| --- | --- | ---: | ---: | ---: | ---: |",
    ]
    n = 0
    for row in sheet_rows():
        iso2 = row["ISO2"]
        text = render(row, access[iso2], rates.get(iso2))
        opened = OUT / "_opened" / f"{iso2}.md"
        if opened.exists():
            text = text.replace(
                "- 本次打开的原文：还没有。监管首页不算原文。\n",
                "- 本次打开的原文：如果文末有这一项的摘录，以文末为准。文末没有摘录的，这项仍然未摘出。监管首页不算原文。\n",
            )
            text = text.rstrip() + "\n\n" + opened.read_text(encoding="utf-8").rstrip() + "\n"
        path = OUT / f"{iso2}.md"
        path.write_text(text, encoding="utf-8")
        n += 1
        # recount from rendered statuses to keep the index honest
        got = text.count("- 状态：已有原始值")
        located = text.count("- 状态：已定位原文，尚未摘成参数值")
        entry = text.count("- 状态：只有监管入口，尚未打开原文")
        missing = text.count("- 状态：没有这项原始数")
        index.append(f"| {iso2} | {row['中文']} | {got} | {located} | {entry} | {missing} |")
    (OUT / "索引.md").write_text("\n".join(index) + "\n", encoding="utf-8")
    print("wrote", n, "dossiers", OUT)


if __name__ == "__main__":
    main()
