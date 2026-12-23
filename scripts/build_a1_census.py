"""One-day full-market app census for C-A1.

Same five English queries for every desk country, on 2026-12-18.
App count comes from the iTunes country store. An app is kept only when the
listing is a consumer loan product and it does not name a different desk
country. Apps that name no country and show up in three or more stores are
treated as cross-listed noise and are not counted. Installs are the sum of
Google Play install-bucket floors for titles that match. Unmatched apps add
nothing to installs. A failed store query leaves the country unscored.
"""

from __future__ import annotations

import json
import re
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from difflib import SequenceMatcher
from pathlib import Path

import openpyxl
from google_play_scraper import search as play_search
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "web" / "data" / "c-score-raw" / "a1-census"
OUT_XLSX = ROOT / "全市场App普查_A1.xlsx"
ASOF = "2026-12-18"
QUERIES = ["personal loan", "cash loan", "instant loan", "payday loan", "online loan"]
UA = {"User-Agent": "market-research/a1-census"}

INCLUDE = re.compile(
    r"loan|lend|pinjaman|pr[eé]stamo|empr[eé]stimo|สินเชื่อ|กู้เงิน|vay |借款|贷款|займ|cash advance|payday",
    re.I,
)
EXCLUDE = re.compile(
    r"calculator|\bcalc\b|\bemi\b|credit score|credit report|\bcibil\b|insurance|mortgage|"
    r"mobile ?banking|\bbanking\b|\bbank\b|home loan|student loan|tracker|\bmanager\b|"
    r"compare loans|loan guide|interest guide|\bwallet\b|\bupi\b",
    re.I,
)
SKIP_CCY = {"USD", "EUR", "XOF", "XAF", "XCD", "XPF"}
EXTRA = {
    "US": ["usa", "u.s.", "u.s.a.", "united states"],
    "GB": ["uk", "u.k.", "britain", "british"],
    "AE": ["uae", "emirates", "dubai", "abu dhabi"],
    "KR": ["korea", "korean"],
    "VN": ["vietnam", "viet nam", "vietnamese"],
    "TR": ["turkey", "turkiye", "türkiye"],
    "RU": ["russia", "russian"],
    "CI": ["ivory coast", "cote d'ivoire", "côte d'ivoire"],
    "CD": ["drc", "congo"],
    "PH": ["pilipinas", "filipino", "philippine"],
    "NL": ["holland", "dutch"],
    "HK": ["hong kong"],
    "TW": ["taiwan"],
    "ZA": ["south africa"],
    "CZ": [],
}


def load_countries():
    score = json.loads((ROOT / "web" / "src" / "data" / "cashloanCScore.json").read_text())
    wb = openpyxl.load_workbook(ROOT / "CHUAN_C卡现金贷综合评分规则_V7_7_4.xlsx", data_only=True)
    ws = wb["V761_C-Core全球汇率连接器"]
    header = [c.value for c in next(ws.iter_rows(min_row=1, max_row=1))]
    idx = {name: header.index(name) for name in header}
    currency = {}
    for row in ws.iter_rows(min_row=2, values_only=True):
        if row[idx["ISO3"]]:
            currency[row[idx["ISO3"]]] = row[idx["本币"]]
    rate = wb["V761_C-Core政策利率连接器"]
    header = [c.value for c in next(rate.iter_rows(min_row=1, max_row=1))]
    idx = {name: header.index(name) for name in header}
    iso2_of = {}
    for row in rate.iter_rows(min_row=2, values_only=True):
        if row[idx["ISO3"]] and row[idx["ISO2"]]:
            iso2_of[row[idx["ISO3"]]] = row[idx["ISO2"]]
    countries = []
    for iso2, row in score["countries"].items():
        iso3 = row.get("iso3") or ""
        countries.append({
            "iso2": iso2,
            "iso3": iso3,
            "name": row.get("name") or iso2,
            "currency": currency.get(iso3) or "",
        })
    countries.sort(key=lambda item: item["iso2"])
    return countries


def markers_for(countries):
    bag = {row["iso2"]: [] for row in countries}
    for row in countries:
        bag[row["iso2"]].append(row["name"])
        bag[row["iso2"]].extend(EXTRA.get(row["iso2"], []))
        code = (row["currency"] or "").upper()
        if code and code not in SKIP_CCY and len(code) == 3:
            bag[row["iso2"]].append(code)
    compiled = []
    for iso2, words in bag.items():
        for word in words:
            token = word.strip().lower()
            if len(token) < 3:
                continue
            compiled.append((len(token), iso2, re.compile(rf"(?<!\w){re.escape(token)}(?!\w)", re.I)))
    compiled.sort(key=lambda item: -item[0])
    return compiled


