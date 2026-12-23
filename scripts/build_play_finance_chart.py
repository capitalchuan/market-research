#!/usr/bin/env python3
"""Google Play finance free-chart census for the C-Access sheet.

One request per country: topselling_free / FINANCE via the public vyAe2 chart.
The chart separates countries. Search with gl= does not.
Kept apps are consumer-loan titles on that chart. Banks, wallets, payments,
insurance and trading apps are removed. Install figures are the global
install-bucket floors printed on the chart, not downloads inside that country.
A failed chart stays blank. It is not written as zero.
"""

from __future__ import annotations

import json
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "web" / "data" / "c-score-raw" / "play-chart"
TEMPLATE = CACHE / "vyAe2-body.tpl"
OUT_XLSX = ROOT / "现金贷国家C卡_数据与打分.xlsx"
ASOF = "2026-12-18"
FILTER = "loan-name-v4"
NUM = 200
PKG = re.compile(r"^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$")
# Loan words only. Bare "credit / crédito" also matches credit cards, so it is
# not enough on its own. "uang" and "vay" are whole words: "uang" sits inside
# "Muangthai", and a substring match would keep that lender's parent bank app.
INCLUDE = re.compile(
    r"loan|\blend|pinjaman|pr[eé]stamo|empr[eé]stimo|สินเชื่อ|กู้เงิน|"
    r"\bvay\b|借款|贷款|займ|cash advance|payday|\bkredit\b|\bpinjol\b|\buang\b|"
    r"credit line|revolving credit|l[ií]nea de cr[eé]dito|linha de cr[eé]dito",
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
# "uang" also matches money-maker games and airtime converters. Those are not loans.
NOISE = re.compile(r"\bgame\b|penghasil uang|tukar pulsa", re.I)
# "lend" inside Calendar or Splendid is not a loan word. MetaLend / iLend still count.
CAMEL_LEND = re.compile(r"(?<=[a-z])Lend")
SUPERAPP = re.compile(r"\bsavings\b", re.I)
CARDS = re.compile(r"\bcards?\b", re.I)


def countries() -> list[str]:
    wb = openpyxl.load_workbook(OUT_XLSX, read_only=True, data_only=True)
    ws = wb["综合分"]
    codes = [row[0] for row in ws.iter_rows(min_row=2, values_only=True) if row[0]]
    wb.close()
    return codes


def install_floor(text: str):
    if not isinstance(text, str):
        return None
    match = re.search(r"(\d[\d,\.]*)\s*\+", text)
    if not match:
        return None
    token = match.group(1)
    if token.count(",") > 1 or token.count(".") > 1 or ("," in token and "." in token):
        digits = re.sub(r"\D", "", token)
    elif "," in token:
        digits = token.replace(",", "")
    elif "." in token and len(token.split(".")[-1]) == 3:
        digits = token.replace(".", "")
    else:
        digits = token.replace(".", "")
    return int(digits) if digits else None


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
    for node in found:
        pkg = node[0][0]
        if pkg in seen:
            continue
        seen.add(pkg)
        title = node[3] if isinstance(node[3], str) else ""
        developer = node[14] if isinstance(node[14], str) else ""
        installs = node[15] if isinstance(node[15], str) else ""
        apps.append({
            "pkg": pkg,
            "title": title,
            "developer": developer,
            "installs": installs,
            "floor": install_floor(installs),
        })
    return apps


def keep(app: dict) -> bool:
    blob = f"{app['title']} {app['developer']}"
    if EXCLUDE.search(blob):
        return False
    # A savings app that also says "card" is a wallet or a digital bank.
    if SUPERAPP.search(app["title"]) and CARDS.search(app["title"]):
        return False
    if NOISE.search(app["title"]):
        return False
    if CAMEL_LEND.search(app["title"]):
        return True
    return bool(INCLUDE.search(blob))


def summarize(iso2: str, chart: list[dict], error: str = "") -> dict:
    kept = [app for app in chart if keep(app)]
    floors = [app["floor"] for app in kept if isinstance(app["floor"], int)]
    return {
        "iso2": iso2,
        "ok": not error,
        "asOf": ASOF,
        "filter": FILTER,
        "requested": NUM,
        "chartCount": len(chart) if not error else None,
        "kept": len(kept) if not error else None,
        "withFloor": len(floors) if not error else None,
        "installFloor": sum(floors) if floors else None,
        "error": error,
        "chart": chart,
        "apps": kept,
    }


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
            return summarize(iso2, parse_apps(inner))
        except urllib.error.HTTPError as exc:
            last_error = f"HTTP {exc.code}"
            if exc.code in (400, 404):
                break
        except Exception as exc:
            last_error = f"{type(exc).__name__}: {exc}"
        time.sleep(1.2 * (attempt + 1))
    return summarize(iso2, [], last_error)


def main():
    template = TEMPLATE.read_text(encoding="utf-8")
    codes = countries()
    rows = []
    for index, iso2 in enumerate(codes, 1):
        path = CACHE / f"{iso2}.json"
        if path.exists() and path.stat().st_size > 40:
            cached = json.loads(path.read_text(encoding="utf-8"))
            if cached.get("asOf") == ASOF and cached.get("ok") and isinstance(cached.get("chart"), list):
                row = summarize(iso2, cached["chart"])
                if cached.get("filter") != FILTER or cached.get("kept") != row["kept"]:
                    path.write_text(json.dumps(row, ensure_ascii=False), encoding="utf-8")
                rows.append(row)
                print(f"{index}/{len(codes)} {iso2} cache kept={row.get('kept')}", flush=True)
                continue
        row = fetch_chart(iso2, template)
        path.write_text(json.dumps(row, ensure_ascii=False), encoding="utf-8")
        rows.append(row)
        print(
            f"{index}/{len(codes)} {iso2} ok={row['ok']} chart={row['chartCount']} kept={row['kept']} floor={row['installFloor']} {row['error']}",
            flush=True,
        )
        time.sleep(0.35)
    (CACHE / "summary.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    ok = [row for row in rows if row.get("ok")]
    print(
        "countries", len(rows),
        "ok", len(ok),
        "with apps", sum(1 for row in ok if row.get("kept")),
        "with floor", sum(1 for row in ok if row.get("installFloor")),
    )


if __name__ == "__main__":
    main()
