#!/usr/bin/env python3
"""Print which ledger countries already have player tables, and which are still empty."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cashloan_ledger_book import load_book


def page_kind(parsed):
    titles = [section.get("title") or "" for section in parsed.get("sections") or []]
    if any(
        title.startswith("信贷应用。")
        or title.startswith("信贷类应用。")
        or title.startswith("数字化非银与应用商店")
        for title in titles
    ):
        return "已查应用"
    if parsed.get("sections"):
        return "在贷或其他表"
    return "未查玩家"


def main():
    data = load_book()
    groups = {"已查应用": [], "在贷或其他表": [], "未查玩家": []}
    for item in data["countries"]:
        parsed = data["parsed"].get(item["name"], {})
        kind = page_kind(parsed)
        groups[kind].append(f"{item['name']} {item['code']} · {item['method'] or '未写方法'}")
    for kind, rows in groups.items():
        print(f"{kind} {len(rows)}")
        for row in rows:
            print(f"  {row}")


if __name__ == "__main__":
    main()
