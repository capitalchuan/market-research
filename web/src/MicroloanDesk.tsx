/**
 * 个人现金贷主入口：国家总览 → 标的总览 → 股东总览 → 已投平台。
 * 标的总览按国家打开现金贷台账里的运营商和应用，不再单列生态。
 * 首页公开总量、已投国家和打分。底层平台名称仍要登录。登录与原先邮箱密码同一套。
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ClaimLoginHost, InvestedGate, LoginButton, useCanViewInvested } from "./ClaimLogin";
import { readCountryCodeFromHash, writeCountryHash } from "./countryPage";
import { countryLabel, translate, useLocale, type Lang } from "./locale";
import { en } from "./enSurface";
import { CashloanLedgerView, type LedgerJump } from "./CashloanLedger";
import { ShareholderOverview } from "./ShareholderOverview";
import { scoreCashloanMacro } from "./data/cashloanMacroScore";
import { COUNTRY_MACRO } from "./data/countryMacro";
import { COUNTRY_LABEL_ZH, NBFC_STATS } from "./data/nbfcCountryStats";
import {
  formatUsdCompact,
  INVESTED_BY_CODE,
  PRODUCER_HOLDINGS,
  type HoldingFacility,
  type HoldingProducer,
} from "./data/producerHoldings";
import { summarizeNbfcForCountry } from "./data/countryZoomDetails";
import { FullMarketChoropleth } from "./FullMarketChoropleth";
import { ScreenSegChip, ScreenSegTrack } from "./HeatMapChrome";
import { Button, Row, Stack, Text, useCanvasState, useHostTheme } from "./shims/cursor-canvas";

type Step = "size" | "screen" | "holders" | "book";

type CountryRow = {
  code: string;
  name: string;
  loanBn: number;
  score: number | null;
  investedCount: number;
};

function countryName(code: string, lang: Lang): string {
  return countryLabel(code, lang);
}

function loanBookByCode(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const row of NBFC_STATS.rows) {
    const bn = row.loan_book_usd_bn;
    if (bn != null && bn > 0) out[row.country_code] = (out[row.country_code] ?? 0) + bn;
  }
  return out;
}

function producersIn(code: string): HoldingProducer[] {
  return PRODUCER_HOLDINGS.producers.filter((p) => p.countries.includes(code));
}

function fmtPct(n: number | null): string {
  if (n == null) return "—";
  return `${(n * 100).toFixed(1)}%`;
}

function fmtX(n: number | null): string {
  if (n == null) return "—";
  return `${n.toFixed(2)}x`;
}

export function MicroloanDesk() {
  return (
    <ClaimLoginHost>
      <MicroloanDeskBody />
    </ClaimLoginHost>
  );
}

function MicroloanDeskBody() {
  const theme = useHostTheme();
  const { lang, setLang, t } = useLocale();
  const canSeeInvested = useCanViewInvested();
  const [, setSession] = useCanvasState("authSession1", "");
  const [, setEmail] = useCanvasState("claimEmail1", "");
  const [step, setStep] = useState<Step>("size");
  const [country, setCountry] = useState<string | null>(() => readCountryCodeFromHash());
  const [ledgerJump, setLedgerJump] = useState<LedgerJump | null>(null);
  const [producerId, setProducerId] = useState<string | null>(null);
  const [macroCode, setMacroCode] = useState<string | null>(() => readCountryCodeFromHash());

  useEffect(() => {
    const apply = () => {
      const code = readCountryCodeFromHash();
      setMacroCode((prev) => (prev === code ? prev : code));
      if (code) setCountry(code);
    };
    window.addEventListener("hashchange", apply);
    window.addEventListener("popstate", apply);
    return () => {
      window.removeEventListener("hashchange", apply);
      window.removeEventListener("popstate", apply);
    };
  }, []);

  useEffect(() => {
    writeCountryHash(macroCode);
  }, [macroCode]);

  useEffect(() => {
    const name = macroCode ? countryLabel(macroCode, lang) : "";
    const brand = translate(lang, "消费信贷");
    document.title = name ? `${name} · ${brand}` : brand;
    document.querySelector('meta[name="description"]')?.setAttribute("content", brand);
  }, [macroCode, lang]);

  const loan = useMemo(() => loanBookByCode(), []);

  const rows = useMemo<CountryRow[]>(() => {
    const codes = new Set<string>([
      ...NBFC_STATS.rows.map((r) => r.country_code),
      ...Object.keys(COUNTRY_MACRO),
    ]);
    const list: CountryRow[] = [];
    for (const code of codes) {
      const score = scoreCashloanMacro(code);
      list.push({
        code,
        name: countryName(code, lang),
        loanBn: loan[code] ?? 0,
        score,
        investedCount: producersIn(code).length,
      });
    }
    list.sort((a, b) => {
      if (canSeeInvested) {
        const invested = Number(b.investedCount > 0) - Number(a.investedCount > 0);
        if (invested !== 0) return invested;
      }
      const as = a.score ?? -1;
      const bs = b.score ?? -1;
      if (bs !== as) return bs - as;
      return a.name.localeCompare(b.name, lang === "en" ? "en" : "zh");
    });
    return list;
  }, [loan, canSeeInvested, lang]);

  const noUsd = rows.filter((r) => r.loanBn <= 0);
  const selected = rows.find((r) => r.code === country) ?? null;

  const border = `1px solid ${theme.stroke.tertiary}`;
  const panel: CSSProperties = {
    border,
    borderRadius: 8,
    background: theme.bg.elevated,
    padding: 12,
  };

  function openIdentify(code: string) {
    setCountry(code);
    setStep("screen");
  }

  function openScreen() {
    setStep("screen");
  }

  return (
    <Stack gap={14}>
      <Row gap={12} align="center" wrap>
        <span className="cashloan-title">{t("消费信贷")}</span>
        <ScreenSegTrack>
          <ScreenSegChip
            label={t("国家总览")}
            active={step === "size"}
            onClick={() => {
              setLedgerJump(null);
              setStep("size");
            }}
          />
          <ScreenSegChip
            label={t("标的总览")}
            active={step === "screen"}
            onClick={() => {
              setLedgerJump(null);
              openScreen();
            }}
          />
          <ScreenSegChip
            label={t("股东总览")}
            active={step === "holders"}
            onClick={() => {
              setLedgerJump(null);
              setStep("holders");
            }}
          />
          <ScreenSegChip
            label={t("已投平台")}
            active={step === "book"}
            onClick={() => {
              setLedgerJump(null);
              setStep("book");
            }}
          />
        </ScreenSegTrack>
        <ScreenSegTrack>
          <ScreenSegChip label="中文" active={lang === "zh"} onClick={() => setLang("zh")} />
          <ScreenSegChip label="EN" active={lang === "en"} onClick={() => setLang("en")} />
        </ScreenSegTrack>
        {canSeeInvested ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSession("");
              setEmail("");
            }}
          >
            {t("退出")}
          </Button>
        ) : (
          <LoginButton />
        )}
        {country ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setCountry(null);
              setProducerId(null);
              setMacroCode(null);
            }}
          >
            {t("清除国家")} · {countryName(country, lang)}
          </Button>
        ) : (
          <Text size="small" tone="tertiary">
            {t("全球 · 未选国家")}
          </Text>
        )}
      </Row>

      {step === "size" ? (
        <SizeStep
          noUsd={noUsd}
          selected={selected}
          macroCode={macroCode}
          onMacroClose={() => setMacroCode(null)}
          onSelect={(code) => {
            setCountry(code);
            setMacroCode(code);
          }}
          onIdentify={openIdentify}
        />
      ) : null}

      {step === "screen" ? (
        <ScreenStep
          rows={rows}
          selected={selected}
          jump={ledgerJump}
          onSelect={(code) => {
            setLedgerJump(null);
            setCountry(code);
          }}
          panel={panel}
        />
      ) : null}

      {step === "holders" ? (
        <ShareholderOverview
          onCountry={(code) => {
            setLedgerJump(null);
            setCountry(code);
            setStep("screen");
          }}
          onApp={(code, entity) => {
            setCountry(code);
            setLedgerJump({ code, entity, token: Date.now() });
            setStep("screen");
          }}
        />
      ) : null}

      {step === "book" ? (
        <InvestedGate>
          <BookStep
            country={country}
            producerId={producerId}
            onPickProducer={setProducerId}
            onClearProducer={() => setProducerId(null)}
            panel={panel}
          />
        </InvestedGate>
      ) : null}
    </Stack>
  );
}

function SizeStep({
  noUsd,
  selected,
  macroCode,
  onMacroClose,
  onSelect,
  onIdentify,
}: {
  noUsd: CountryRow[];
  selected: CountryRow | null;
  macroCode: string | null;
  onMacroClose: () => void;
  onSelect: (code: string) => void;
  onIdentify: (code: string) => void;
}) {
  const theme = useHostTheme();
  const { lang, t } = useLocale();
  const summary = selected ? summarizeNbfcForCountry(selected.code) : null;
  return (
    <Stack gap={10}>
      {selected ? (
        <Row gap={8} align="center" wrap>
          <Text weight="semibold">
            {selected.name} · {selected.loanBn > 0 ? formatUsdCompact(selected.loanBn * 1e9) : t("无美元在贷")}
          </Text>
          <Button size="sm" variant="primary" onClick={() => onIdentify(selected.code)}>
            {t("拿这国去识别")}
          </Button>
        </Row>
      ) : null}
      {summary && summary.rows.length > 1 ? (
        <Text size="small" tone="tertiary">
          {en(
            summary.rows
              .map((r) => `${r.category} ${r.loan_book_usd || (lang === "en" ? "book not in USD" : "在贷未入美元")}`)
              .join(" · "),
          )}
        </Text>
      ) : null}
      <div style={{ width: "100%", overflow: "hidden" }}>
        <FullMarketChoropleth
          height={520}
          legendPlacement="bottom"
          showMarket
          showInvested
          unmasked
          defaultYaw={-165}
          investedMarker="name"
          tone="chuan"
          detailFill
          detailCode={macroCode}
          onDetailClose={onMacroClose}
          onCountrySelect={onSelect}
        />
      </div>
      {noUsd.length ? (
        <div style={{ fontSize: 12, color: theme.text.tertiary, lineHeight: 1.6 }}>
          {lang === "en" ? `Listed, no USD book: ${noUsd.length}` : `有名录、无美元在贷 ${noUsd.length} 国：`}
          {noUsd.map((r) => (
            <button
              key={r.code}
              type="button"
              onClick={() => onIdentify(r.code)}
              style={{
                marginLeft: 8,
                padding: 0,
                border: "none",
                background: "transparent",
                color: theme.text.link,
                cursor: "pointer",
                font: "inherit",
                fontSize: 12,
              }}
            >
              {r.name}
            </button>
          ))}
        </div>
      ) : null}
    </Stack>
  );
}

function ScreenStep({
  rows,
  selected,
  jump,
  onSelect,
  panel,
}: {
  rows: CountryRow[];
  selected: CountryRow | null;
  jump: LedgerJump | null;
  onSelect: (code: string) => void;
  panel: CSSProperties;
}) {
  const theme = useHostTheme();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const anchor = useRef<HTMLButtonElement>(null);
  const [menuBox, setMenuBox] = useState<{ top: number; right: number } | null>(null);
  const q = query.trim().toLowerCase();
  const ranked = [...rows].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const visible = q
    ? ranked.filter((r) => {
        const zh = (COUNTRY_LABEL_ZH[r.code] ?? "").toLowerCase();
        const enName = countryLabel(r.code, "en").toLowerCase();
        return zh.includes(q) || enName.includes(q) || r.code.toLowerCase().includes(q);
      })
    : ranked;

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = anchor.current?.getBoundingClientRect();
    if (rect) setMenuBox({ top: rect.bottom + 6, right: window.innerWidth - rect.right });
    setOpen(true);
  }

  return (
    <Stack gap={10}>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            ref={anchor}
            type="button"
            aria-expanded={open}
            onClick={toggleMenu}
            style={{
              border: `1px solid ${theme.stroke.secondary}`,
              borderRadius: 6,
              background: theme.bg.elevated,
              color: theme.text.primary,
              font: "inherit",
              fontSize: 13,
              padding: "6px 10px",
              cursor: "pointer",
            }}
          >
            {t("搜索国家")}
          </button>
        </div>
        {open && menuBox
          ? createPortal(
          <>
            <button
              type="button"
              aria-label={t("搜索国家")}
              onClick={() => setOpen(false)}
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 40,
                border: "none",
                background: "transparent",
                cursor: "default",
              }}
            />
            <div
              style={{
                ...panel,
                position: "fixed",
                top: menuBox.top,
                right: menuBox.right,
                zIndex: 41,
                width: 280,
                maxHeight: "72vh",
                overflow: "auto",
                padding: 0,
              }}
            >
              <div
                style={{
                  position: "sticky",
                  top: 0,
                  zIndex: 1,
                  padding: 8,
                  background: theme.bg.elevated,
                  borderBottom: `1px solid ${theme.stroke.tertiary}`,
                }}
              >
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("搜索国家")}
                  aria-label={t("搜索国家")}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    border: `1px solid ${theme.stroke.secondary}`,
                    borderRadius: 6,
                    background: theme.bg.editor,
                    color: theme.text.primary,
                    font: "inherit",
                    fontSize: 13,
                    padding: "6px 8px",
                  }}
                />
              </div>
              {visible.length ? null : (
                <div style={{ padding: "10px 12px", fontSize: 13, color: theme.text.tertiary }}>{t("无匹配国家")}</div>
              )}
              {visible.map((r) => {
                const on = r.code === selected?.code;
                return (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => {
                      onSelect(r.code);
                      setOpen(false);
                      setQuery("");
                    }}
                    style={{
                      display: "flex",
                      width: "100%",
                      gap: 8,
                      alignItems: "baseline",
                      textAlign: "left",
                      padding: "8px 10px",
                      border: "none",
                      borderBottom: `1px solid ${theme.stroke.tertiary}`,
                      background: on ? theme.fill.tertiary : "transparent",
                      color: theme.text.primary,
                      cursor: "pointer",
                      font: "inherit",
                      fontSize: 13,
                    }}
                  >
                    <span style={{ flex: 1 }}>{r.name}</span>
                    <span style={{ width: 36, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                      {r.score == null ? "—" : Math.round(r.score)}
                    </span>
                  </button>
                );
              })}
            </div>
          </>,
          document.body,
        ) : null}
        <div style={{ minWidth: 0, marginTop: 8 }}>
          {selected ? (
            <CashloanLedgerView code={selected.code} jump={jump} />
          ) : (
            <p style={{ margin: "28px 0 0", fontSize: 14, color: theme.text.tertiary }}>还没有选择国家。用右上角的搜索打开一国。</p>
          )}
        </div>
      </div>
    </Stack>
  );
}

function BookStep({
  country,
  producerId,
  onPickProducer,
  onClearProducer,
  panel,
}: {
  country: string | null;
  producerId: string | null;
  onPickProducer: (id: string) => void;
  onClearProducer: () => void;
  panel: CSSProperties;
}) {
  const theme = useHostTheme();
  const { lang, t } = useLocale();
  const visible = country
    ? PRODUCER_HOLDINGS.facilities.filter((f) => facilityInCountry(f, country))
    : PRODUCER_HOLDINGS.facilities;
  const focus = producerId
    ? visible.filter((f) => facilityProducer(f)?.id === producerId)
    : visible;
  const producer = PRODUCER_HOLDINGS.producers.find((p) => p.id === producerId) ?? null;
  const money = (n: number | null | undefined) => formatUsdCompact(n);

  return (
    <Stack gap={10}>
      <Text size="small" tone="secondary">
        {lang === "en" ? (
          <>
            Invested {formatUsdCompact(PRODUCER_HOLDINGS.total_investment_usd)} · {PRODUCER_HOLDINGS.countries.length}{" "}
            countries · {PRODUCER_HOLDINGS.producers.length} platforms · as of {PRODUCER_HOLDINGS.as_of}
            {country ? ` · filtered to ${countryName(country, lang)}` : " · full book"}
          </>
        ) : (
          <>
            已投合计 {formatUsdCompact(PRODUCER_HOLDINGS.total_investment_usd)} · {PRODUCER_HOLDINGS.countries.length} 国 ·{" "}
            {PRODUCER_HOLDINGS.producers.length} 家生产商 · 时点 {PRODUCER_HOLDINGS.as_of}
            {country ? ` · 已按 ${countryName(country, lang)} 过滤` : " · 全组合"}
          </>
        )}
      </Text>
      {producer ? (
        <Row gap={8} align="center" wrap>
          <Button size="sm" variant="ghost" onClick={onClearProducer}>
            {t("清除生产商")}
          </Button>
        </Row>
      ) : null}
      <div style={{ overflowX: "auto", ...panel, padding: 0 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr>
              {["生产商", "国家", "产品", "投资", "优先收益", "基准覆盖", "当前覆盖", "起始"].map((h) => (
                <th
                  key={h}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderBottom: `1px solid ${theme.stroke.secondary}`,
                    color: theme.text.tertiary,
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                  }}
                >
                  {t(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {focus.map((f) => {
              const prod = facilityProducer(f);
              const on = prod?.id === producerId;
              return (
                <tr
                  key={f.code}
                  onClick={() => prod && onPickProducer(prod.id)}
                  style={{ cursor: "pointer", background: on ? theme.fill.tertiary : "transparent" }}
                >
                  <td style={td(theme)}>{prod?.name ?? f.producer_short}</td>
                  <td style={td(theme)}>{countryNameFromZh(f.country_zh, lang)}</td>
                  <td style={td(theme)}>{f.product_type}</td>
                  <td style={td(theme)}>{money(f.investment_usd)}</td>
                  <td style={td(theme)}>{fmtPct(f.priority_yield)}</td>
                  <td style={td(theme)}>{fmtX(f.benchmark_coverage)}</td>
                  <td style={td(theme)}>{fmtX(f.current_coverage)}</td>
                  <td style={td(theme)}>{f.start_date ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {producer ? (
        <div style={panel}>
          <Text weight="semibold">{producer.name}</Text>
          <Text size="small" tone="secondary">
            {producer.countries_zh} · {producer.product_type}
          </Text>
          <Text size="small">
            {t("在贷")} {money(producer.outstanding_usd)} · {producer.outstanding_note ?? ""}
          </Text>
          <Text size="small">{t("客户")} {producer.customers_note ?? producer.customers ?? "—"}</Text>
          {producer.yield_note ? <Text size="small">{t("收益")} {producer.yield_note}</Text> : null}
          {producer.benchmark_coverage_note ? (
            <Text size="small">{t("覆盖")} {producer.benchmark_coverage_note}</Text>
          ) : null}
          {producer.license_note ? <Text size="small">{t("牌照")} {producer.license_note}</Text> : null}
          {producer.ranking_note ? <Text size="small">{t("定位")} {producer.ranking_note}</Text> : null}
        </div>
      ) : null}
      {focus.length === 0 && country ? (
        <Text size="small" tone="tertiary">
          {lang === "en"
            ? `${countryName(country, lang)} has no invested facility.`
            : `${countryName(country, lang)} 没有已投设施。`}
        </Text>
      ) : null}
    </Stack>
  );
}

function countryNameFromZh(zh: string, lang: Lang): string {
  if (lang !== "en") return zh;
  const code = Object.entries(COUNTRY_LABEL_ZH).find(([, name]) => name === zh)?.[0];
  return code ? countryLabel(code, "en") : zh;
}

function norm(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "").replace(/[（(].*$/, "");
}

function namesTouch(a: string, b: string): boolean {
  const na = norm(a);
  const nb = norm(b);
  if (na.length >= 2 && nb.length >= 2 && (na.includes(nb) || nb.includes(na))) return true;
  const tokens = (s: string) => s.split(/[^a-z0-9\u4e00-\u9fff]+/).filter((t) => t.length >= 4);
  const ta = tokens(na);
  const tb = tokens(nb);
  return ta.some((t) => tb.some((u) => t === u || t.includes(u) || u.includes(t)));
}

function facilityProducer(f: HoldingFacility): HoldingProducer | undefined {
  return PRODUCER_HOLDINGS.producers.find(
    (p) => namesTouch(f.producer_short, p.name) || namesTouch(f.producer_short, p.id) || f.entity.includes(p.name),
  );
}

function facilityInCountry(f: HoldingFacility, code: string): boolean {
  const invested = INVESTED_BY_CODE[code];
  if (!invested) return false;
  if (invested.country_zh && f.country_zh === invested.country_zh) return true;
  const prod = facilityProducer(f);
  return Boolean(prod && prod.countries.includes(code) && f.country_zh === invested.country_zh);
}

function td(theme: ReturnType<typeof useHostTheme>): CSSProperties {
  return {
    padding: "8px 10px",
    borderBottom: `1px solid ${theme.stroke.tertiary}`,
    verticalAlign: "top",
    whiteSpace: "nowrap",
  };
}
