#!/usr/bin/env python3
"""Pull C-card inputs from the V7.7.4 sources and write the local workbook plus app JSON.

Missing readings stay blank. They are not filled with 0 or 50.
The country total uses the V7.7.6 original-weight formula:
sum(valid standard score × original weight) / 100.
"""

from __future__ import annotations

import json
import math
import statistics
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date
from pathlib import Path

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
RULES = ROOT / "CHUAN_C卡现金贷综合评分规则_V7_7_4.xlsx"
CACHE = ROOT / "web" / "data" / "c-score-raw"
OUT_XLSX = ROOT / "现金贷国家C卡_数据与打分.xlsx"
OUT_JSON = ROOT / "web" / "src" / "data" / "cashloanCScore.json"
ASOF = "2026-12-18"
OBS = "2026-12-17"
UA = {"User-Agent": "market-research/c-score"}

WDI = {
    "NY.GDP.MKTP.KD.ZG": "gdp_growth",
    "FP.CPI.TOTL.ZG": "cpi",
    "NY.GDP.PCAP.CD": "gdp_pc",
    "SL.UEM.TOTL.ZS": "unemployment",
    "IT.NET.USER.ZS": "internet",
    "FS.AST.PRVT.GD.ZS": "priv_credit",
    "FI.RES.TOTL.MO": "reserves_months",
    "BN.CAB.XOKA.GD.ZS": "ca_gdp",
    "FR.INR.LEND": "lending",
    "FR.INR.LNDP": "spread",
    "FX.OWN.TOTL.ZS": "account",
}

OWID = {
    "4g": "https://ourworldindata.org/grapher/share-with-4g-mobile-network-coverage.csv",
    "wgi": "https://ourworldindata.org/grapher/rule-of-law-index.csv",
    "phone": "https://ourworldindata.org/grapher/share-population-mobile-phone.csv",
    "age": "https://ourworldindata.org/grapher/population-by-five-year-age-group.csv",
    "borrow": "https://ourworldindata.org/grapher/share-of-adults-borrowing-from-a-financial-institution-vs-family-or-friends.csv",
    "branches": "https://ourworldindata.org/grapher/number-of-commercial-bank-branches-per-100000-adults.csv",
    "urban": "https://ourworldindata.org/grapher/share-of-population-urban.csv",
}

CORE_W = {
    "C-B1": 4, "C-B2": 5, "C-B3": 5, "C-B4": 5, "C-B5": 6,
    "C-C1": 3, "C-C2": 2, "C-C3": 5, "C-D1": 6, "C-D2": 4, "C-D3": 10,
    "C-E1": 4, "C-E3": 6, "C-J1": 7, "C-J2": 6, "C-J3": 7, "C-J4": 5, "C-K1": 10,
}
MKT_W = {"C-M1": 15, "C-M2": 15, "C-M3": 20, "C-M4": 15, "C-M5": 10, "C-M6": 10, "C-M7": 15}
ACC_W = {"C-A1": 45, "C-A2": 35, "C-A3": 20}
BLOCK_W = {"core": 0.4, "market": 0.2, "access": 0.4}
LABEL = {
    "C-B1": "三年实际GDP增速", "C-B2": "年度CPI", "C-B3": "政策利率", "C-B4": "政府债务/GDP",
    "C-B5": "主权评级孰低", "C-C1": "互联网用户占比", "C-C2": "4G人口覆盖", "C-C3": "数字支付使用分位",
    "C-D1": "私人信贷/GDP分位", "C-D2": "私人信贷三年CAGR分位", "C-D3": "正式账户覆盖",
    "C-E1": "人均名义GDP", "C-E3": "失业率", "C-J1": "最大有序贬值", "C-J2": "汇率年化波动",
    "C-J3": "外储覆盖进口月数", "C-J4": "经常账户/GDP", "C-K1": "WGI法治",
    "C-M1": "18–59岁人口", "C-M2": "成年人手机拥有率", "C-M3": "正式借款使用率",
    "C-M4": "银行网点密度", "C-M5": "城镇化率", "C-M6": "实际贷款利率", "C-M7": "存贷利差",
    "C-A1": "牌照与外资准入", "C-A2": "利率与费用空间", "C-A3": "汇出与税务",
}


def fetch(url: str, dest: Path, timeout: int = 90) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 200:
        return dest
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as res:
        dest.write_bytes(res.read())
    return dest


def wb_series(code: str) -> dict[str, dict[int, float]]:
    dest = CACHE / f"wb_{code}.json"
    if not dest.exists() or dest.stat().st_size < 200:
        rows = []
        page = 1
        while True:
            url = (
                "https://api.worldbank.org/v2/country/all/indicator/"
                f"{code}?format=json&per_page=20000&date=2018:2025&page={page}"
            )
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=120) as res:
                payload = json.loads(res.read().decode())
            meta, chunk = payload[0], payload[1] or []
            rows.extend(chunk)
            if page >= int(meta.get("pages") or 1):
                break
            page += 1
        dest.write_text(json.dumps(rows))
        print(f"wb {code} {len(rows)}")
    rows = json.loads(dest.read_text())
    out: dict[str, dict[int, float]] = {}
    for row in rows:
        iso = row.get("countryiso3code")
        if not iso or row.get("value") is None:
            continue
        out.setdefault(iso, {})[int(row["date"])] = float(row["value"])
    return out


def latest(series: dict[int, float] | None, min_year: int | None = None, max_year: int | None = None):
    if not series:
        return None
    years = [y for y in series if (min_year is None or y >= min_year) and (max_year is None or y <= max_year)]
    if not years:
        return None
    year = max(years)
    return year, series[year]


def value_at(series: dict[int, float] | None, year: int):
    if not series or year not in series:
        return None
    return series[year]


def pct(x: float | None) -> float | None:
    if x is None:
        return None
    return x * 100 if abs(x) <= 1.5 else x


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


def band_gdp(g1, g2, g3):
    if g1 is None or g2 is None or g3 is None:
        return None
    neg2 = (g1 < 0 and g2 < 0) or (g2 < 0 and g3 < 0)
    mean = (g1 + g2 + g3) / 3
    if neg2:
        raw = 0
    elif mean >= 5.5:
        raw = 3
    elif mean >= 3.5:
        raw = 2
    elif mean >= 2:
        raw = 1
    else:
        raw = 0
    return raw / 3 * 100, mean


