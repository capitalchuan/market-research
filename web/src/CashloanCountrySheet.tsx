/**
 * 点开国家后的全屏档案：基础信息 → 已投生产商。
 * 对比时按同一模块左右各一列，模块标题保持同行。
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { InvestedGate, useCanViewInvested } from "./ClaimLogin";
import { Button } from "./shims/cursor-canvas";
import { cashloanMacroScoreDetail, type MacroScoreGroup } from "./data/cashloanMacroScore";
import { COUNTRY_IMF_WB } from "./data/countryImfWb";
import { AbsMaturitySection } from "./AbsMaturitySection";
import { getCountryLanguage } from "./data/countryLanguage";
import { COUNTRY_ZOOM_BY_CODE, summarizeNbfcForCountry } from "./data/countryZoomDetails";
import { COUNTRY_LABEL_ZH } from "./data/nbfcCountryStats";
import { INVESTED_BY_CODE } from "./data/producerHoldings";
import { FigureText, MapKV, MapSection, rewriteZhUnits, useMapChrome } from "./HeatMapChrome";
import { PartnerHoldingsSection } from "./PartnerHoldingsSection";
import { countryLabel, countryLanguageLine, useLocale } from "./locale";

function dateAlreadyIn(texts: string[], asOf: string): boolean {
  const date = asOf.match(/(?:19|20)\d{2}(?:[-–/.]\d{1,2})?/)?.[0];
  const blob = texts.filter(Boolean).join(" ");
  return Boolean((date && blob.includes(date)) || blob.includes(asOf));
}

function MetricTiles({
  items,
}: {
  items: { key: string; label: string; value: string; links?: string[] }[];
}) {
  const { c } = useMapChrome();
  const { t } = useLocale();
  if (!items.length) return <MapKV k={t("读数")} v={t("暂无")} large />;
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
        gap: 16,
      }}
    >
      {items.map((item) => {
        const hrefs = [...new Set((item.links ?? []).filter(Boolean))];
        return (
          <div key={item.key} style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, color: c.textTertiary, marginBottom: 4 }}>{t(item.label)}</div>
            <div style={{ fontSize: 18, fontWeight: 400, color: c.text, lineHeight: 1.35, wordBreak: "break-word" }}>
              <FigureText text={item.value} />
            </div>
            {hrefs.length ? (
              <div style={{ marginTop: 4 }}>
                {hrefs.map((href) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: "block", fontSize: 13, color: c.link, wordBreak: "break-all" }}
                  >
                    {href}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function formatScore(n: number | null): string {
  if (n == null) return "—";
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function ScoreBlock({ code, blockId }: { code: string; blockId: MacroScoreGroup["id"] }) {
  const { c } = useMapChrome();
  const { t } = useLocale();
  const group = cashloanMacroScoreDetail(code)?.groups.find((item) => item.id === blockId);
  if (!group) return null;
  return (
    <MapSection title={t(group.label)} large>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "baseline", marginBottom: 4 }}>
        <div style={{ fontSize: 14, color: c.textSecondary }}>
          {t("块权重")} {group.weight}%
          {group.coverage != null ? ` · ${t("覆盖")} ${Math.round(group.coverage)}%` : ` · ${t("覆盖")} —`}
        </div>
        <div style={{ fontSize: 28, fontWeight: 650, color: c.text, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
          {formatScore(group.score)}
        </div>
      </div>
      <div style={{ containerType: "inline-size", marginTop: 14 }}>
      <div
        className="c-score-items"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 12,
          alignItems: "stretch",
        }}
      >
        {group.items.map((item) => {
          const width = item.score == null ? 0 : Math.max(0, Math.min(100, item.score));
          return (
            <div
              key={item.id}
              style={{
                minWidth: 0,
                padding: "12px 12px 10px",
                border: `1px solid ${c.panelBorder}`,
                borderRadius: 6,
                background: c.panelBg,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 650, color: c.text, lineHeight: 1.35 }}>{t(item.label)}</div>
                  <div style={{ marginTop: 2, fontSize: 12, color: c.textTertiary }}>
                    {t("项权重")} {item.weight}
                  </div>
                </div>
                <div style={{ fontSize: 20, fontWeight: 650, color: c.text, fontVariantNumeric: "tabular-nums" }}>
                  {formatScore(item.score)}
                </div>
              </div>
              <div style={{ marginTop: 8, height: 3, background: c.fillSoft }}>
                <div style={{ width: `${width}%`, height: "100%", background: item.score == null ? "transparent" : c.text }} />
              </div>
              <div style={{ marginTop: 8, fontSize: 13, lineHeight: 1.5, color: c.text, wordBreak: "break-word" }}>
                {item.raw || t("无读数")}
              </div>
              {item.source ? (
                <div style={{ marginTop: 4, fontSize: 12, lineHeight: 1.45, color: c.textTertiary, wordBreak: "break-word" }}>
                  {item.source}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <style>{`
        @container (max-width: 520px) {
          .c-score-items { grid-template-columns: 1fr !important; }
        }
      `}</style>
      </div>
    </MapSection>
  );
}

const SHEET_SECTIONS = [
  "basic",
  "imf",
  "market",
  "score-core",
  "score-market",
  "score-access",
  "abs",
  "holdings",
] as const;

type SheetSection = (typeof SHEET_SECTIONS)[number];

const COMPARE_OPTIONS = Object.entries(COUNTRY_LABEL_ZH)
  .map(([code, name]) => ({ code, name, invested: Boolean(INVESTED_BY_CODE[code]) }))
  .sort((a, b) => Number(b.invested) - Number(a.invested) || a.name.localeCompare(b.name, "zh"));

function sheetModel(code: string) {
  const invested = INVESTED_BY_CODE[code];
  return {
    code,
    lang: getCountryLanguage(code),
    zoom: COUNTRY_ZOOM_BY_CODE[code],
    nbfc: summarizeNbfcForCountry(code),
    invested,
    imf: COUNTRY_IMF_WB.byCode[code],
  };
}

function CountrySheetBlock({ code, section }: { code: string; section: SheetSection }) {
  const canSeeInvested = useCanViewInvested();
  const { lang, t } = useLocale();
  const m = sheetModel(code);
  if (section === "basic") {
    return (
      <MapSection title={t("基础信息")} large>
        <MetricTiles
          items={[
            { key: "code", label: "代码", value: m.code },
            ...(m.lang ? [{ key: "lang", label: "语言", value: countryLanguageLine(code, lang) ?? "" }] : []),
            ...(m.lang?.productHint ? [{ key: "hint", label: "产品常用语", value: t(m.lang.productHint) }] : []),
            ...(m.zoom
              ? [{
                  key: "pop",
                  label: "人口（约）",
                  value: lang === "en" ? `${m.zoom.population_millions} million` : rewriteZhUnits(`${m.zoom.population_millions}百万`),
                }]
              : []),
          ]}
        />
      </MapSection>
    );
  }
  if (section === "imf") {
    return (
      <MapSection title={t("IMF / 世行")} large>
        {m.imf ? (
          <MetricTiles
            items={[
              { key: "imf", label: "IMF", value: t(m.imf.imfDevTagZh), links: ["https://www.imf.org/"] },
              { key: "wb", label: "世行", value: t(m.imf.wbIncomeZh), links: ["https://data.worldbank.org/"] },
            ]}
          />
        ) : (
          <MapKV k={t("分类")} v={t("暂无")} large />
        )}
      </MapSection>
    );
  }
  if (section === "market") {
    return (
      <MapSection title={t("信贷市场总览")} large>
        {m.nbfc ? (
          <>
            <MapKV
              k={t("放贷总量")}
              v={
                m.nbfc.lendingUsdBn > 0
                  ? `${lang === "en" ? "about" : "约"} USD ${m.nbfc.lendingUsdBn >= 10 ? m.nbfc.lendingUsdBn.toFixed(1) : m.nbfc.lendingUsdBn.toFixed(2)} bn`
                  : "—"
              }
              large
            />
            {m.nbfc.rows.map((r) => (
              <div key={r.category} style={{ marginTop: 14 }}>
                <MapKV k={t("口径")} v={r.category} large />
                <MapKV k={t("在贷")} v={r.loan_book_usd || r.loan_book_total || "—"} large />
                <MapKV k={t("机构数")} v={r.nbfc_count || "—"} large />
                {r.default_rate ? <MapKV k={t("违约/不良")} v={r.default_rate} large /> : null}
                {r.as_of && !dateAlreadyIn([r.nbfc_count, r.loan_book_usd, r.loan_book_total, r.default_rate], r.as_of) ? (
                  <MapKV k={t("时点")} v={r.as_of} large />
                ) : null}
                {r.regulator ? <MapKV k={t("监管")} v={r.regulator} large /> : null}
                {r.source_url ? <MapKV k={t("来源")} v="" links={[r.source_url]} large /> : null}
              </div>
            ))}
          </>
        ) : (
          <MapKV k={t("放贷")} v={t("暂无")} large />
        )}
      </MapSection>
    );
  }
  if (section === "score-core" || section === "score-market" || section === "score-access") {
    const blockId = section === "score-core" ? "core" : section === "score-market" ? "market" : "access";
    return <ScoreBlock code={code} blockId={blockId} />;
  }
  if (section === "abs") {
    return (
      <MapSection title={t("ABS成熟度")} large>
        <AbsMaturitySection code={m.code} />
      </MapSection>
    );
  }
  if (!canSeeInvested) {
    return (
      <MapSection title={t("已投生产商")} large>
        <InvestedGate>
          <span />
        </InvestedGate>
      </MapSection>
    );
  }
  return <PartnerHoldingsSection invested={m.invested} unmasked large showEmpty title={t("已投生产商")} />;
}

export function MacroScoreRadar({ code, size = 128 }: { code: string; size?: number }) {
  const { c } = useMapChrome();
  const { t } = useLocale();
  const detail = cashloanMacroScoreDetail(code);
  if (!detail || detail.groups.every((group) => group.score == null)) return null;
  const n = detail.groups.length;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.3;
  const angle = (index: number) => -Math.PI / 2 + (index * 2 * Math.PI) / n;
  const at = (index: number, ratio: number) => {
    const a = angle(index);
    return [cx + Math.cos(a) * radius * ratio, cy + Math.sin(a) * radius * ratio];
  };
  const ring = (ratio: number) => detail.groups.map((_, index) => at(index, ratio).map((n) => n.toFixed(1)).join(",")).join(" ");
  const closed = detail.groups.every((group) => group.score != null);
  const shape = closed
    ? detail.groups
        .map((group, index) => at(index, Math.min(100, group.score ?? 0) / 100).map((n) => n.toFixed(1)).join(","))
        .join(" ")
    : null;
  const caption = detail.groups
    .map((group) => `${t(group.label)}${group.score == null ? t("无读数") : Math.round(group.score)}`)
    .join("，");
  const pad = { top: 16, right: 36, bottom: 14, left: 12 };
  return (
    <div
      style={{
        position: "relative",
        flexShrink: 0,
        width: size + pad.left + pad.right,
        height: size + pad.top + pad.bottom,
      }}
    >
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`维度 ${caption}`}
      style={{ position: "absolute", left: pad.left, top: pad.top, overflow: "visible" }}
    >
      {[1, 0.85, 0.55].map((ratio) => (
        <polygon key={ratio} points={ring(ratio)} fill="none" stroke={c.panelBorder} strokeWidth={1} />
      ))}
      {detail.groups.map((group, index) => {
        const [x, y] = at(index, 1);
        return <line key={group.id} x1={cx} y1={cy} x2={x} y2={y} stroke={c.panelBorder} strokeWidth={1} />;
      })}
      {shape ? <polygon points={shape} fill={c.text} fillOpacity={0.12} stroke={c.text} strokeWidth={1.5} /> : null}
      {detail.groups.map((group, index) => {
        if (group.score == null) return null;
        const [x, y] = at(index, Math.min(100, group.score) / 100);
        return <circle key={group.id} cx={x} cy={y} r={2.4} fill={c.text} />;
      })}
      {detail.groups.map((group, index) => {
        const [x, y] = at(index, 1);
        const a = angle(index);
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const anchor = cos > 0.35 ? "start" : cos < -0.35 ? "end" : "middle";
        const dx = cos > 0.35 ? 5 : cos < -0.35 ? -5 : 0;
        const dy = sin > 0.35 ? 12 : sin < -0.35 ? -6 : 3;
        return (
          <text
            key={`${group.id}-label`}
            x={x + dx}
            y={y + dy}
            textAnchor={anchor}
            fill={c.textSecondary}
            fontSize={10}
            fontWeight={400}
          >
            {t(group.label)}
          </text>
        );
      })}
    </svg>
    </div>
  );
}

export function MacroScoreBreakdown({
  code,
  align = "end",
}: {
  code: string;
  align?: "start" | "end";
}) {
  const { c } = useMapChrome();
  const { t } = useLocale();
  const detail = cashloanMacroScoreDetail(code);
  if (!detail) return null;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align === "end" ? "flex-end" : "flex-start",
        gap: 3,
        marginTop: 6,
      }}
    >
      {detail.groups.map((group) => (
        <div
          key={group.id}
          style={{ fontSize: 12, fontWeight: 400, color: c.textSecondary, lineHeight: 1.45, textAlign: align }}
        >
          <span style={{ color: c.text }}>{t(group.label)} </span>
          <span style={{ fontWeight: 700, color: c.text, fontVariantNumeric: "tabular-nums" }}>
            {group.score == null ? "—" : Math.round(group.score)}
          </span>
        </div>
      ))}
    </div>
  );
}

function ColumnHead({ code }: { code: string }) {
  const { c } = useMapChrome();
  const { lang, t } = useLocale();
  const name = countryLabel(code, lang);
  const detail = cashloanMacroScoreDetail(code);
  const score = detail?.total ?? null;
  return (
    <div style={{ minWidth: 0, padding: "2px 8px 14px" }}>
      <div style={{ fontSize: 22, fontWeight: 650, color: c.text }}>{name} · {code}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
        <MacroScoreRadar code={code} size={112} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 14, color: c.textTertiary, whiteSpace: "nowrap" }}>
            {t("国家综合打分")} {score == null ? "—" : Math.round(score)}
            {detail?.coverage != null ? ` · ${t("覆盖")} ${Math.round(detail.coverage)}%` : ""}
          </div>
          <MacroScoreBreakdown code={code} align="start" />
        </div>
      </div>
    </div>
  );
}

export function CashloanCountrySheet({ code }: { code: string }) {
  return (
    <div>
      {SHEET_SECTIONS.map((section) => (
        <CountrySheetBlock key={section} code={code} section={section} />
      ))}
    </div>
  );
}

export function CashloanCountryCompare({ left, right }: { left: string; right: string }) {
  const { c } = useMapChrome();
  const cell = (edge: boolean): CSSProperties => ({
    minWidth: 0,
    height: "100%",
    boxSizing: "border-box",
    padding: "16px 18px 8px",
    borderBottom: `1px solid ${c.panelBorder}`,
    borderRight: edge ? `1px solid ${c.panelBorder}` : undefined,
  });
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 0, alignItems: "stretch" }}>
      <div style={cell(true)}>
        <ColumnHead code={left} />
      </div>
      <div style={cell(false)}>
        <ColumnHead code={right} />
      </div>
      {SHEET_SECTIONS.flatMap((section) => [
        <div key={`${section}-l`} style={cell(true)}>
          <CountrySheetBlock code={left} section={section} />
        </div>,
        <div key={`${section}-r`} style={cell(false)}>
          <CountrySheetBlock code={right} section={section} />
        </div>,
      ])}
    </div>
  );
}

export function CountryCompareButton({
  current,
  value,
  onChange,
}: {
  current: string;
  value: string | null;
  onChange: (code: string | null) => void;
}) {
  const { c } = useMapChrome();
  const { lang, t } = useLocale();
  const canSeeInvested = useCanViewInvested();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const picked = value ? COMPARE_OPTIONS.find((row) => row.code === value) : undefined;
  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPARE_OPTIONS.filter((row) => row.code !== current)
      .map((row) => ({ ...row, name: countryLabel(row.code, lang), zh: row.name }))
      .filter((row) => {
        if (!q) return true;
        return row.name.toLowerCase().includes(q) || row.zh.toLowerCase().includes(q) || row.code.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (canSeeInvested) {
          const invested = Number(b.invested) - Number(a.invested);
          if (invested !== 0) return invested;
        }
        return a.name.localeCompare(b.name, lang === "en" ? "en" : "zh");
      });
  }, [current, query, canSeeInvested, lang]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div ref={rootRef} style={{ position: "relative", display: "flex", alignItems: "center", gap: 8 }}>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          setOpen((v) => !v);
          setQuery("");
        }}
      >
        {picked ? `${t("对比")} · ${countryLabel(picked.code, lang)}` : t("对比")}
      </Button>
      {picked ? (
        <Button variant="secondary" size="sm" onClick={() => onChange(null)}>
          {t("退出对比")}
        </Button>
      ) : null}
      {open ? (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: 280,
            zIndex: 6,
            borderRadius: 8,
            border: `1px solid ${c.panelBorder}`,
            background: c.panelBg,
            boxShadow: "0 8px 24px rgba(35, 41, 70, 0.12)",
            overflow: "hidden",
          }}
        >
          <input
            autoFocus
            value={query}
            placeholder={t("搜索对比国家")}
            aria-label={t("搜索对比国家")}
            onChange={(event) => setQuery(event.target.value)}
            style={{
              width: "100%",
              boxSizing: "border-box",
              border: "none",
              borderBottom: `1px solid ${c.panelBorder}`,
              background: "transparent",
              color: c.text,
              font: "inherit",
              fontSize: 14,
              padding: "10px 12px",
              outline: "none",
            }}
          />
          <div style={{ maxHeight: 320, overflow: "auto" }}>
            {options.length ? (
              options.map((row) => (
                <button
                  key={row.code}
                  type="button"
                  onClick={() => {
                    onChange(row.code);
                    setOpen(false);
                  }}
                  style={{
                    display: "flex",
                    width: "100%",
                    justifyContent: "space-between",
                    gap: 8,
                    border: "none",
                    background: row.code === value ? c.fillSoft : "transparent",
                    color: c.text,
                    font: "inherit",
                    fontSize: 14,
                    textAlign: "left",
                    padding: "8px 12px",
                    cursor: "pointer",
                  }}
                >
                  <span>{row.name}</span>
                  <span style={{ color: c.textTertiary }}>{canSeeInvested && row.invested ? t("已投") : row.code}</span>
                </button>
              ))
            ) : (
              <div style={{ padding: "12px", fontSize: 13, color: c.textTertiary }}>{t("没有匹配的国家")}</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
