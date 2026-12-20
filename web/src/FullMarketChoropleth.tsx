/**
 * 大屏全市场在贷 · 绿色面填（无点阵）
 * 顶栏：合计
 * 展业国：深蓝描边 + 圆心数字（已投生产商数）
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import worldTopology from "world-atlas/countries-110m.json";
import { countryPageHref } from "./countryPage";
import { countryLabel, countryLanguageLine, useLocale } from "./locale";
import { MACRO_SCORE_HELP, scoreCashloanMacro } from "./data/cashloanMacroScore";
import { aggregateLendingUsdBn } from "./LendingHeatGlobe";
import { summarizeNbfcForCountry } from "./data/countryZoomDetails";
import {
  INVESTED_BY_CODE,
  PRODUCER_HOLDINGS,
  formatUsdCompact,
} from "./data/producerHoldings";
import { COUNTRY_IMF_WB } from "./data/countryImfWb";
import { CashloanCountryCompare, CashloanCountrySheet, CountryCompareButton, MacroScoreBreakdown, MacroScoreRadar } from "./CashloanCountrySheet";
import {
  MapDetailShell,
  MapChip,
  MapSvgFrame,
  MapTooltip,
  SteppedLegend,
  MapSideLegend,
  MapMetricBlock,
  useMapChrome,
  Button,
  type MapLegendPlacement,
  useMapViewport,
  mapFrameWidth,
} from "./HeatMapChrome";
import {
  CHUAN_CREAM,
  CHUAN_INK,
  CHUAN_OCEAN,
  CHUAN_SAND,
  heatColorChuan,
  heatColorGreen,
  heatColorInvestedForest,
  logHeatNorm,
} from "./heatMapTheme";
import { useGuestMask } from "./PartnerHoldingsSection";
import { SENSITIVE_MASK } from "./authAccess";

type CountryProps = { name?: string };


const N3_TO_A2: Record<string, string> = {
  "356": "IN",
  "156": "CN",
  "392": "JP",
  "360": "ID",
  "764": "TH",
  "458": "MY",
  "484": "MX",
  "050": "BD",
  "50": "BD",
  "710": "ZA",
  "144": "LK",
  "288": "GH",
  "586": "PK",
  "566": "NG",
  "404": "KE",
  "158": "TW",
  "410": "KR",
  "704": "VN",
  "608": "PH",
  "840": "US",
  "124": "CA",
  "826": "GB",
  "076": "BR",
  "76": "BR",
  "170": "CO",
  "032": "AR",
  "32": "AR",
  "604": "PE",
  "152": "CL",
  "818": "EG",
  "504": "MA",
  "682": "SA",
  "784": "AE",
  "792": "TR",
  "368": "IQ",
  "364": "IR",
  "400": "JO",
  "422": "LB",
  "434": "LY",
  "729": "SD",
  "788": "TN",
  "012": "DZ",
  "12": "DZ",
  "048": "BH",
  "48": "BH",
  "414": "KW",
  "512": "OM",
  "634": "QA",
  "887": "YE",
  "275": "PS",
  "376": "IL",
  "496": "MN",
  "398": "KZ",
  "860": "UZ",
  "417": "KG",
  "762": "TJ",
  "795": "TM",
  "834": "TZ",
  "800": "UG",
  "646": "RW",
  "231": "ET",
  "384": "CI",
  "686": "SN",
  "120": "CM",
  "024": "AO",
  "24": "AO",
  "508": "MZ",
  "894": "ZM",
  "716": "ZW",
  "072": "BW",
  "72": "BW",
  "516": "NA",
  "480": "MU",
  "450": "MG",
  "204": "BJ",
  "854": "BF",
  "466": "ML",
  "180": "CD",
  "266": "GA",
  "276": "DE",
  "250": "FR",
  "528": "NL",
  "724": "ES",
  "620": "PT",
  "380": "IT",
  "752": "SE",
  "616": "PL",
  "372": "IE",
  "643": "RU",
  "344": "HK",
  "702": "SG",
};

function normId(id: string | number | undefined): string {
  if (id == null) return "";
  return String(id).replace(/^0+/, "") || "0";
}

function formatUsdTn(bn: number): string {
  if (!(bn > 0)) return "—";
  return formatUsdCompact(bn * 1e9);
}

type HoverInfo = {
  a2: string;
  name: string;
  usdBn: number;
  investedUsd: number;
  investedInvestmentUsd: number;
  investedCount: number;
  nbfcCount: string;
  defaultRate: string;
  x: number;
  y: number;
};

const HK_FOCUS_FEATURE = {
  type: "Feature",
  properties: { name: "Hong Kong" },
  geometry: {
    type: "Point",
    coordinates: [114.17, 22.32],
  },
} as unknown as Feature<Geometry, CountryProps>;

/** 地图顶栏高度：合计/小指标专用条，避免叠在球面图上 */
const MAP_TOP_CHROME = 64;
const INVESTED_BADGE_LL: Record<string, [number, number]> = {
  MX: [-102.5, 23.6],
  TH: [100.5, 15.2],
  ID: [113.5, -2.5],
  PH: [121.8, 12.3],
  HK: [114.17, 22.32],
  IN: [78.9, 22.0],
};