def band_cpi(x):
    if x is None:
        return None
    if 2 <= x <= 4:
        raw = 3
    elif (1 <= x < 2) or (4 < x <= 6):
        raw = 2
    elif (6 < x <= 8) or (-1 <= x < 1):
        raw = 1
    else:
        raw = 0
    return raw / 3 * 100


def band_rate(x):
    if x is None:
        return None
    raw = 2 if x < 6 else 1 if x < 10 else 0
    return raw / 2 * 100


def band_debt(x):
    if x is None:
        return None
    raw = 2 if x < 60 else 1 if x <= 90 else 0
    return raw / 2 * 100


def band_internet(x):
    if x is None:
        return None
    cuts = [(85, 100), (75, 80), (65, 60), (55, 40), (45, 20)]
    for floor, score in cuts:
        if x >= floor:
            return score
    return 0


def band_4g(x):
    if x is None:
        return None
    cuts = [(95, 100), (90, 80), (85, 60), (75, 40), (60, 20)]
    for floor, score in cuts:
        if x >= floor:
            return score
    return 0


def band_account(x):
    if x is None:
        return None
    if x >= 80:
        return 100
    if x >= 60:
        return 80
    if x >= 40:
        return 60
    if x >= 20:
        return 40
    if x > 0:
        return 20
    return 0


def band_gdppc(x):
    if x is None:
        return None
    if 3000 <= x < 12000:
        raw = 2
    elif (2000 <= x < 3000) or x >= 12000:
        raw = 1
    else:
        raw = 0
    return raw / 2 * 100


def band_unemp(x):
    if x is None:
        return None
    raw = 2 if x < 5 else 1 if x < 8 else 0
    return raw / 2 * 100


def band_depr(x):
    if x is None:
        return None
    raw = 3 if x < 10 else 2 if x < 15 else 1 if x < 20 else 0
    return raw / 3 * 100


def band_vol(x):
    if x is None:
        return None
    raw = 2 if x < 6 else 1 if x < 12 else 0
    return raw / 2 * 100


def band_res(x):
    if x is None:
        return None
    raw = 2 if x >= 6 else 1 if x >= 3 else 0
    return raw / 2 * 100


def band_ca(x):
    if x is None:
        return None
    return 100 if x > -5 else 0


def official_a1_band(equity_cap_pct, direct_lending, license_path):
    """C-A1 when the three official answers are explicit and match the observation period.

    direct_lending is direct, local_vehicle, or prohibited.
    license_path is clear, conditional, partial_product, or none.
    A local licensed vehicle is 60, not 0. Cap 0, an explicit ban, or no
    obtainable license path is 0. Any missing answer returns None, and the
    caller keeps the full-market proxy instead of writing 0.
    """
    if direct_lending not in {"direct", "local_vehicle", "prohibited"}:
        return None
    if license_path not in {"clear", "conditional", "partial_product", "none"}:
        return None
    if equity_cap_pct == 0 or direct_lending == "prohibited" or license_path == "none":
        return 0
    if equity_cap_pct is None:
        return None
    if equity_cap_pct >= 100 and direct_lending == "direct" and license_path == "clear":
        return 100
    return 60


def band_wgi(x):
    if x is None:
        return None
    if x >= 1:
        return 100
    if x >= 0:
        return 67
    if x >= -1:
        return 33
    return 0


def stepped(x, rows):
    if x is None:
        return None
    for floor, score in rows:
        if x >= floor:
            return score
    return rows[-1][1]


def load_rules():
    wb = openpyxl.load_workbook(RULES, data_only=True)
    countries = []
    ws = wb["V761_C-Core全球汇率连接器"]
    header = [c.value for c in next(ws.iter_rows(min_row=1, max_row=1))]
    idx = {name: header.index(name) for name in header}
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row[idx["ISO3"]]:
            continue
        countries.append({
            "iso3": row[idx["ISO3"]],
            "name": row[idx["经济体"]],
            "currency": row[idx["本币"]],
            "yahoo": row[idx["Yahoo代码"]],
            "yahoo_ok": bool(row[idx["Yahoo可用"]]),
            "fx_note": row[idx["报价方向/换算"]] or "",
        })
    rates = {}
    ws = wb["V761_C-Core政策利率连接器"]
    header = [c.value for c in next(ws.iter_rows(min_row=1, max_row=1))]
    idx = {name: header.index(name) for name in header}
    for row in ws.iter_rows(min_row=2, values_only=True):
        iso = row[idx["ISO3"]]
        if not iso:
            continue
        rates[iso] = {
            "iso2": row[idx["ISO2"]],
            "rate": row[idx["可用政策利率"]],
            "date": "" if row[idx["日期"]] is None else str(row[idx["日期"]]),
            "source": row[idx["选择来源"]] or "",
            "tool": row[idx["工具/机构"]] or "",
        }
    return countries, rates


def read_owid(key: str) -> list[dict]:
    path = fetch(OWID[key], CACHE / f"owid_{key}.csv")
    import csv
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def owid_latest(rows, value_col: str, min_year: int, as_percent=False):
    best: dict[str, tuple[int, float]] = {}
    for row in rows:
        code = (row.get("Code") or "").strip()
        if len(code) != 3:
            continue
        raw = (row.get(value_col) or "").strip()
        if not raw:
            continue
        year = int(float(row["Year"]))
        if year < min_year:
            continue
        val = float(raw)
        if as_percent:
            val = pct(val)
        prev = best.get(code)
        if prev is None or year > prev[0]:
            best[code] = (year, val)
    return best


def adult_pop(rows):
    cols = ["15-19 years", "20-24 years", "25-29 years", "30-34 years", "35-39 years", "40-44 years", "45-49 years", "50-54 years", "55-59 years"]
    best: dict[str, tuple[int, float]] = {}
    for row in rows:
        code = (row.get("Code") or "").strip()
        if len(code) != 3 or not row.get(cols[0]):
            continue
        year = int(float(row["Year"]))
        if year < 2021:
            continue
        nums = []
        ok = True
        for col in cols:
            raw = (row.get(col) or "").strip()
            if not raw:
                ok = False
                break
            nums.append(float(raw))
        if not ok:
            continue
        people = nums[0] * 0.4 + sum(nums[1:])
        if people > 100000:
            people = people / 1_000_000
        prev = best.get(code)
        if prev is None or year > prev[0]:
            best[code] = (year, people)
    return best


