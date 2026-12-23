#!/usr/bin/env python3
"""Read 84国消费信贷排名.xlsx the same way the cash-loan server did.

Excel stays the source of truth. Rank formulas are evaluated here.
This module does not fetch new apps or rewrite the workbook.
"""
from __future__ import annotations

import re
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
XLSX = ROOT / "84国消费信贷排名.xlsx"

HEADER_MARKS = {"名次", "运营商", "应用", "已披露余额", "材料", "目录序"}
SKIP_TITLES = {"数据来源"}


def cell_text(value):
    if value is None:
        return ""
    if isinstance(value, float):
        if value.is_integer():
            return str(int(value))
        return f"{value:.6f}".rstrip("0").rstrip(".")
    return str(value).strip()


def is_formula(value):
    return isinstance(value, str) and value.startswith("=")


def looks_header(values):
    texts = [cell_text(v) for v in values if cell_text(v)]
    if len(texts) < 2:
        return False
    if any(is_formula(v) or isinstance(v, (int, float)) for v in values[:4]):
        return False
    return any(t in HEADER_MARKS for t in texts)


def section_title(values):
    filled = [(i, cell_text(v)) for i, v in enumerate(values) if cell_text(v)]
    if len(filled) != 1 or filled[0][0] != 0:
        return None
    text = filled[0][1]
    if text in SKIP_TITLES or text in HEADER_MARKS:
        return None
    if len(text) < 8:
        return None
    return text


def format_value(header, value):
    if value is None or value == "":
        return ""
    if is_formula(value):
        return ""
    if isinstance(value, float) and "环比" in header:
        return f"{value * 100:.2f}%"
    if isinstance(value, (int, float)):
        number = float(value)
        if number.is_integer():
            return f"{int(number):,}"
        text = f"{number:,.3f}".rstrip("0").rstrip(".")
        return text
    return cell_text(value)


def compute_ranks(rows, formula_sample):
    match = re.search(r"\$([A-Z]+)\$(\d+):\$[A-Z]+\$(\d+)", formula_sample or "")
    if not match:
        return
    col = match.group(1)
    start = int(match.group(2))
    end = int(match.group(3))
    indexed = []
    for row in rows:
        excel_row = row["_excel_row"]
        if start <= excel_row <= end:
            raw = row["_raw"].get(col)
            if isinstance(raw, (int, float)):
                indexed.append((excel_row, raw))
    for row in rows:
        excel_row = row["_excel_row"]
        raw = row["_raw"].get(col)
        if not isinstance(raw, (int, float)):
            continue
        if not (start <= excel_row <= end):
            continue
        bigger = sum(1 for _, other in indexed if other > raw)
        row["cells"]["名次"] = str(bigger + 1)


def load_book(path: Path | None = None):
    xlsx = path or XLSX
    wb = load_workbook(xlsx, data_only=False)
    countries = []
    index = wb["目录"]
    for r in range(5, index.max_row + 1):
        name = index.cell(r, 1).value
        if not name or name == "合计":
            continue
        outstanding = index.cell(r, 3).value
        countries.append({
            "name": name,
            "code": index.cell(r, 2).value or "",
            "outstanding": outstanding if isinstance(outstanding, (int, float)) else None,
            "method": index.cell(r, 4).value or "",
            "summary": index.cell(r, 5).value or "",
        })
    regions = []
    region_of = {}
    if "地区" in wb.sheetnames:
        ws = wb["地区"]
        buckets = {}
        for r in range(2, ws.max_row + 1):
            region = ws.cell(r, 1).value
            order = ws.cell(r, 2).value or 99
            name = ws.cell(r, 3).value
            focus = ws.cell(r, 5).value == "是"
            if not region or not name:
                continue
            buckets.setdefault(region, {"name": region, "order": order, "focus": focus, "names": []})
            buckets[region]["names"].append(name)
            buckets[region]["focus"] = buckets[region]["focus"] or focus
            region_of[name] = region
        regions = sorted(buckets.values(), key=lambda item: item["order"])
    alias = {}
    if "审校对照" in wb.sheetnames:
        ws = wb["审校对照"]
        for r in range(2, ws.max_row + 1):
            src = ws.cell(r, 1).value
            dst = ws.cell(r, 2).value
            if src and dst:
                alias[src] = dst
    review = {}
    if "东南亚审校" in wb.sheetnames:
        ws = wb["东南亚审校"]
        for r in range(5, ws.max_row + 1):
            country = ws.cell(r, 1).value
            subject = ws.cell(r, 2).value
            if not country or not subject:
                continue
            if country in ("审校后不写进名次", "下一轮各补一个缺口"):
                break
            key = alias.get(country, country)
            review.setdefault(key, [])
            url = cell_text(ws.cell(r, 7).value)
            review[key].append({
                "subject": cell_text(subject),
                "content": cell_text(ws.cell(r, 3).value),
                "asof": cell_text(ws.cell(r, 4).value),
                "why": cell_text(ws.cell(r, 5).value),
                "limit": cell_text(ws.cell(r, 6).value),
                "url": url if url.startswith("http") else "",
            })
    parsed = {item["name"]: parse_country(wb[item["name"]]) for item in countries if item["name"] in wb.sheetnames}
    return {"countries": countries, "regions": regions, "region_of": region_of, "review": review, "parsed": parsed}