def named_countries(text, compiled):
    found = []
    seen = set()
    for _, iso2, pattern in compiled:
        if iso2 in seen:
            continue
        if pattern.search(text or ""):
            seen.add(iso2)
            found.append(iso2)
    return found


def itunes(term, country):
    url = "https://itunes.apple.com/search?" + urllib.parse.urlencode({
        "term": term,
        "country": country.lower(),
        "entity": "software",
        "limit": 50,
    })
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as res:
        return json.loads(res.read().decode()).get("results", [])


def keep_title(title):
    if not title or EXCLUDE.search(title):
        return False
    return bool(INCLUDE.search(title))


def fetch_query(term, country):
    last = "HTTPError"
    for attempt in range(5):
        time.sleep(1.2)
        try:
            return itunes(term, country), ""
        except Exception as exc:
            code = getattr(exc, "code", "")
            last = f"{type(exc).__name__} {code}".strip()
            if code in (400, 404):
                return [], last
            time.sleep(2.5 * (attempt + 1))
    return [], last


def fetch_country(iso2):
    dest = CACHE / "itunes" / f"{iso2}.json"
    if dest.exists() and dest.stat().st_size > 20:
        cached = json.loads(dest.read_text())
        if not cached.get("errors"):
            return iso2, cached, None
    apps = {}
    errors = []
    for query in QUERIES:
        rows, err = fetch_query(query, iso2)
        if err:
            errors.append(f"{query}: {err}")
            continue
        for row in rows:
            if row.get("primaryGenreName") != "Finance":
                continue
            if not keep_title(row.get("trackName")):
                continue
            apps[str(row.get("trackId"))] = {
                "trackId": row.get("trackId"),
                "title": row.get("trackName") or "",
                "bundleId": row.get("bundleId") or "",
                "description": (row.get("description") or "")[:1500],
                "query": query,
            }
        time.sleep(0.4)
    payload = {"apps": list(apps.values()), "errors": errors, "queries": len(QUERIES)}
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    return iso2, payload, None


def install_floor(text):
    if not text:
        return None
    token = str(text).replace("+", "").replace(" ", "").replace("\xa0", "")
    if token.count(".") > 1:
        token = token.replace(".", "")
    if token.count(",") > 1:
        token = token.replace(",", "")
    token = token.replace(",", "")
    if token.count(".") == 1:
        left, right = token.split(".")
        token = left + right if len(right) == 3 else left
    try:
        return int(token)
    except ValueError:
        return None


def norm(title):
    return re.sub(r"[^a-z0-9]+", " ", (title or "").lower()).strip()


def title_score(left, right):
    a, b = norm(left), norm(right)
    if not a or not b:
        return 0
    if a == b or a.startswith(b) or b.startswith(a):
        return 1
    first_a, first_b = a.split()[0], b.split()[0]
    ratio = SequenceMatcher(None, a, b).ratio()
    if first_a == first_b and len(first_a) >= 4:
        return max(ratio, 0.86)
    return ratio


def play_floor(title, country):
    key = norm(title)
    dest = CACHE / "play" / f"{country}-{re.sub(r'[^a-z0-9]+', '-', key)[:70]}.json"
    if dest.exists():
        return json.loads(dest.read_text())
    best = {"title": title, "country": country, "floor": None, "appId": "", "matched": "", "score": 0, "error": "no result"}
    rows = []
    for attempt in range(4):
        try:
            rows = play_search(title, lang="en", country=country.lower(), n_hits=5)
            best["error"] = ""
            break
        except Exception as exc:
            best["error"] = type(exc).__name__
            rows = []
            time.sleep(1.5 * (attempt + 1))
    for row in rows:
        score = title_score(title, row.get("title"))
        if score > best.get("score", 0):
            best = {
                "title": title,
                "country": country,
                "matched": row.get("title"),
                "appId": row.get("appId"),
                "floor": install_floor(row.get("installs")),
                "installs": row.get("installs"),
                "score": round(score, 3),
                "error": "",
            }
    if best.get("score", 0) < 0.8:
        best["floor"] = None
        best["rejected"] = True
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not best.get("error"):
        dest.write_text(json.dumps(best, ensure_ascii=False), encoding="utf-8")
    time.sleep(0.35)
    return best