def fx_stats(closes: list[float]):
    if len(closes) < 253:
        return None
    window = closes[-253:]
    peak = None
    worst = 0.0
    max_day = 0.0
    for i, px in enumerate(window):
        if px <= 0:
            return None
        peak = px if peak is None else min(peak, px)
        worst = max(worst, px / peak - 1)
        if i:
            max_day = max(max_day, abs(math.log(px / window[i - 1])))
    rets = [math.log(window[i] / window[i - 1]) for i in range(1, len(window))]
    vol = statistics.stdev(rets) * math.sqrt(252) * 100
    return {"depr": worst * 100, "vol": vol, "n": 253, "max_day": max_day * 100}


def yahoo_closes(symbol: str) -> list[float]:
    safe = symbol.replace("=", "_")
    dest = CACHE / f"yahoo_{safe}.json"
    if not dest.exists() or dest.stat().st_size < 50:
        url = f"https://query1.finance.yahoo.com/v8/finance/chart/{urllib.request.quote(symbol, safe='=')}?range=2y&interval=1d"
        req = urllib.request.Request(url, headers=UA)
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                dest.write_bytes(res.read())
        except Exception as exc:
            dest.write_text(json.dumps({"error": str(exc)}))
        time.sleep(0.15)
    payload = json.loads(dest.read_text())
    result = ((payload.get("chart") or {}).get("result") or [None])[0]
    if not result:
        return []
    closes = (result.get("indicators") or {}).get("quote", [{}])[0].get("close") or []
    return [float(v) for v in closes if v is not None and v > 0]


