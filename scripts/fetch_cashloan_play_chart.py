#!/usr/bin/env python3
"""Fetch one country's Google Play finance free chart for cash-loan research.

This is the starting list only. It does not write 84国消费信贷排名.xlsx.
Keep the original store rank. Do not pad a short chart with another day.
A failed fetch stays empty. It is not written as zero.
"""
from __future__ import annotations

import argparse
import json
import re
import time
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "web" / "data" / "cashloan-ledger-raw"
TEMPLATE = ROOT / "web" / "data" / "c-score-raw" / "play-chart" / "vyAe2-body.tpl"
NUM = 100
PKG = re.compile(r"^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$")
INCLUDE = re.compile(
    r"loan|\blend|pinjaman|pr[eé]stamo|empr[eé]stimo|สินเชื่อ|กู้เงิน|"
    r"\bvay\b|借款|贷款|займ|cash advance|payday|\bkredit\b|\bpinjol\b|\buang\b|"
    r"credit line|revolving credit|l[ií]nea de cr[eé]dito|linha de cr[eé]dito|"
    r"paylater|pay later|\bbnpl\b|先买后付|分期",
    re.I,
)
EXCLUDE = re.compile(
    r"calculator|calculation|\breckoner\b|\bcalc\b|\bemi\b|credit score|credit report|"
    r"\bcibil\b|insurance|mortgage|mobile ?banking|\bbanking\b|\bbank\b|\bbanco\b|"
    r"\bbanca\b|\bbanque\b|credit union|home loan|student loan|tracker|\bmanager\b|"
    r"compare loans|loan guide|interest guide|\bwallet\b|\bupi\b|trading|forex|"
    r"\bstock\b|crypto|bitcoin|binance|\binvestment\b|\binvestasi\b|\bpayment\b|"
    r"asuransi|budget|expense|\btax\b|\bexchange\b|\bbroker\b|credit ?card|tarjeta|"
    r"cart[aã]o|creditcard|account book|\bledger\b|\bkhatabook\b|\bguide\b|\bcompare\b|bank",
    re.I,
)
NOISE = re.compile(r"\bgame\b|penghasil uang|tukar pulsa", re.I)
CAMEL_LEND = re.compile(r"(?<=[a-z])Lend")
SUPERAPP = re.compile(r"\bsavings\b", re.I)
CARDS = re.compile(r"\bcards?\b", re.I)


def parse_apps(inner) -> list[dict]:
    found = []

    def walk(node):
        if (
            isinstance(node, list)
            and len(node) > 15
            and isinstance(node[0], list)
            and node[0]
            and isinstance(node[0][0], str)
            and PKG.match(node[0][0])
        ):
            found.append(node)
            return
        if isinstance(node, list):
            for child in node:
                walk(child)

    walk(inner)
    apps = []
    seen = set()
    for rank, node in enumerate(found, 1):
        pkg = node[0][0]
        if pkg in seen:
            continue
        seen.add(pkg)
        title = node[3] if isinstance(node[3], str) else ""
        developer = node[14] if isinstance(node[14], str) else ""
        installs = node[15] if isinstance(node[15], str) else ""
        apps.append({
            "storeRank": rank,
            "pkg": pkg,
            "title": title,
            "developer": developer,
            "installs": installs,
            "url": f"https://play.google.com/store/apps/details?id={pkg}",
        })
    return apps


def keep(app: dict) -> bool:
    blob = f"{app['title']} {app['developer']}"
    if EXCLUDE.search(blob):
        return False
    if SUPERAPP.search(app["title"]) and CARDS.search(app["title"]):
        return False
    if NOISE.search(app["title"]):
        return False
    if CAMEL_LEND.search(app["title"]):
        return True
    return bool(INCLUDE.search(blob))


def fetch_chart(iso2: str, template: str) -> dict:
    body = (
        template.replace("${num}", str(NUM))
        .replace("${collection}", "topselling_free")
        .replace("${category}", "FINANCE")
    )
    url = (
        "https://play.google.com/_/PlayStoreUi/data/batchexecute?rpcids=vyAe2"
        f"&hl=en&gl={iso2.lower()}&source-path=%2Fstore%2Fapps"
    )
    last_error = ""
    encoded = body.encode()
    for attempt in range(4):
        request = urllib.request.Request(
            url,
            data=encoded,
            headers={
                "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
                "User-Agent": "Mozilla/5.0",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=40) as response:
                raw = response.read().decode("utf-8", "replace")
            outer = json.loads(raw.split("\n", 2)[-1])
            inner = json.loads(outer[0][2])
            chart = parse_apps(inner)
            kept = [app for app in chart if keep(app)]
            return {
                "iso2": iso2.upper(),
                "ok": True,
                "asOf": date.today().isoformat(),
                "chartUrl": f"https://play.google.com/store/apps/category/FINANCE?hl=en&gl={iso2.upper()}",
                "requested": NUM,
                "chartCount": len(chart),
                "kept": len(kept),
                "chart": chart,
                "apps": kept,
                "error": "",
            }
        except urllib.error.HTTPError as exc:
            last_error = f"HTTP {exc.code}"
            if exc.code in (400, 404):
                break
        except Exception as exc:
            last_error = f"{type(exc).__name__}: {exc}"
        time.sleep(1.2 * (attempt + 1))
    return {
        "iso2": iso2.upper(),
        "ok": False,
        "asOf": date.today().isoformat(),
        "chartUrl": f"https://play.google.com/store/apps/category/FINANCE?hl=en&gl={iso2.upper()}",
        "requested": NUM,
        "chartCount": None,
        "kept": None,
        "chart": [],
        "apps": [],
        "error": last_error,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("iso2", help="Country code, for example CA or JP")
    args = parser.parse_args()
    iso2 = args.iso2.strip().upper()
    if not TEMPLATE.exists():
        raise SystemExit(f"missing chart template: {TEMPLATE}")
    CACHE.mkdir(parents=True, exist_ok=True)
    row = fetch_chart(iso2, TEMPLATE.read_text(encoding="utf-8"))
    path = CACHE / f"{iso2}.json"
    path.write_text(json.dumps(row, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{iso2} ok={row['ok']} chart={row['chartCount']} kept={row['kept']} {row['error']}")
    print(f"wrote {path}")
    if row["ok"]:
        for app in row["apps"]:
            print(f"{app['storeRank']:>3}  {app['title']}  ·  {app['developer']}")
        print("这只是商店起点。每一款还要单独查主体、牌照、网站、股东和披露，再写入工作簿。")


if __name__ == "__main__":
    main()