def parse_country(ws):
    notes = []
    market = ""
    sections = []
    sources = []
    current = None
    mode = "body"
    headers = []
    for r in range(1, ws.max_row + 1):
        values = [ws.cell(r, c).value for c in range(1, min(ws.max_column, 14) + 1)]
        texts = [cell_text(v) for v in values]
        if not any(texts):
            continue
        first = texts[0]
        if first == "数据来源":
            mode = "sources"
            current = None
            continue
        if mode == "sources":
            if first in ("材料", "用途"):
                continue
            url = ""
            explain = texts[1] if len(texts) > 1 else ""
            link = texts[2] if len(texts) > 2 else ""
            if link.startswith("http"):
                url = link
            elif explain.startswith("http"):
                url = explain
                explain = ""
            sources.append({"material": first, "explains": explain, "url": url})
            continue
        if r <= 4 and first and not looks_header(values):
            if first.startswith("市场总量"):
                market = first
            elif r > 1:
                notes.append(first)
            continue
        if looks_header(values):
            headers = []
            seen = set()
            for text in texts:
                if not text:
                    headers.append("")
                    continue
                name = text
                n = 2
                while name in seen:
                    name = f"{text}{n}"
                    n += 1
                seen.add(name)
                headers.append(name)
            current = {"title": "", "columns": [h for h in headers if h], "rows": []}
            sections.append(current)
            continue
        title = section_title(values)
        if title:
            if current and not current["rows"]:
                current["title"] = title
            else:
                current = None
                headers = []
                notes.append(title) if len(title) > 60 else None
                pending = title
                if current is None:
                    sections.append({"title": pending, "columns": [], "rows": [], "_pending": True})
            continue
        if current is None or not headers:
            if first:
                notes.append(first)
            continue
        if current.get("_pending") and not current["columns"]:
            continue
        cells = {}
        for idx, header in enumerate(headers):
            if not header:
                continue
            col_letter = chr(ord("A") + idx)
            raw_by_letter = cells.setdefault("_letters", {})
            raw_by_letter[col_letter] = values[idx]
            text = format_value(header, values[idx])
            href = text if text.startswith("http") else ""
            cells[header] = {"text": text, "href": href}
        row = {
            "_excel_row": r,
            "_raw": cells.get("_letters", {}),
            "cells": {key: cells[key]["text"] if isinstance(cells[key], dict) else cells[key] for key in cells if key != "_letters"},
            "links": {key: cells[key]["href"] for key in cells if key != "_letters" and isinstance(cells[key], dict) and cells[key]["href"]},
        }
        for idx, header in enumerate(headers):
            if header and is_formula(values[idx]):
                row["_formula"] = values[idx]
                row["_raw"][chr(ord("A") + idx)] = values[idx]
        current["rows"].append(row)
    cleaned = []
    carry = ""
    for section in sections:
        if section.get("_pending") and not section["rows"]:
            carry = section.get("title") or ""
            continue
        if not section["rows"]:
            continue
        title = section.get("title") or carry
        carry = ""
        formula = next((row.get("_formula") for row in section["rows"] if row.get("_formula")), "")
        if formula:
            compute_ranks(section["rows"], formula)
        cleaned.append({
            "title": title,
            "columns": section["columns"],
            "rows": [{"cells": row["cells"], "links": row["links"]} for row in section["rows"]],
        })
    return {"market": market, "notes": notes, "sections": cleaned, "sources": sources}


def country_payload(name, data=None):
    data = data or load_book()
    item = next((row for row in data["countries"] if row["name"] == name), None)
    if not item:
        return None
    parsed = data["parsed"].get(name, {"market": "", "notes": [], "sections": [], "sources": []})
    review = list(data["review"].get(name, []))
    if data["region_of"].get(name) == "东南亚":
        review.extend(data["review"].get("跨国", []))
    return {
        **item,
        "region": data["region_of"].get(name, ""),
        "market": parsed.get("market", ""),
        "notes": parsed.get("notes", []),
        "sections": parsed.get("sections", []),
        "sources": parsed.get("sources", []),
        "review": review,
    }


def ledger_by_code(data=None):
    data = data or load_book()
    by_code = {}
    for item in data["countries"]:
        payload = country_payload(item["name"], data)
        code = str(payload.get("code") or "").strip()
        if not code:
            continue
        by_code[code] = payload
    return by_code