def try_imf_debt() -> dict[str, float]:
    """Official DataMapper is behind a 403 from this environment. Leave the series empty when it fails."""
    dest = CACHE / "imf_ggxwdg.json"
    if dest.exists() and dest.stat().st_size > 50:
        return json.loads(dest.read_text())
    url = "https://www.imf.org/external/datamapper/api/v1/GGXWDG_NGDP"
    try:
        req = urllib.request.Request(url, headers={**UA, "Referer": "https://www.imf.org/external/datamapper/GGXWDG_NGDP"})
        with urllib.request.urlopen(req, timeout=40) as res:
            payload = json.loads(res.read().decode())
        values = {}
        series = (payload.get("values") or {}).get("GGXWDG_NGDP") or {}
        for iso, years in series.items():
            if "2025" in years and years["2025"] is not None:
                values[iso] = float(years["2025"])
        dest.write_text(json.dumps(values))
        return values
    except Exception as exc:
        dest.write_text(json.dumps({"error": str(exc)}))
        return {}


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    countries, rates = load_rules()
    peer_iso = {c["iso3"] for c in countries}
    by_iso2 = {}
    for c in countries:
        iso2 = (rates.get(c["iso3"]) or {}).get("iso2")
        if iso2:
            c["iso2"] = iso2
            by_iso2[iso2] = c
    macro = json.loads((ROOT / "web/src/data/country-macro.json").read_text())
    scored_iso2 = sorted(macro)

    print("downloading WDI and OWID")
    with ThreadPoolExecutor(max_workers=4) as pool:
        futs = {pool.submit(wb_series, code): name for code, name in WDI.items()}
        for key in OWID:
            futs[pool.submit(read_owid, key)] = key
        futs[pool.submit(try_imf_debt)] = "imf"
        done = {}
        for fut in as_completed(futs):
            done[futs[fut]] = fut.result()
            print(" ready", futs[fut])

    series = {name: done[name] for name in WDI.values()}
    g4_rows = done["4g"]
    g4_col = [k for k in g4_rows[0] if k not in ("Entity", "Code", "Year")][0]
    g4 = owid_latest(g4_rows, g4_col, 2000, as_percent=True)
    wgi_rows = done["wgi"]
    wgi_col = "Rule of Law index"
    wgi = owid_latest(wgi_rows, wgi_col, 2000, as_percent=False)
    phone_rows = done["phone"]
    phone_col = [k for k in phone_rows[0] if k not in ("Entity", "Code", "Year")][0]
    phone = owid_latest(phone_rows, phone_col, 2018, as_percent=True)
    borrow_rows = done["borrow"]
    borrow_col = "Borrowed from a formal financial institution"
    borrow = owid_latest(borrow_rows, borrow_col, 2018, as_percent=True)
    branch_rows = done["branches"]
    branch_col = [k for k in branch_rows[0] if k not in ("Entity", "Code", "Year")][0]
    branches = owid_latest(branch_rows, branch_col, 2019, as_percent=False)
    urban_rows = done["urban"]
    urban = owid_latest(urban_rows, "Urban", 2020, as_percent=False)
    pop = adult_pop(done["age"])
    debt = done["imf"] if isinstance(done["imf"], dict) and "error" not in done["imf"] else {}
    imf_error = done["imf"].get("error") if isinstance(done["imf"], dict) and "error" in done["imf"] else ""

    def peers_for(getter):
        vals = []
        for iso in peer_iso:
            got = getter(iso)
            if got is not None:
                vals.append(got)
        return vals

    priv_latest = {}
    for iso in peer_iso:
        got = latest(series["priv_credit"].get(iso), 2022, 2025)
        if got:
            priv_latest[iso] = got
    priv_peers = [v for _, v in priv_latest.values()]

    cagr = {}
    for iso in peer_iso:
        hist = series["priv_credit"].get(iso) or {}
        best = None
        for year in range(2025, 2021, -1):
            if year in hist and year - 3 in hist and hist[year] > 0 and hist[year - 3] > 0:
                best = (year, (hist[year] / hist[year - 3]) ** (1 / 3) - 1)
                break
        if best:
            cagr[iso] = best
    cagr_peers = [v * 100 for _, v in cagr.values()]
    pop_peers = [pop[iso][1] for iso in peer_iso if iso in pop]
    branch_peers = [branches[iso][1] for iso in peer_iso if iso in branches]
    urban_peers = [urban[iso][1] for iso in peer_iso if iso in urban]

    print("fx", len(scored_iso2))
    fx = {}
    jobs = []
    for iso2 in scored_iso2:
        meta = by_iso2.get(iso2)
        if not meta:
            continue
        if meta["currency"] == "USD":
            fx[iso2] = {"depr": 0.0, "vol": 0.0, "n": 253, "max_day": 0.0, "peg": True}
            continue
        if not meta["yahoo_ok"] or not meta["yahoo"]:
            continue
        jobs.append((iso2, meta))

    def one(job):
        iso2, meta = job
        closes = yahoo_closes(meta["yahoo"])
        if "反算" in meta["fx_note"]:
            closes = [1 / px for px in closes if px]
        stats = fx_stats(closes)
        return iso2, stats

    with ThreadPoolExecutor(max_workers=6) as pool:
        for fut in as_completed([pool.submit(one, job) for job in jobs]):
            iso2, stats = fut.result()
            if stats:
                fx[iso2] = stats
            print(" fx", iso2, "ok" if stats else "short")

    # E uses only the fetched Google Play finance chart. Cover results are not inputs.
    play_path = CACHE / "play-chart" / "summary.json"
    play_chart = {row["iso2"]: row for row in json.loads(play_path.read_text(encoding="utf-8"))}
    play_src = "2026-12-18 Google Play 金融免费榜。个数是去掉银行、钱包和非信贷后的在榜应用，下载量是这些应用的全球安装档下限。不是全市场，也不是该国单独下载量。iPhone 不进入 E。"

    def app_score(n):
        if n <= 0:
            return 0
        if n <= 4:
            return 20
        if n <= 9:
            return 40
        if n <= 14:
            return 60
        if n <= 24:
            return 80
        return 100

    def install_score(m):
        if m <= 0:
            return 0
        if m <= 1:
            return 20
        if m <= 10:
            return 40
        if m <= 50:
            return 70
        if m <= 100:
            return 85
        return 100

    records = []
    details = []
    for iso2 in scored_iso2:
        meta = by_iso2.get(iso2)
        iso3 = meta["iso3"] if meta else ""
        name = meta["name"] if meta else iso2
        g = series["gdp_growth"].get(iso3, {})
        gdp = band_gdp(value_at(g, 2023), value_at(g, 2024), value_at(g, 2025))
        cpi = value_at(series["cpi"].get(iso3), 2025)
        rate_row = rates.get(iso3) or {}
        rate = rate_row.get("rate")
        rate = float(rate) if isinstance(rate, (int, float)) else None
        debt_v = debt.get(iso3)
        net = latest(series["internet"].get(iso3))
        four = g4.get(iso3)
        priv = priv_latest.get(iso3)
        cg = cagr.get(iso3)
        acct = latest(series["account"].get(iso3), 2021)
        gdppc = value_at(series["gdp_pc"].get(iso3), 2025)
        unemp = value_at(series["unemployment"].get(iso3), 2025)
        fxrow = fx.get(iso2)
        res = latest(series["reserves_months"].get(iso3))
        ca = value_at(series["ca_gdp"].get(iso3), 2025)
        law = wgi.get(iso3)
        adults = pop.get(iso3) if iso3 in peer_iso else pop.get(iso3)
        mobile = phone.get(iso3)
        formal = borrow.get(iso3)
        branch = branches.get(iso3)
        town = urban.get(iso3)
        lend = series["lending"].get(iso3) or {}
        prices = series["cpi"].get(iso3) or {}
        real = None
        for year in sorted(set(lend) & set(prices), reverse=True):
            if year >= 2020:
                real = (year, ((1 + lend[year] / 100) / (1 + prices[year] / 100) - 1) * 100)
                break
        # spread is not in the WDI pull: FR.INR.LNDP is fetched below if present in series map
        items = []

        def add(block, item_id, score, raw, source):
            weight = {"core": CORE_W, "market": MKT_W, "access": ACC_W}[block][item_id]
            items.append({
                "block": block, "id": item_id, "label": LABEL[item_id],
                "score": None if score is None else round(score, 4),
                "weight": weight, "raw": raw, "source": source,
            })

        add("core", "C-B1", None if gdp is None else gdp[0], None if gdp is None else f"均值 {gdp[1]:.2f}%；2023-2025", "World Bank WDI NY.GDP.MKTP.KD.ZG")
        add("core", "C-B2", band_cpi(cpi), None if cpi is None else f"{cpi:.2f}% · 2025", "World Bank WDI FP.CPI.TOTL.ZG")
        add("core", "C-B3", band_rate(rate), None if rate is None else f"{rate}% · {rate_row.get('date','')}", f"规则连接器 {OBS}：{rate_row.get('source','')}")
        add("core", "C-B4", band_debt(debt_v), None if debt_v is None else f"{debt_v:.1f}% · 2025", "IMF WEO GGXWDG_NGDP" if debt_v is not None else f"IMF DataMapper 未取到 {imf_error}")
        add("core", "C-B5", None, "三大机构官方评级未批量取到", "S&P / Moody's / Fitch 官方页")
        add("core", "C-C1", band_internet(None if net is None else net[1]), None if net is None else f"{net[1]:.1f}% · {net[0]}", "World Bank WDI IT.NET.USER.ZS")
        add("core", "C-C2", band_4g(None if four is None else four[1]), None if four is None else f"{four[1]:.1f}% · {four[0]}", "OWID share-with-4g-mobile-network-coverage")
        add("core", "C-C3", None, "Global Findex g20.any 没有公开批量文件", "World Bank Global Findex g20.any")
        add("core", "C-D1", percentrank(priv_peers, None if priv is None else priv[1]), None if priv is None else f"{priv[1]:.1f}% · {priv[0]}", "World Bank WDI FS.AST.PRVT.GD.ZS")
        add("core", "C-D2", percentrank(cagr_peers, None if cg is None else cg[1] * 100), None if cg is None else f"{cg[1]*100:.2f}% · {cg[0]-3}/{cg[0]}", "World Bank WDI FS.AST.PRVT.GD.ZS")
        add("core", "C-D3", band_account(None if acct is None else acct[1]), None if acct is None else f"{acct[1]:.1f}% · {acct[0]}", "World Bank WDI FX.OWN.TOTL.ZS")
        add("core", "C-E1", band_gdppc(gdppc), None if gdppc is None else f"{gdppc:.0f} USD · 2025", "World Bank WDI NY.GDP.PCAP.CD")
        add("core", "C-E3", band_unemp(unemp), None if unemp is None else f"{unemp:.2f}% · 2025", "World Bank WDI SL.UEM.TOTL.ZS")
        fx_source = "本币为美元，USD/LCY 恒等于 1" if fxrow and fxrow.get("peg") else "Yahoo Finance USD/LCY"
        add("core", "C-J1", band_depr(None if fxrow is None else fxrow["depr"]), None if fxrow is None else f"{fxrow['depr']:.2f}% · {fxrow['n']}日", fx_source)
        add("core", "C-J2", band_vol(None if fxrow is None else fxrow["vol"]), None if fxrow is None else f"{fxrow['vol']:.2f}%", fx_source)
        add("core", "C-J3", band_res(None if res is None else res[1]), None if res is None else f"{res[1]:.2f} 个月 · {res[0]}", "World Bank WDI FI.RES.TOTL.MO")
        add("core", "C-J4", band_ca(ca), None if ca is None else f"{ca:.2f}% · 2025", "World Bank WDI BN.CAB.XOKA.GD.ZS")
        add("core", "C-K1", band_wgi(None if law is None else law[1]), None if law is None else f"{law[1]:.3f} · {law[0]}", "OWID rule-of-law-index")
        add("market", "C-M1", percentrank(pop_peers, None if adults is None else adults[1]), None if adults is None else f"{adults[1]:.2f} 百万人 · {adults[0]}", "OWID population-by-five-year-age-group")
        add("market", "C-M2", stepped(None if mobile is None else mobile[1], [(85, 100), (75, 80), (65, 60), (55, 40), (45, 20), (0, 0)]), None if mobile is None else f"{mobile[1]:.1f}% · {mobile[0]}", "OWID share-population-mobile-phone")
        add("market", "C-M3", stepped(None if formal is None else formal[1], [(40, 70), (25, 100), (15, 90), (8, 75), (3, 50), (0, 20)]), None if formal is None else f"{formal[1]:.1f}% · {formal[0]}", "OWID formal borrowing")
        add("market", "C-M4", percentrank(branch_peers, None if branch is None else branch[1]), None if branch is None else f"{branch[1]:.2f} · {branch[0]}", "OWID commercial bank branches")
        add("market", "C-M5", percentrank(urban_peers, None if town is None else town[1]), None if town is None else f"{town[1]:.1f}% · {town[0]}", "OWID share-of-population-urban")
        add("market", "C-M6", stepped(None if real is None else real[1], [(40, 20), (25, 50), (15, 80), (5, 100), (0, 80), (-999, 40)]), None if real is None else f"{real[1]:.2f}% · {real[0]}", "WDI FR.INR.LEND 与 FP.CPI.TOTL.ZG 同年")
        spread = latest(series["spread"].get(iso3), 2020)
        add("market", "C-M7", stepped(None if spread is None else spread[1], [(15, 40), (10, 75), (5, 100), (2, 85), (0, 60), (-999, 60)]), None if spread is None else f"{spread[1]:.2f} 百分点 · {spread[0]}", "World Bank WDI FR.INR.LNDP")

        a1 = a2 = a3 = None
        a1_raw = a2_raw = a3_raw = "Google Play 金融免费榜没有同时拿到个数和安装档。E 不计算，不写 0。"
        a1_src = a2_src = a3_src = play_src
        chart = play_chart.get(iso2) or {}
        kept = chart.get("kept")
        floor = chart.get("installFloor")
        if chart.get("ok") and isinstance(kept, int) and kept > 0 and isinstance(floor, int):
            e_score = 0.5 * app_score(kept) + 0.5 * install_score(floor / 1_000_000)
            m6 = next(it["score"] for it in items if it["id"] == "C-M6")
            m7 = next(it["score"] for it in items if it["id"] == "C-M7")
            present_m = [v for v in (m6, m7) if v is not None]
            proxy = e_score if not present_m else sum(present_m) / len(present_m)
            a1, a2, a3 = e_score, 0.5 * proxy + 0.5 * e_score, None
            j1 = next(it["score"] for it in items if it["id"] == "C-J1")
            j2 = next(it["score"] for it in items if it["id"] == "C-J2")
            fx_parts = [v for v in (j1, j2) if v is not None]
            if fx_parts:
                a3 = 0.7 * e_score + 0.3 * (sum(fx_parts) / len(fx_parts))
            a1_raw = f"Google Play 金融免费榜 {kept} 个，全球安装档下限 {floor:,}。E {e_score:.1f}。官方三项不齐，A1 用 E。"
            a2_raw = "没有成对的官方利率上限和费用上限，用 M6/M7 与 E。" if present_m else "M6 和 M7 都没有，A2 用 E。"
            a2_src = "规则 C-A2 代理路径；E 来自 Google Play 金融免费榜"
            a3_raw = "没有官方汇出成本四项，用 E 与汇率稳定。" if fx_parts else "没有官方汇出成本，汇率分也没有，A3 不计算，不写 0。"
            a3_src = "规则 C-A3 代理路径；E 来自 Google Play 金融免费榜"
        elif chart.get("ok") and kept == 0:
            a1_raw = a2_raw = a3_raw = "Google Play 金融免费榜筛选后没有现金贷应用，没有安装档。E 不计算，不写 0。"
        # Official documents opened on 2026-12-18. Only complete raw inputs replace a proxy.
        # Thailand personal-loan cap is one all-in effective rate, so fee is not added a second time.
        if iso2 == "TH" and rate is not None:
            all_in = 25.0
            headroom = all_in - rate
            if headroom >= 25:
                a2 = 100
            elif headroom >= 15:
                a2 = 80
            elif headroom >= 8:
                a2 = 60
            elif headroom >= 3:
                a2 = 40
            else:
                a2 = 0
            a2_raw = f"无担保个人贷合计有效利率上限 {all_in:.0f}%；政策利率 {rate:g}%；headroom {headroom:.2f} 个百分点"
            a2_src = "泰国银行利率表 สนส. 12/2563（2020-07-31）：利息、罚息、服务费和费用合计不超过 25%/年"
        add("access", "C-A1", a1, a1_raw, a1_src)
        add("access", "C-A2", a2, a2_raw, a2_src)
        add("access", "C-A3", a3, a3_raw, a3_src)

        blocks = {}
        for block in ("core", "market", "access"):
            got = [it for it in items if it["block"] == block and it["score"] is not None]
            weight = sum(it["weight"] for it in got)
            full = sum({"core": CORE_W, "market": MKT_W, "access": ACC_W}[block].values())
            blocks[block] = None if not got else {
                "score": sum(it["score"] * it["weight"] for it in got) / weight,
                "coverage": weight / full,
            }
        scored = [it for it in items if it["score"] is not None]
        if scored:
            total = sum(
                it["score"] * BLOCK_W[it["block"]] * it["weight"] / 100
                for it in scored
            )
            coverage = sum(BLOCK_W[it["block"]] * it["weight"] / 100 for it in scored)
        else:
            total = None
            coverage = 0
        records.append({
            "iso2": iso2, "iso3": iso3, "name": name,
            "total": None if total is None else round(total, 4),
            "coverage": round(coverage * 100, 2),
            "blocks": {k: (None if v is None else {"score": round(v["score"], 4), "coverage": round(v["coverage"] * 100, 2)}) for k, v in blocks.items()},
            "items": items,
        })
        details.extend(items)

    write_workbook(records, priv_latest, cagr, pop, branches, urban, peer_iso, imf_error, len(priv_peers), len(cagr_peers))
    write_json(records)
    print("countries", len(records), "with total", sum(1 for r in records if r["total"] is not None))
    for row in records:
        if row["iso2"] in {"ID", "TH", "PH", "MX", "IN"}:
            print(row["iso2"], row["total"], row["coverage"], {k: None if v is None else round(v["score"], 1) for k, v in row["blocks"].items()})


