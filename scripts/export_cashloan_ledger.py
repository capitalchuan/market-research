#!/usr/bin/env python3
"""Export 84国消费信贷排名.xlsx into web/src/data/cashloanLedger.json.

Edit the workbook first. Then run this script so 标的总览 and 股东总览 pick up
the new country rows and recomputed ranks.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cashloan_ledger_book import XLSX, ledger_by_code, load_book

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "web" / "src" / "data" / "cashloanLedger.json"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--xlsx", type=Path, default=XLSX)
    parser.add_argument("--out", type=Path, default=OUT)
    parser.add_argument("--as-of", default="")
    args = parser.parse_args()
    data = load_book(args.xlsx)
    payload = {
        "asOf": args.as_of or date.today().isoformat(),
        "byCode": ledger_by_code(data),
    }
    args.out.write_text(json.dumps(payload, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {args.out} countries={len(payload['byCode'])} asOf={payload['asOf']}")


if __name__ == "__main__":
    main()