/** 已投国名相对落点的偏移，避开东南亚挤在一起 */
const INVESTED_NAME_NUDGE: Record<string, [number, number]> = {
  IN: [-8, -14],
  TH: [0, -16],
  HK: [28, -12],
  PH: [26, 6],
  ID: [0, 16],
  MX: [0, 14],
};

function roundedMacroScore(code: string): number | null {
  const score = scoreCashloanMacro(code);
  return score == null ? null : Math.round(score);
}

function InvestedNameMark({ a2, x, y }: { a2: string; x: number; y: number }) {
  const { lang } = useLocale();
  const name = countryLabel(a2, lang);
  const score = roundedMacroScore(a2);
  const scoreText = score == null ? "" : String(score);
  const [dx, dy] = INVESTED_NAME_NUDGE[a2] ?? [0, -14];
  const fontSize = 11;
  const padX = 6;
  const charW = /[A-Za-z]/.test(name) ? fontSize * 0.62 : fontSize;
  const nameW = Math.max(name.length * charW + padX * 2, 28);
  const scoreW = scoreText ? scoreText.length * 7 + padX * 2 : 0;
  const h = 18;
  const left = x + dx - nameW / 2;
  const top = y + dy - h / 2;
  const textY = top + 13;
  const scoreTop = top + h + 3;
  const scoreLeft = left + (nameW - scoreW) / 2;
  return (
    <g data-a2={a2} data-invested-badge={a2} style={{ cursor: "pointer" }}>
      <rect
        x={left}
        y={top}
        width={nameW}
        height={h}
        rx={2}
        fill={CHUAN_CREAM}
        stroke={CHUAN_INK}
        strokeWidth={0.8}
      />
      <text
        x={left + nameW / 2}
        y={textY}
        textAnchor="middle"
        fill={CHUAN_INK}
        fontSize={fontSize}
        fontWeight={600}
        fontFamily='"DM Sans", "PingFang SC", "Noto Sans SC", sans-serif'
        style={{ pointerEvents: "none" }}
      >
        {name}
      </text>
      {scoreText ? (
        <>
          <rect
            x={scoreLeft}
            y={scoreTop}
            width={scoreW}
            height={h}
            rx={2}
            fill={CHUAN_INK}
            stroke={CHUAN_INK}
            strokeWidth={0.8}
          />
          <text
            x={scoreLeft + scoreW / 2}
            y={scoreTop + 13}
            textAnchor="middle"
            fill={CHUAN_CREAM}
            fontSize={fontSize}
            fontWeight={700}
            fontFamily='"DM Sans", "PingFang SC", "Noto Sans SC", sans-serif'
            style={{ pointerEvents: "none", fontVariantNumeric: "tabular-nums" }}
          >
            {scoreText}
          </text>
        </>
      ) : null}
    </g>
  );
}