def write_json(records):
    payload = {
        "asOf": ASOF,
        "rule": "CHUAN C卡 V7.7.6",
        "observation": OBS,
        "weights": {"core": 40, "market": 20, "access": 40},
        "countries": {},
    }
    for row in records:
        payload["countries"][row["iso2"]] = {
            "iso3": row["iso3"],
            "name": row["name"],
            "total": row["total"],
            "coverage": row["coverage"],
            "blocks": row["blocks"],
            "items": [
                {"id": it["id"], "label": it["label"], "block": it["block"], "score": it["score"], "weight": it["weight"], "raw": it["raw"], "source": it["source"]}
                for it in row["items"]
            ],
        }
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2))


def write_workbook(records, priv_latest, cagr, pop, branches, urban, peer_iso, imf_error, n_priv, n_cagr):
    wb = openpyxl.Workbook()
    src = wb.active
    src.title = "数据源"
    header_fill = PatternFill("solid", fgColor="1F4E79")
    header_font = Font(color="FFFFFF", bold=True)
    input_font = Font(color="0000FF")
    link_font = Font(color="008000")
    miss_fill = PatternFill("solid", fgColor="FFF2CC")

    src_rows = [
        ["层级", "编号", "指标", "数据源", "口径", "本次取得", "说明"],
        ["C-Core", "C-B1", "三年实际GDP增速", "World Bank WDI NY.GDP.MKTP.KD.ZG", "2023/2024/2025", "已取", "缺任一年则该项缺失"],
        ["C-Core", "C-B2", "年度CPI", "World Bank WDI FP.CPI.TOTL.ZG", "2025", "已取", "不用单月或预测"],
        ["C-Core", "C-B3", "政策利率", "规则表 V761 政策利率连接器", f"观察日 {OBS}", "沿用连接器快照", "BIS/IMF IFS 在规则观察日的读数；本次环境没有另下一份更新的央行决议"],
        ["C-Core", "C-B4", "政府债务/GDP", "IMF WEO GGXWDG_NGDP", "2025", "已取" if not imf_error else "未取到", imf_error or "2025年一般政府债务/GDP"],
        ["C-Core", "C-B5", "主权评级孰低", "S&P、Moody's、Fitch 官方", "最新", "未取到", "规则连接器本身也是待采集。未确认无评级，所以不写 0"],
        ["C-Core", "C-C1", "互联网用户占比", "World Bank WDI IT.NET.USER.ZS", "最新年度", "已取", ""],
        ["C-Core", "C-C2", "4G人口覆盖", "OWID / ITU-GSMA", "最新年度", "已取", "share-with-4g-mobile-network-coverage"],
        ["C-Core", "C-C3", "数字支付使用分位", "Global Findex g20.any", "2024", "未取到", "没有公开批量文件，该项缺失"],
        ["C-Core", "C-D1", "私人信贷/GDP分位", "World Bank WDI FS.AST.PRVT.GD.ZS", "2022-2025最新", "已取", f"同行 {n_priv} 个非汇总经济体"],
        ["C-Core", "C-D2", "私人信贷三年CAGR分位", "World Bank WDI FS.AST.PRVT.GD.ZS", "最新可配对 y 与 y-3", "已取", f"同行 {n_cagr} 个"],
        ["C-Core", "C-D3", "正式账户覆盖", "World Bank WDI FX.OWN.TOTL.ZS", "2011以后最新", "已取", ""],
        ["C-Core", "C-E1", "人均名义GDP", "World Bank WDI NY.GDP.PCAP.CD", "2025", "已取", "现价美元，不用 PPP"],
        ["C-Core", "C-E3", "失业率", "World Bank WDI SL.UEM.TOTL.ZS", "2025", "已取", ""],
        ["C-Core", "C-J1/J2", "贬值与波动", "Yahoo Finance", f"截至 {ASOF} 的最近253个收盘", "已取有行情的国家", "报价为每1美元兑本币；欧元等按连接器反算"],
        ["C-Core", "C-J3", "外储覆盖进口月数", "World Bank WDI FI.RES.TOTL.MO", "最新年度", "已取", ""],
        ["C-Core", "C-J4", "经常账户/GDP", "World Bank WDI BN.CAB.XOKA.GD.ZS", "2025", "已取", ""],
        ["C-Core", "C-K1", "WGI法治", "OWID rule-of-law-index", "最新年度", "已取", ""],
        ["C-Market", "C-M1", "18–59岁人口", "OWID UN WPP 五年年龄组", "≥2021", "已取", "15–19岁按2/5计入，20–59岁全计，单位百万人"],
        ["C-Market", "C-M2", "手机拥有率", "OWID Global Findex", "≥2018", "已取", ""],
        ["C-Market", "C-M3", "正式借款使用率", "OWID Global Findex", "≥2018", "已取", "正式金融机构，不含向亲友借款"],
        ["C-Market", "C-M4", "银行网点密度", "OWID IMF FAS / World Bank", "≥2019", "已取", "每10万成年人"],
        ["C-Market", "C-M5", "城镇化率", "OWID / World Bank", "≥2020", "已取", ""],
        ["C-Market", "C-M6", "实际贷款利率", "WDI FR.INR.LEND 与同年 CPI", "≥2020", "已取", "((1+贷款)/(1+CPI)-1)"],
        ["C-Market", "C-M7", "存贷利差", "WDI FR.INR.LNDP", "≥2020", "已取", "贷款利率减存款利率，百分点"],
        ["C-Access", "C-A1/A2/A3", "准入三块", "已打开的官网原文；E 只用 Google Play 金融免费榜", "2026-12-18", "榜上同时有个数和安装档的国家用 E；泰国 A2 用官方 25%", "封面数字不进入打分。榜上没有现金贷应用的不写 0。详见「准入依据」"],
    ]
    for r, row in enumerate(src_rows, 1):
        for c, val in enumerate(row, 1):
            cell = src.cell(r, c, val)
            if r == 1:
                cell.fill = header_fill
                cell.font = header_font
            elif row[5] != "已取":
                cell.fill = miss_fill
        src.row_dimensions[r].height = 18
    src.auto_filter.ref = f"A1:G{len(src_rows)}"
    src.freeze_panes = "A2"
    src.column_dimensions["C"].width = 24
    src.column_dimensions["D"].width = 42
    src.column_dimensions["G"].width = 56

    peer = wb.create_sheet("同行样本")
    peer_header = ["ISO3", "私人信贷/GDP", "信贷年份", "三年CAGR%", "CAGR期末年", "18-59岁百万人", "人口年", "网点密度", "网点年", "城镇化%", "城镇化年"]
    for c, val in enumerate(peer_header, 1):
        cell = peer.cell(1, c, val)
        cell.fill = header_fill
        cell.font = header_font
    for i, iso in enumerate(sorted(peer_iso), 2):
        peer.cell(i, 1, iso).font = input_font
        if iso in priv_latest:
            peer.cell(i, 2, round(priv_latest[iso][1], 4)).font = input_font
            peer.cell(i, 3, priv_latest[iso][0]).font = input_font
        if iso in cagr:
            peer.cell(i, 4, round(cagr[iso][1] * 100, 4)).font = input_font
            peer.cell(i, 5, cagr[iso][0]).font = input_font
        if iso in pop:
            peer.cell(i, 6, round(pop[iso][1], 4)).font = input_font
            peer.cell(i, 7, pop[iso][0]).font = input_font
        if iso in branches:
            peer.cell(i, 8, round(branches[iso][1], 4)).font = input_font
            peer.cell(i, 9, branches[iso][0]).font = input_font
        if iso in urban:
            peer.cell(i, 10, round(urban[iso][1], 4)).font = input_font
            peer.cell(i, 11, urban[iso][0]).font = input_font
    peer.freeze_panes = "A2"
    peer.auto_filter.ref = f"A1:K{1+len(peer_iso)}"

    detail = wb.create_sheet("打分明细")
    dheader = ["ISO2", "ISO3", "经济体", "块", "块权重", "编号", "指标", "标准分", "项权重", "原始读数", "来源"]
    for c, val in enumerate(dheader, 1):
        cell = detail.cell(1, c, val)
        cell.fill = header_fill
        cell.font = header_font
    r = 2
    first_row = {}
    for rec in records:
        first_row[rec["iso2"]] = r
        for it in rec["items"]:
            vals = [rec["iso2"], rec["iso3"], rec["name"], it["block"], BLOCK_W[it["block"]], it["id"], it["label"], it["score"], it["weight"], it["raw"] or "", it["source"]]
            for c, val in enumerate(vals, 1):
                cell = detail.cell(r, c, val)
                if c == 8 and val is not None:
                    cell.number_format = "0.00"
                    cell.font = link_font
                if c == 8 and val is None:
                    cell.fill = miss_fill
            r += 1
    last = r - 1
    detail.freeze_panes = "A2"
    detail.auto_filter.ref = f"A1:K{last}"
    detail.column_dimensions["J"].width = 42
    detail.column_dimensions["K"].width = 46
    for col in range(1, 12):
        detail.column_dimensions[get_column_letter(col)].width = max(detail.column_dimensions[get_column_letter(col)].width or 0, 14)

    score = wb.create_sheet("综合分", 0)
    sheader = ["ISO2", "ISO3", "经济体", "综合C分", "覆盖率%", "宏观环境", "宏观覆盖%", "市场规模", "市场覆盖%", "准入", "准入覆盖%"]
    for c, val in enumerate(sheader, 1):
        cell = score.cell(1, c, val)
        cell.fill = header_fill
        cell.font = header_font
    calc_font = Font(color="000000")
    for i, rec in enumerate(records):
        rr = i + 2
        score.cell(rr, 1, rec["iso2"]).font = input_font
        score.cell(rr, 2, rec["iso3"]).font = input_font
        score.cell(rr, 3, rec["name"]).font = input_font
        values = [
            (4, None if rec["total"] is None else round(rec["total"], 2), "0.00"),
            (5, rec["coverage"], "0.0"),
        ]
        for col, block in ((6, "core"), (8, "market"), (10, "access")):
            block_row = rec["blocks"][block]
            values.append((col, None if block_row is None else round(block_row["score"], 2), "0.00"))
            values.append((col + 1, None if block_row is None else round(block_row["coverage"], 1), "0.0"))
        for col, val, fmt in values:
            cell = score.cell(rr, col, val)
            cell.number_format = fmt
            cell.font = calc_font
            if val is None:
                cell.fill = miss_fill
    score.freeze_panes = "A2"
    score.auto_filter.ref = f"A1:K{1+len(records)}"
    score.column_dimensions["C"].width = 28
    for col in ("D", "E", "F", "G", "H", "I", "J", "K"):
        score.column_dimensions[col].width = 14
    access_note = {
        "TH": "A2 用泰国银行利率表，无担保个人贷合计有效利率 25%，费用已含在内。A1 和 A3 用 Google Play 金融免费榜的 E，不用封面数字。",
        "PH": "共和国法第 10881 号只摘出外资可至 100%。直接放贷和牌照路径不齐，不归三档。A1、A2、A3 用 Google Play 金融免费榜的 E。",
        "ID": "POJK 40/2024 的 85% 不是全国单一上限，不改 A1。准入用 Google Play 金融免费榜的 E，不用封面数字。",
        "IN": "2025 年数字贷款方向没有形成 A1 三项，也没有单一法定利率上限。准入用 Google Play 金融免费榜的 E。",
        "HK": "公报写明法定利率上限 48%，费用是否已含在内没有读到，headroom 不算。准入用 Google Play 金融免费榜的 E。",
        "MX": "众议院法律原文这次没有打开。准入用 Google Play 金融免费榜的 E。",
    }
    basis = wb.create_sheet("准入依据", 1)
    bheader = ["ISO2", "ISO3", "经济体", "准入", "准入覆盖%", "A1", "A1依据", "A2", "A2依据", "A3", "A3依据", "官网原文是否进入本次综合分"]
    for c, val in enumerate(bheader, 1):
        cell = basis.cell(1, c, val)
        cell.fill = header_fill
        cell.font = header_font
    for i, rec in enumerate(records):
        rr = i + 2
        by_id = {it["id"]: it for it in rec["items"]}
        block_row = rec["blocks"]["access"]
        basis.cell(rr, 1, rec["iso2"]).font = input_font
        basis.cell(rr, 2, rec["iso3"]).font = input_font
        basis.cell(rr, 3, rec["name"]).font = input_font
        acc_score = None if block_row is None else round(block_row["score"], 2)
        acc_cov = None if block_row is None else round(block_row["coverage"], 1)
        basis.cell(rr, 4, acc_score).number_format = "0.00"
        basis.cell(rr, 5, acc_cov).number_format = "0.0"
        if acc_score is None:
            basis.cell(rr, 4).fill = miss_fill
            basis.cell(rr, 5).fill = miss_fill
        for col, item_id in ((6, "C-A1"), (8, "C-A2"), (10, "C-A3")):
            item = by_id[item_id]
            basis.cell(rr, col, item["score"]).number_format = "0.00"
            basis.cell(rr, col + 1, item["raw"] or "")
            if item["score"] is None:
                basis.cell(rr, col).fill = miss_fill
        entered = access_note.get(rec["iso2"], "官网档案只有监管入口，没有摘出成套原始参数。准入不打分，综合分不因入口网址变化。")
        basis.cell(rr, 12, entered)
    basis.freeze_panes = "A2"
    basis.auto_filter.ref = f"A1:L{1+len(records)}"
    basis.column_dimensions["C"].width = 22
    basis.column_dimensions["G"].width = 36
    basis.column_dimensions["I"].width = 36
    basis.column_dimensions["K"].width = 36
    basis.column_dimensions["L"].width = 62
    for col in ("A", "B", "D", "E", "F", "H", "J"):
        basis.column_dimensions[col].width = 14

    from write_official_access_sheet import add_official_sheet
    add_official_sheet(wb)

    note = wb.create_sheet("计算说明")
    lines = [
        "综合分 = Σ(有效标准分 × 原权重) ÷ 100。宏观环境 40%，市场规模 20%，准入 40%。原权重 = 块权重 × 块内权重 / 100。",
        "块内分 = 已有标准分的项，按现金贷权重加权，只用于展示该块。没有读数的项不写 0 或 50，原权重留在总分 100% 里，没有贡献。",
        "不把缺失写成 0 或 50。监管首页不是参数值。",
        "分位使用并列平均秩：(平均名次-1)/(样本数-1)。样本只含规则连接器里的非汇总经济体。",
        "准入先用已打开的官方原数。官方三项不齐时，A1 用 E；没有官方利率上限时，A2 用 M6/M7 与 E；没有官方汇出成本时，A3 用 E 与汇率。E 只用来自 2026-12-18 Google Play 金融免费榜的个数和全球安装档下限。封面数字和 iPhone 个数都不进入 E。榜上没有现金贷应用、或没有安装档的，E 不计算，不写 0。",
        "C-A1 官方三档只在外资持股上限、能否直接放贷、牌照路径三项都有明确答案且口径与观察期一致时使用：开放 100，限制 60，禁止 0。外资不能直接放贷但可通过本地持牌主体开展，归限制，不归禁止。只有持股上限为 0、官方明确禁止外资进入，或没有可获得的牌照路径，才归 0。三项不齐则改用 E，不写 0。",
        "泰国 A2 用合计 25% 上限。菲律宾只摘出外资 100%，印度、香港、墨西哥没有形成可打分的官方准入原数，这几国的准入用 E。",
        "政策利率沿用规则观察日 2026-12-17 的连接器，不把缺失的国家写成高利率。",
        "政府债务、主权评级、数字支付仍未写入本表。",
        "C-Access 页的 Google Play 个数和下载量来自 2026-12-18 该国金融免费榜。综合分里的 E 用这两列。iPhone 个数不进入 E，iPhone 没有公开下载量。下载量是全球安装档下限，不是该国单独下载量，也不是全市场个数。",
        f"数据提取日 {ASOF}。黄底是这次没有取到的来源。各国准入是否进入综合分，见「准入依据」。",
    ]
    for i, line in enumerate(lines, 1):
        note.cell(i, 1, line)
    note.column_dimensions["A"].width = 110
    wb.save(OUT_XLSX)


if __name__ == "__main__":
    main()