def app_points(count):
    if count <= 0:
        return 0
    if count <= 4:
        return 20
    if count <= 9:
        return 40
    if count <= 14:
        return 60
    if count <= 24:
        return 80
    return 100


def install_points(millions):
    if millions <= 0:
        return 0
    if millions <= 1:
        return 20
    if millions <= 10:
        return 40
    if millions <= 50:
        return 70
    if millions <= 100:
        return 85
    return 100


def assign(countries):
    compiled = markers_for(countries)
    raw = {}
    for row in countries:
        path = CACHE / "itunes" / f"{row['iso2']}.json"
        raw[row["iso2"]] = json.loads(path.read_text()) if path.exists() else {"apps": [], "errors": ["没有下载"], "queries": 5}
    presence = {}
    for iso2, payload in raw.items():
        for app in payload["apps"]:
            presence.setdefault(str(app["trackId"]), set()).add(iso2)
    kept_rows = []
    dropped_rows = []
    by_country = {row["iso2"]: [] for row in countries}
    for iso2, payload in raw.items():
        for app in payload["apps"]:
            text = f"{app['title']}\n{app['description']}"
            named = named_countries(text, compiled)
            stores = presence.get(str(app["trackId"]), set())
            reason = ""
            keep = False
            if named and iso2 not in named:
                reason = "文案写的是其他国家：" + ",".join(named)
            elif named and iso2 in named:
                keep = True
                reason = "文案写明本国"
            elif len(stores) >= 3:
                reason = f"没有国家名，且出现在 {len(stores)} 个商店"
            else:
                keep = True
                reason = "只在本国商店出现"
            record = {
                "iso2": iso2,
                "trackId": app["trackId"],
                "title": app["title"],
                "bundleId": app["bundleId"],
                "reason": reason,
                "stores": len(stores),
            }
            if keep:
                kept_rows.append(record)
                by_country[iso2].append(record)
            else:
                dropped_rows.append(record)
    return raw, by_country, dropped_rows