function MacroScoreMark({ code }: { code: string }) {
  const { c } = useMapChrome();
  const { t } = useLocale();
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hover || pinned;
  const score = scoreCashloanMacro(code);
  return (
    <div
      style={{ position: "relative", display: "flex", alignItems: "center", gap: 8 }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <MacroScoreRadar code={code} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ fontSize: 18, fontWeight: 650, color: c.text, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
        {t("国家综合打分")} {score == null ? "—" : Math.round(score)}
      </span>
      <button
        type="button"
        aria-label={t("国家综合打分计算说明")}
        aria-expanded={open}
        onClick={() => setPinned((v) => !v)}
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          border: `1px solid ${c.panelBorder}`,
          background: "transparent",
          color: c.textTertiary,
          fontSize: 13,
          fontWeight: 650,
          lineHeight: 1,
          cursor: "pointer",
          padding: 0,
        }}
      >
        ?
      </button>
      </div>
      <MacroScoreBreakdown code={code} />
      </div>
      {open ? (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: 340,
            zIndex: 5,
            padding: "12px 14px",
            borderRadius: 8,
            border: `1px solid ${c.panelBorder}`,
            background: c.panelBg,
            boxShadow: "0 8px 24px rgba(35, 41, 70, 0.12)",
            fontSize: 13,
            fontWeight: 400,
            lineHeight: 1.55,
            color: c.text,
          }}
        >
          {MACRO_SCORE_HELP.map((line) => (
            <div key={line} style={{ marginBottom: 6 }}>
              {t(line)}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function DetailPanel({
  code,
  onClose,
  overlay = false,
}: {
  code: string;
  onClose: () => void;
  overlay?: boolean;
}) {
  const { lang } = useLocale();
  const name = countryLabel(code, lang);
  const langLine = countryLanguageLine(code, lang);
  const [compareCode, setCompareCode] = useState<string | null>(null);
  useEffect(() => {
    setCompareCode(null);
  }, [code]);

  return (
    <MapDetailShell
      title={`${name} · ${code}`}
      subtitle={langLine || undefined}
      onClose={onClose}
      overlay={overlay}
      fillScreen
      pageHref={countryPageHref(code)}
      headerAside={
        <>
          <MacroScoreMark code={code} />
          <CountryCompareButton current={code} value={compareCode} onChange={setCompareCode} />
        </>
      }
    >
      {compareCode ? (
        <CashloanCountryCompare left={code} right={compareCode} />
      ) : (
        <CashloanCountrySheet code={code} />
      )}
    </MapDetailShell>
  );
}

export function FullMarketChoropleth({
  height = 520,
  fill = false,
  legendPlacement = "bottom",
  showMarket = true,
  showInvested = true,
  mapCorner,
  regionZoomCodes = null,
  onCountrySelect,
  unmasked = false,
  defaultYaw = 0,
  investedMarker = "count",
  tone = "default",
  detailFill = false,
  detailCode = null,
  onDetailClose,
}: {
  height?: number;
  fill?: boolean;
  legendPlacement?: MapLegendPlacement;
  showMarket?: boolean;
  showInvested?: boolean;
  /** 叠在地图框右上角（全屏按钮等） */
  mapCorner?: ReactNode;
  /** 大屏区域缩放：ISO2 列表；空/null 为全球 */
  regionZoomCodes?: string[] | null;
  /** 点选有数据的国家；个人现金贷入口用来把国家带进下一步 */
  onCountrySelect?: (code: string) => void;
  /** 不读登录态，展业金额与机构名原样显示 */
  unmasked?: boolean;
  /** 太平洋居中：东南亚在左、美国在右。0 为大西洋居中 */
  defaultYaw?: number;
  /** 已投标记：家数圆点，或国家名 */
  investedMarker?: "count" | "name";
  /** chuanx 奶油 / 藏青 */
  tone?: "default" | "chuan";
  /** 点国家后铺满屏幕，按现金贷档案顺序展开 */
  detailFill?: boolean;
  /** 从标的总览跳进来时直接打开这一国的宏观页 */
  detailCode?: string | null;
  onDetailClose?: () => void;
}) {
  const { c } = useMapChrome();
  const { lang, t } = useLocale();
  const { aspect, focusRightFrac, focusMapMinFrac } = useMapViewport(fill);
  const width = mapFrameWidth(height, aspect);
  const bottomLegend = fill || legendPlacement === "bottom";
  const place: MapLegendPlacement = bottomLegend ? "bottom" : "side";
  /** 大屏嵌入：指标栏在地图上方自然排版，避免 absolute 叠层 + overflow 裁切 */
  const headerFlow = !fill && bottomLegend;
  const { guest, maskUsd } = useGuestMask(unmasked);

  const [focus, setFocus] = useState<string | null>(null);
  const mapTopPad = focus ? 12 : fill || !bottomLegend ? MAP_TOP_CHROME + 4 : 12;
  const [hover, setHover] = useState<HoverInfo | null>(null);
  /** 横向旋转角（经度，度）；拖动地图左右转动 */
  const [yaw, setYaw] = useState(defaultYaw);
  const chuan = tone === "chuan";
  const mapWrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    yaw0: number;
    moved: boolean;
    capturing: boolean;
  } | null>(null);

  const regionSet = useMemo(
    () => (regionZoomCodes?.length ? new Set(regionZoomCodes) : null),
    [regionZoomCodes],
  );
  const regionKey = regionZoomCodes?.slice().sort().join(",") ?? "";
  useEffect(() => {
    setFocus(null);
    setYaw(defaultYaw);
    setHover(null);
  }, [regionKey, defaultYaw]);
  useEffect(() => {
    if (!detailFill) {
      if (detailCode) setFocus(detailCode);
      return;
    }
    setFocus(detailCode ?? null);
  }, [detailCode, detailFill]);

  function closeDetail() {
    setFocus(null);
    onDetailClose?.();
  }

  const lendingAll = useMemo(() => aggregateLendingUsdBn(), []);
  const lending = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [code, bn] of Object.entries(lendingAll)) {
      if (regionSet && !regionSet.has(code)) continue;
      out[code] = bn;
    }
    return out;
  }, [lendingAll, regionSet]);

  const investedOutstanding = useMemo(() => {
    const out: Record<string, number> = {};
    for (const country of PRODUCER_HOLDINGS.countries) {
      if (country.outstanding_usd_for_heat > 0) {
        // 展业层不受 IMF/世行筛选影响（筛选只收窄市场面填）
        out[country.country_code] = country.outstanding_usd_for_heat;
      }
    }
    return out;
  }, []);

  const marketOn = showMarket;
  const investedOn = showInvested;
  const both = marketOn && investedOn;

  /** 面填主层数值：市场放贷 bn / 展业在贷 usd */
  const fillValues = useMemo(() => {
    if (marketOn) return lending;
    return Object.fromEntries(
      Object.entries(investedOutstanding)
        .filter(([k]) => !regionSet || regionSet.has(k))
        .map(([k, v]) => [k, v / 1e9]),
    );
  }, [marketOn, lending, investedOutstanding, regionSet]);

  const fillVals = useMemo(() => Object.values(fillValues).filter((v) => v > 0), [fillValues]);
  const maxV = useMemo(() => Math.max(...fillVals, 1e-9), [fillVals]);
  const minV = useMemo(() => Math.min(...fillVals, maxV), [fillVals, maxV]);

  const intensity = (v: number) => logHeatNorm(v, Math.max(minV, 1e-6), maxV);

  const filteredSumBn = useMemo(
    () => Object.values(lending).reduce((s, v) => s + v, 0),
    [lending],
  );
  const marketAllSumBn = useMemo(
    () => Object.values(lendingAll).reduce((s, v) => s + v, 0),
    [lendingAll],
  );
  const investedSumUsd = useMemo(
    () => Object.values(investedOutstanding).reduce((s, n) => s + n, 0),
    [investedOutstanding],
  );
  const coveredCountries = useMemo(() => Object.keys(COUNTRY_IMF_WB.byCode).length, []);
  const dataCountries = useMemo(
    () => Object.keys(lending).filter((code) => (lending[code] ?? 0) > 0).length,
    [lending],
  );
  const investedCountryCount = PRODUCER_HOLDINGS.countries.length;

  const marketVsInvestedPct =
    (marketOn ? filteredSumBn : marketAllSumBn) > 0
      ? (investedSumUsd / 1e9 / (marketOn ? filteredSumBn : marketAllSumBn)) * 100
      : null;
  const legendLowHigh = useMemo(() => {
    if (!(fillVals.length > 0)) return { low: undefined as string | undefined, high: undefined as string | undefined };
    if (marketOn) {
      return {
        low: formatUsdTn(minV),
        high: formatUsdTn(maxV),
      };
    }
    // 仅展业面填：色阶为热力在贷，访客不可见具体金额区间
    if (guest) {
      return { low: SENSITIVE_MASK, high: SENSITIVE_MASK };
    }
    return {
      low: formatUsdCompact(minV * 1e9),
      high: formatUsdCompact(maxV * 1e9),
    };
  }, [fillVals.length, marketOn, minV, maxV, guest]);

  const countries = useMemo(() => {
    const topo = worldTopology as {
      type: "Topology";
      objects: { countries: object };
      arcs: unknown;
    };
    return feature(topo as never, topo.objects.countries as never) as unknown as FeatureCollection<
      Geometry,
      CountryProps
    >;
  }, []);

  function a2Of(f: Feature<Geometry, CountryProps>): string | null {
    const n3 = String(f.id);
    const stripped = normId(n3);
    return N3_TO_A2[n3] ?? N3_TO_A2[stripped] ?? N3_TO_A2[n3.padStart(3, "0")] ?? null;
  }

  const focusFeature = useMemo(() => {
    if (!focus) return null;
    const found = countries.features.find((f) => a2Of(f) === focus) ?? null;
    if (found) return found;
    if (focus === "HK") return HK_FOCUS_FEATURE;
    return null;
  }, [focus, countries]);

  const regionFeature = useMemo(() => {
    if (!regionZoomCodes?.length) return null;
    const set = new Set(regionZoomCodes);
    const feats = countries.features.filter((f) => {
      const a2 = a2Of(f);
      return a2 != null && set.has(a2);
    });
    return feats.length
      ? ({ type: "FeatureCollection", features: feats } as FeatureCollection<Geometry, CountryProps>)
      : null;
  }, [regionZoomCodes, countries]);

  const { pathGen, outline, projection } = useMemo(() => {
    const proj = geoNaturalEarth1();
    if (focusFeature) {
      const rightPad = bottomLegend ? Math.round(width * focusRightFrac) : 28;
      proj.fitExtent(
        [
          [28, mapTopPad],
          [Math.max(width - rightPad, width * focusMapMinFrac), height - 36],
        ],
        focusFeature,
      );
    } else if (regionFeature) {
      proj.fitExtent(
        [
          [28, mapTopPad + 4],
          [width - 28, height - 28],
        ],
        regionFeature,
      );
    } else {
      proj.rotate([yaw, 0, 0]);
      proj.fitExtent(
        [
          [12, mapTopPad],
          [width - 12, height - 12],
        ],
        { type: "Sphere" },
      );
    }
    const path = geoPath(proj);
    return { pathGen: path, outline: path({ type: "Sphere" }) ?? "", projection: proj };
  }, [focusFeature, regionFeature, width, height, bottomLegend, yaw, focusRightFrac, focusMapMinFrac, mapTopPad]);

  const graticulePath = useMemo(() => pathGen(geoGraticule10()) ?? "", [pathGen]);

  const interactiveCountry = (a2: string | null) => {
    if (!a2) return false;
    if ((fillValues[a2] ?? 0) > 0) return true;
    if (investedOn && INVESTED_BY_CODE[a2]) return true;
    return false;
  };

  function tryFocusFromTarget(target: EventTarget | null) {
    const el = (target as Element | null)?.closest?.("[data-a2]");
    const a2 = el?.getAttribute("data-a2");
    if (a2 && interactiveCountry(a2)) {
      setFocus(a2);
      setHover(null);
      onCountrySelect?.(a2);
    }
  }

  const investedBadges = useMemo(() => {
    if (!investedOn) return [] as { a2: string; x: number; y: number; n: number }[];
    const out: { a2: string; x: number; y: number; n: number }[] = [];
    for (const country of PRODUCER_HOLDINGS.countries) {
      const a2 = country.country_code;
      const n = country.producers.length;
      if (n <= 0) continue;
      const ll = INVESTED_BADGE_LL[a2];
      if (!ll) continue;
      const p = projection(ll);
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
      // 投影到球外/背面时跳过，避免 NaN 幽灵标
      if (p[0] < -20 || p[0] > width + 20 || p[1] < -20 || p[1] > height + 20) continue;
      out.push({ a2, x: p[0], y: p[1], n });
    }
    return out;
  }, [investedOn, projection, width, height]);

  const mapMetricsInner = (
    <div style={{ minWidth: 0, flex: 1 }}>
      {both ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px 32px",
            alignItems: "flex-end",
          }}
        >
          <MapMetricBlock
            label={t("全市场 · 在贷")}
            value={formatUsdTn(filteredSumBn)}
          />
          <MapMetricBlock label={t("展业 · 在贷")} value={maskUsd(investedSumUsd)} accent />
        </div>
      ) : (
        <MapMetricBlock
          label={marketOn ? t("全市场 · 在贷") : t("展业 · 已投在贷")}
          value={marketOn ? formatUsdTn(filteredSumBn) : maskUsd(investedSumUsd)}
        />
      )}
      <div
        style={{
          fontSize: 10,
          color: c.textTertiary,
          marginTop: 3,
          lineHeight: 1.25,
          letterSpacing: "0.02em",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {investedOn && !marketOn
          ? `展业 ${investedCountryCount} 国 · 对照全市场 ${formatUsdTn(marketAllSumBn)}${
              !guest && marketVsInvestedPct != null ? ` · 约 ${marketVsInvestedPct.toFixed(2)}%` : ""
            }`
          : both
            ? lang === "en"
              ? `${coveredCountries} countries covered · ${dataCountries} with data · ${investedCountryCount} invested${
                  !guest && marketVsInvestedPct != null ? ` · about ${marketVsInvestedPct.toFixed(2)}%` : ""
                }`
              : `覆盖 ${coveredCountries} 国 · 有数据 ${dataCountries} 国 · 展业 ${investedCountryCount} 国${
                !guest && marketVsInvestedPct != null ? ` · 占比约 ${marketVsInvestedPct.toFixed(2)}%` : ""
              }`
            : `覆盖 ${coveredCountries} 国 · 有数据 ${dataCountries} 国`}
      </div>
    </div>
  );

  return (
    <div
      style={
        fill
          ? {
              position: "relative",
              width: "100%",
              height: "100%",
              minHeight: 0,
              overflow: "hidden",
            }
          : bottomLegend
            ? { display: "flex", flexDirection: "column", width: "100%", gap: headerFlow ? 8 : 12, flexShrink: 0 }
            : { display: "flex", flexWrap: "wrap", gap: 20, alignItems: "stretch" }
      }
    >
      {/* 大屏：指标栏在地图上方自然排版；全屏/CRM 仍叠在 SVG 顶栏 */}
      {headerFlow && !focus ? (
        <div
          data-no-drag
          style={{
            position: "relative",
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "4px 0 8px",
            boxSizing: "border-box",
          }}
        >
          {mapMetricsInner}
          {mapCorner ? (
            <div style={{ flexShrink: 0, display: "flex", gap: 2, alignItems: "center" }}>{mapCorner}</div>
          ) : null}
        </div>
      ) : null}
      <div
        ref={mapWrapRef}
        style={
          fill
            ? {
                position: "absolute",
                inset: 0,
                overflow: "hidden",
                borderRadius: 0,
                cursor: focus ? "default" : "grab",
                touchAction: "none",
                background: c.mapBg,
              }
            : {
                position: "relative",
                width: "100%",
                flex: bottomLegend ? "0 0 auto" : "1 1 560px",
                flexShrink: 0,
                cursor: focus ? "default" : "grab",
                touchAction: "pan-y",
                border: "none",
                borderRadius: 0,
                overflow: "visible",
                background: "transparent",
              }
        }
        onPointerDown={(e) => {
          if (focus) return;
          if ((e.target as Element).closest?.("button,a,select,label,[data-no-drag]")) return;
          dragRef.current = {
            pointerId: e.pointerId,
            startX: e.clientX,
            yaw0: yaw,
            moved: false,
            capturing: false,
          };
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d || d.pointerId !== e.pointerId) return;
          const dx = e.clientX - d.startX;
          if (!d.moved && Math.abs(dx) < 8) return;
          d.moved = true;
          if (!d.capturing) {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              /* ignore */
            }
            d.capturing = true;
            e.currentTarget.style.cursor = "grabbing";
          }
          setYaw(d.yaw0 + dx * 0.32);
          setHover(null);
        }}
        onPointerUp={(e) => {
          const d = dragRef.current;
          if (!d || d.pointerId !== e.pointerId) return;
          const wasMoved = d.moved;
          if (d.capturing) {
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              /* ignore */
            }
          }
          dragRef.current = null;
          e.currentTarget.style.cursor = focus ? "default" : "grab";
          if (wasMoved) return;
          const hit =
            typeof document !== "undefined"
              ? document.elementFromPoint(e.clientX, e.clientY)
              : null;
          tryFocusFromTarget(hit ?? e.target);
        }}
        onPointerCancel={(e) => {
          const d = dragRef.current;
          if (d?.capturing) {
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              /* ignore */
            }
          }
          dragRef.current = null;
          e.currentTarget.style.cursor = focus ? "default" : "grab";
        }}
      >
        {!headerFlow && !focus ? (
          <div
            data-no-drag
            style={{
              position: "absolute",
              zIndex: 3,
              left: 0,
              right: 0,
              top: 0,
              height: MAP_TOP_CHROME,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "8px 44px 8px 14px",
              boxSizing: "border-box",
              background: "transparent",
              pointerEvents: "none",
            }}
          >
            {mapMetricsInner}
          </div>
        ) : null}

        {!focus && both ? (
          <div
            data-no-drag
            style={{
              position: "absolute",
              zIndex: 6,
              top: 10,
              right: 10,
              width: 220,
              padding: "8px 10px",
              background: chuan ? CHUAN_CREAM : c.panelBg,
              border: `1px solid ${chuan ? CHUAN_SAND : c.panelBorder}`,
              borderRadius: 4,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: c.text }}>{t("市场 × 展业")}</div>
            <SteppedLegend
              label={t("在贷余额")}
              kind={chuan ? "chuan" : "green"}
              compact
              low={legendLowHigh.low}
              high={legendLowHigh.high}
            />
          </div>
        ) : null}

        {mapCorner && (!headerFlow || focus) ? (
          <div
            data-no-drag
            style={{
              position: "absolute",
              zIndex: 8,
              top: focus ? 8 : Math.round((MAP_TOP_CHROME - 32) / 2),
              right: 8,
              display: "flex",
              gap: 2,
              alignItems: "center",
            }}
          >
            {mapCorner}
          </div>
        ) : null}
        {focus ? (
          <div
            data-no-drag
            style={{
              position: "absolute",
              zIndex: 2,
              left: 12,
              top: 12,
              display: "flex",
              gap: 8,
              alignItems: "center",
            }}
          >
            {bottomLegend ? null : (
              <Button variant="secondary" size="sm" onClick={closeDetail}>
                {t("返回全球")}
              </Button>
            )}
            {!bottomLegend ? <MapChip>{t("已放大")}：{countryLabel(focus, lang)}</MapChip> : null}
          </div>
        ) : null}

        <MapSvgFrame width={width} height={height} fill={fill}>
          {outline ? <path d={outline} fill={chuan ? CHUAN_OCEAN : c.ocean} /> : null}
          {graticulePath ? (
            <path
              d={graticulePath}
              fill="none"
              stroke={chuan ? "#23294618" : c.graticule}
              strokeWidth={0.55}
            />
          ) : null}
          {countries.features.map((f, i) => {
            const a2 = a2Of(f);
            const d = pathGen(f);
            if (!d) return null;
            const v = a2 ? (fillValues[a2] ?? 0) : 0;
            const has = v > 0;
            const isFocus = focus != null && a2 === focus;
            const dimmed = focus != null && !isFocus;
            const invested = a2 ? INVESTED_BY_CODE[a2] : undefined;
            const showInvestedMark = Boolean(investedOn && invested);
            const landColor = showInvestedMark
              ? chuan
                ? CHUAN_INK
                : heatColorInvestedForest()
              : has
                ? chuan
                  ? heatColorChuan(intensity(v))
                  : heatColorGreen(intensity(v))
                : chuan
                  ? CHUAN_SAND
                  : c.emptyLand;
            return (
              <path
                key={`${f.id ?? i}`}
                data-a2={a2 ?? undefined}
                d={d}
                fill={landColor}
                stroke={
                  showInvestedMark
                    ? chuan
                      ? CHUAN_CREAM
                      : "#1e3a5f"
                    : isFocus
                      ? c.accent
                      : chuan
                        ? "#23294622"
                        : c.landStroke
                }
                strokeWidth={showInvestedMark ? 1.6 : isFocus ? 1.35 : has ? 0.45 : 0.3}
                opacity={dimmed ? 0.2 : 1}
                style={{
                  cursor:
                    has || showInvestedMark
                      ? "pointer"
                      : focus
                        ? "default"
                        : "inherit",
                }}
                onMouseEnter={(ev) => {
                  if (!a2 || dragRef.current?.moved || dragRef.current?.capturing) return;
                  const bn = lendingAll[a2] ?? 0;
                  const inv = INVESTED_BY_CODE[a2];
                  if (!(bn > 0) && !inv) return;
                  const nbfc = summarizeNbfcForCountry(a2);
                  const rect = (ev.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                  setHover({
                    a2,
                    name: countryLabel(a2, lang),
                    usdBn: bn,
                    investedUsd: inv?.outstanding_usd_for_heat ?? 0,
                    investedInvestmentUsd: inv?.investment_usd ?? 0,
                    investedCount: inv?.producers.length ?? 0,
                    nbfcCount: nbfc?.nbfcCountDisplay ?? "",
                    defaultRate: nbfc?.rows.find((r) => r.default_rate.trim())?.default_rate ?? "",
                    x: ev.clientX - rect.left,
                    y: ev.clientY - rect.top,
                  });
                }}
                onMouseMove={(ev) => {
                  if (!a2 || dragRef.current?.moved || dragRef.current?.capturing) return;
                  const bn = lendingAll[a2] ?? 0;
                  const inv = INVESTED_BY_CODE[a2];
                  if (!(bn > 0) && !inv) return;
                  const nbfc = summarizeNbfcForCountry(a2);
                  const rect = (ev.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                  setHover({
                    a2,
                    name: countryLabel(a2, lang),
                    usdBn: bn,
                    investedUsd: inv?.outstanding_usd_for_heat ?? 0,
                    investedInvestmentUsd: inv?.investment_usd ?? 0,
                    investedCount: inv?.producers.length ?? 0,
                    nbfcCount: nbfc?.nbfcCountDisplay ?? "",
                    defaultRate: nbfc?.rows.find((r) => r.default_rate.trim())?.default_rate ?? "",
                    x: ev.clientX - rect.left,
                    y: ev.clientY - rect.top,
                  });
                }}
                onMouseLeave={() => setHover(null)}
              />
            );
          })}
          {/* 香港锚点（底图无独立面；徽章另绘，此处仅可点面） */}
          {INVESTED_BY_CODE.HK && investedOn
            ? (() => {
                const p = projection([114.17, 22.32]);
                if (!p) return null;
                const has = (fillValues.HK ?? 0) > 0 || Boolean(INVESTED_BY_CODE.HK);
                return (
                  <g data-a2="HK" style={{ cursor: "pointer" }}>
                    <circle
                      cx={p[0]}
                      cy={p[1]}
                      r={has ? 5 : 3}
                      fill={chuan ? CHUAN_INK : heatColorInvestedForest()}
                      stroke={chuan ? CHUAN_CREAM : "#1e3a5f"}
                      strokeWidth={1.5}
                    />
                  </g>
                );
              })()
            : null}
          {/* 展业标记：国家名或家数 */}
          {(investedOn ? investedBadges : []).map((b) =>
            investedMarker === "name" ? (
              <InvestedNameMark key={`badge-${b.a2}`} a2={b.a2} x={b.x} y={b.y} />
            ) : (
              <g key={`badge-${b.a2}`} data-a2={b.a2} data-invested-badge={b.a2} style={{ cursor: "pointer" }}>
                <circle
                  cx={b.x}
                  cy={b.y}
                  r={9}
                  fill="#1e4a7a"
                  stroke="#fff"
                  strokeWidth={1.4}
                />
                <text
                  x={b.x}
                  y={b.y + 3.8}
                  textAnchor="middle"
                  fill="#fff"
                  fontSize={10}
                  fontWeight={700}
                  fontFamily="system-ui, sans-serif"
                  style={{ pointerEvents: "none" }}
                >
                  {b.n}
                </text>
              </g>
            ),
          )}
          {outline ? <path d={outline} fill="none" stroke={c.outline} strokeWidth={1} /> : null}
        </MapSvgFrame>

        {hover && !focus ? (
          <MapTooltip
            left={Math.min(hover.x + 12, width - 260)}
            top={Math.max(MAP_TOP_CHROME + 4, hover.y - 96)}
            accent="added"
          >
            <div style={{ fontWeight: 600 }}>{hover.name}</div>
            {roundedMacroScore(hover.a2) == null ? null : (
              <div style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {roundedMacroScore(hover.a2)}
              </div>
            )}
            {hover.usdBn > 0 ? (
              <div style={{ color: c.textSecondary }}>
                {t("在贷余额（全市场）")} ≈ {formatUsdCompact(hover.usdBn * 1e9)}
              </div>
            ) : null}
            {hover.nbfcCount ? (
              <div style={{ color: c.textTertiary }}>{t("机构数")} {hover.nbfcCount}</div>
            ) : null}
            {hover.defaultRate ? (
              <div style={{ color: c.textTertiary }}>{t("违约/不良")} {hover.defaultRate}</div>
            ) : null}
            {investedOn && hover.investedUsd > 0 ? (
              <div style={{ color: c.accent }}>{t("展业在贷")} {maskUsd(hover.investedUsd)}</div>
            ) : null}
            {investedOn && hover.investedInvestmentUsd > 0 ? (
              <div style={{ color: c.textTertiary }}>
                {t("基金投资")} {maskUsd(hover.investedInvestmentUsd)}
              </div>
            ) : null}
            {investedOn && !guest && hover.investedUsd > 0 && hover.usdBn > 0 ? (
              <div style={{ color: c.textTertiary }}>
                {lang === "en" ? "Invested / market" : "展业 / 全市场"} ≈ {((hover.investedUsd / 1e9 / hover.usdBn) * 100).toFixed(2)}%
              </div>
            ) : null}
            {investedOn && hover.investedCount > 0 ? (
              <div style={{ color: c.textTertiary }}>{t("展业平台")} {hover.investedCount}</div>
            ) : null}
          </MapTooltip>
        ) : null}

        {focus && bottomLegend ? (
          <DetailPanel code={focus} onClose={closeDetail} overlay />
        ) : null}
      </div>

      {focus && !bottomLegend ? (
        <DetailPanel code={focus} onClose={closeDetail} />
      ) : null}

      {!focus && !both ? (
        <MapSideLegend
          title={
            fill
              ? undefined
              : both
                ? t("市场 × 展业")
                : marketOn
                  ? t("全市场")
                  : t("展业")
          }
          placement={place}
          overlay={fill}
        >
          <SteppedLegend
            label={t("在贷余额")}
            kind={chuan ? "chuan" : "green"}
            compact={bottomLegend}
            low={legendLowHigh.low}
            high={legendLowHigh.high}
          />
        </MapSideLegend>
      ) : null}
    </div>
  );
}