def write_outputs(countries, raw, by_country, dropped, play):
    summary = []
    for row in countries:
        payload = raw[row["iso2"]]
        apps = by_country[row["iso2"]]
        # one title can be returned by several queries; trackId already unique
        seen = {}
        for app in apps:
            seen[str(app["trackId"])] = app
        apps = list(seen.values())
        floors = []
        matched = 0
        for app in apps:
            info = play.get(norm(app["title"])) or {}
            floor = info.get("floor")
            app["playFloor"] = floor
            app["playId"] = info.get("appId") or ""
            app["playMatch"] = info.get("matched") or ""
            if isinstance(floor, int):
                matched += 1
                floors.append(floor)
        install_sum = sum(floors)
        store_ok = len(payload.get("errors") or []) <= 1
        count = len(apps) if store_ok else None
        matched_rate = (matched / len(apps)) if apps else 0
        # A zero English-language result is not a measured empty market.
        # Unmatched Play listings are missing floors, not zero installs.
        scorable = bool(store_ok and count and matched_rate >= 0.5)
        millions = install_sum / 1e6 if scorable else None
        e_score = None
        if scorable:
            e_score = 0.5 * app_points(count) + 0.5 * install_points(millions)
        summary.append({
            "iso2": row["iso2"],
            "name": row["name"],
            "complete": store_ok,
            "scorable": scorable,
            "errors": payload.get("errors") or [],
            "appCount": count,
            "installFloor": install_sum if scorable else None,
            "playMatched": matched,
            "appScore": None if count is None else app_points(count),
            "installScore": None if millions is None else install_points(millions),
            "E": None if e_score is None else round(e_score, 2),
            "apps": apps,
        })
    (CACHE / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

    wb = openpyxl.Workbook()
    header_fill = PatternFill("solid", fgColor="1F4E79")
    header_font = Font(color="FFFFFF", bold=True)
    miss = PatternFill("solid", fgColor="FFF2CC")
    ws = wb.active
    ws.title = "各国A1"
    headers = ["ISO2", "经济体", "商店查询完成", "可打A1", "App个数", "个数分", "安装下限", "安装分", "已匹配Play", "E", "查询错误"]
    for col, value in enumerate(headers, 1):
        cell = ws.cell(1, col, value)
        cell.fill = header_fill
        cell.font = header_font
    for i, row in enumerate(summary, 2):
        values = [
            row["iso2"], row["name"], "是" if row["complete"] else "否",
            "是" if row["scorable"] else "否",
            row["appCount"], row["appScore"],
            None if row["installFloor"] is None else row["installFloor"],
            row["installScore"], row["playMatched"], row["E"],
            "; ".join(row["errors"]),
        ]
        for col, value in enumerate(values, 1):
            cell = ws.cell(i, col, value)
            if not row["scorable"]:
                cell.fill = miss
        ws.cell(i, 7).number_format = "#,##0"
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:J{1+len(summary)}"
    ws.column_dimensions["B"].width = 28
    ws.column_dimensions["J"].width = 40

    detail = wb.create_sheet("计入的应用")
    for col, value in enumerate(["ISO2", "trackId", "标题", "原因", "出现商店数", "Play安装下限", "Play包名"], 1):
        cell = detail.cell(1, col, value)
        cell.fill = header_fill
        cell.font = header_font
    r = 2
    for row in summary:
        for app in row["apps"]:
            for col, value in enumerate([
                row["iso2"], app["trackId"], app["title"], app["reason"], app["stores"],
                app.get("playFloor"), app.get("playId"),
            ], 1):
                detail.cell(r, col, value)
            r += 1
    detail.freeze_panes = "A2"
    detail.column_dimensions["C"].width = 42
    detail.column_dimensions["D"].width = 28

    drop = wb.create_sheet("未计入")
    for col, value in enumerate(["ISO2", "trackId", "标题", "原因", "出现商店数"], 1):
        cell = drop.cell(1, col, value)
        cell.fill = header_fill
        cell.font = header_font
    for i, app in enumerate(dropped, 2):
        for col, value in enumerate([app["iso2"], app["trackId"], app["title"], app["reason"], app["stores"]], 1):
            drop.cell(i, col, value)
    drop.freeze_panes = "A2"
    drop.column_dimensions["C"].width = 42
    drop.column_dimensions["D"].width = 36

    note = wb.create_sheet("说明")
    lines = [
        f"普查日 {ASOF}。五个查询对所有国家相同：{', '.join(QUERIES)}。",
        "App 个数来自 iTunes 该国商店，类别限于 Finance，标题要含贷款词，并排除计算器、银行综合 App、保险、房贷、学贷、记账和管理工具。",
        "文案写明是别的国家的，不计入。没有国家名、但在 3 个及以上国家商店都出现的，视为跨店噪声，不计入。",
        "安装量是这些 App 里，标题能对上 Google Play 的安装档下限之和。对不上的不估安装量。",
        "E 只在两个条件都成立时计算：App 个数大于 0，且至少一半 App 对上了 Google Play 安装档。英文查询结果为 0 不记成市场为零。对不上的安装档不记成 0。",
        "这一版只准备 A1。菲律宾已有的官方外资 100% 仍覆盖普查结果。A2、A3 这次不改。",
    ]
    for i, line in enumerate(lines, 1):
        note.cell(i, 1, line)
    note.column_dimensions["A"].width = 120
    for sheet in (ws, detail, drop):
        for col in range(1, 8):
            sheet.column_dimensions[get_column_letter(col)].width = max(sheet.column_dimensions[get_column_letter(col)].width or 0, 14)
    wb.save(OUT_XLSX)
    done = sum(1 for row in summary if row["complete"])
    print("countries", len(summary), "complete", done, "with apps", sum(1 for row in summary if (row["appCount"] or 0) > 0))
    for row in summary:
        if row["iso2"] in {"ID", "TH", "PH", "IN", "US", "MX", "NG", "AE", "BR", "GB"}:
            print(row["iso2"], row["appCount"], None if row["installFloor"] is None else round(row["installFloor"] / 1e6, 1), row["E"], row["playMatched"])


def main():
    countries = load_countries()
    print("fetch", len(countries))
    for done, row in enumerate(countries, 1):
        iso2, payload, _ = fetch_country(row["iso2"])
        if done % 8 == 0 or payload.get("errors"):
            print(" ", done, iso2, "apps", len(payload["apps"]), "err", payload.get("errors"))
    raw, by_country, dropped = assign(countries)
    titles = {}
    for iso2, apps in by_country.items():
        for app in apps:
            titles.setdefault(norm(app["title"]), (app["title"], iso2))
    print("play lookups", len(titles))
    play = {}
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = {pool.submit(play_floor, title, iso2): title for title, iso2 in titles.values()}
        n = 0
        for fut in as_completed(futures):
            info = fut.result()
            play[norm(info["title"])] = info
            n += 1
            if n % 40 == 0:
                print(" play", n)
    write_outputs(countries, raw, by_country, dropped, play)


if __name__ == "__main__":
    main()
