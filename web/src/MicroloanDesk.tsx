/**
 * 个人现金贷主入口：国家总览 → 标的总览 → 玩家总览 → 已投平台。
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
import { ListedCompanies } from "./ListedCompanies";
import { ShareholderCommon } from "./ShareholderCommon";
import { BankPartners } from "./BankPartners";
import { PlayerReportView } from "./PlayerReportView";
import { playerReportHash, readPlayerSlugFromHash } from "./data/playerReports";
import { listedHash, readListedFromHash } from "./data/listedCompanies";
import { readShareholdersFromHash, shareholdersHash } from "./data/shareholderCommon";
import { banksHash, readBanksFromHash } from "./data/bankPartners";
import { cashloanMacroScoreDetail, scoreCashloanMacro } from "./data/cashloanMacroScore";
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
import { ScreenSegChip, ScreenSegTrack, useMapChrome, useMapViewport } from "./HeatMapChrome";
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
  const [step, setStep] = useState<Step>(() =>
    readPlayerSlugFromHash() || readListedFromHash() || readShareholdersFromHash() || readBanksFromHash()
      ? "holders"
      : "size",
  );
  const [country, setCountry] = useState<string | null>(() => readCountryCodeFromHash());
  const [ledgerJump, setLedgerJump] = useState<LedgerJump | null>(null);
  const [producerId, setProducerId] = useState<string | null>(null);
  const [macroCode, setMacroCode] = useState<string | null>(() => readCountryCodeFromHash());
  const [playerSlug, setPlayerSlug] = useState<string | null>(() => readPlayerSlugFromHash());
  const [listedOpen, setListedOpen] = useState(() => readListedFromHash());
  const [shareholdersOpen, setShareholdersOpen] = useState(() => readShareholdersFromHash());
  const [banksOpen, setBanksOpen] = useState(() => readBanksFromHash());
  const [reportFrom, setReportFrom] = useState<"players" | "shareholders" | "banks">("players");

  const holdersHashOpen = () =>
    Boolean(readPlayerSlugFromHash() || readListedFromHash() || readShareholdersFromHash() || readBanksFromHash());
  const clearHoldersHash = () => {
    if (holdersHashOpen()) {
      history.pushState(null, "", window.location.pathname + window.location.search);
    }
  };

  useEffect(() => {
    const apply = () => {
      const slug = readPlayerSlugFromHash();
      if (slug) {
        setPlayerSlug(slug);
        setListedOpen(false);
        setShareholdersOpen(false);
        setBanksOpen(false);
        setStep("holders");
        return;
      }
      setPlayerSlug(null);
      if (readListedFromHash()) {
        setListedOpen(true);
        setShareholdersOpen(false);
        setBanksOpen(false);
        setStep("holders");
        return;
      }
      setListedOpen(false);
      if (readShareholdersFromHash()) {
        setShareholdersOpen(true);
        setBanksOpen(false);
        setStep("holders");
        return;
      }
      setShareholdersOpen(false);
      if (readBanksFromHash()) {
        setBanksOpen(true);
        setStep("holders");
        return;
      }
      setBanksOpen(false);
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
              setPlayerSlug(null);
              setListedOpen(false);
              setShareholdersOpen(false);
              setBanksOpen(false);
              setStep("size");
              clearHoldersHash();
            }}
          />
          <ScreenSegChip
            label={t("标的总览")}
            active={step === "screen"}
            onClick={() => {
              setLedgerJump(null);
              setPlayerSlug(null);
              setListedOpen(false);
              setShareholdersOpen(false);
              setBanksOpen(false);
              openScreen();
              clearHoldersHash();
            }}
          />
          <ScreenSegChip
            label={t("玩家总览")}
            active={step === "holders"}
            onClick={() => {
              setLedgerJump(null);
              setPlayerSlug(null);
              setListedOpen(false);
              setShareholdersOpen(false);
              setBanksOpen(false);
              setStep("holders");
              clearHoldersHash();
            }}
          />
          <ScreenSegChip
            label={t("已投平台")}
            active={step === "book"}
            onClick={() => {
              setLedgerJump(null);
              setPlayerSlug(null);
              setListedOpen(false);
              setShareholdersOpen(false);
              setBanksOpen(false);
              setStep("book");
              clearHoldersHash();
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
          rows={rows}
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
        listedOpen ? (
          <ListedCompanies
            onBack={() => {
              setListedOpen(false);
              clearHoldersHash();
            }}
            onShareholders={() => {
              setListedOpen(false);
              setShareholdersOpen(true);
              const next = shareholdersHash();
              if (window.location.hash !== next) window.location.hash = next;
            }}
            onBanks={() => {
              setListedOpen(false);
              setBanksOpen(true);
              const next = banksHash();
              if (window.location.hash !== next) window.location.hash = next;
            }}
          />
        ) : playerSlug ? (
          <PlayerReportView
            slug={playerSlug}
            backLabel={reportFrom === "shareholders" ? "返回股东" : reportFrom === "banks" ? "返回银行" : "返回玩家总览"}
            onBack={() => {
              setPlayerSlug(null);
              if (reportFrom === "shareholders") {
                setShareholdersOpen(true);
                const next = shareholdersHash();
                if (window.location.hash !== next) window.location.hash = next;
                return;
              }
              if (reportFrom === "banks") {
                setBanksOpen(true);
                const next = banksHash();
                if (window.location.hash !== next) window.location.hash = next;
                return;
              }
              clearHoldersHash();
            }}
          />
        ) : shareholdersOpen ? (
          <ShareholderCommon
            onPlayers={() => {
              setShareholdersOpen(false);
              clearHoldersHash();
            }}
            onListed={() => {
              setShareholdersOpen(false);
              setListedOpen(true);
              const next = listedHash();
              if (window.location.hash !== next) window.location.hash = next;
            }}
            onBanks={() => {
              setShareholdersOpen(false);
              setBanksOpen(true);
              const next = banksHash();
              if (window.location.hash !== next) window.location.hash = next;
            }}
            onReport={(slug) => {
              setReportFrom("shareholders");
              setShareholdersOpen(false);
              setPlayerSlug(slug);
              const next = playerReportHash(slug);
              if (window.location.hash !== next) window.location.hash = next;
            }}
          />
        ) : banksOpen ? (
          <BankPartners
            onPlayers={() => {
              setBanksOpen(false);
              clearHoldersHash();
            }}
            onListed={() => {
              setBanksOpen(false);
              setListedOpen(true);
              const next = listedHash();
              if (window.location.hash !== next) window.location.hash = next;
            }}
            onShareholders={() => {
              setBanksOpen(false);
              setShareholdersOpen(true);
              const next = shareholdersHash();
              if (window.location.hash !== next) window.location.hash = next;
            }}
            onReport={(slug) => {
              setReportFrom("banks");
              setBanksOpen(false);
              setPlayerSlug(slug);
              const next = playerReportHash(slug);
              if (window.location.hash !== next) window.location.hash = next;
            }}
          />
        ) : (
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
            onReport={(slug) => {
              setReportFrom("players");
              setPlayerSlug(slug);
              const next = playerReportHash(slug);
              if (window.location.hash !== next) window.location.hash = next;
            }}
            onListed={() => {
              setListedOpen(true);
              const next = listedHash();
              if (window.location.hash !== next) window.location.hash = next;
            }}
            onShareholders={() => {
              setShareholdersOpen(true);
              const next = shareholdersHash();
              if (window.location.hash !== next) window.location.hash = next;
            }}
            onBanks={() => {
              setBanksOpen(true);
              const next = banksHash();
              if (window.location.hash !== next) window.location.hash = next;
            }}
          />
        )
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

function formatCatalogScore(n: number | null): string {
  if (n == null) return "—";
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatCatalogCoverage(n: number | null): string {
  if (n == null) return "—";
  return `${Math.round(n)}%`;
}

function formatCatalogLoan(loanBn: number): string {
  if (!(loanBn > 0)) return "—";
  return formatUsdCompact(loanBn * 1e9);
}

/** 规则表缺失处理：覆盖 ≥80 绿，60–79.99 黄，<60 红。缺项不着色。 */
function coverageBandColor(coverage: number | null, fallback: string): string {
  if (coverage == null) return fallback;
  if (coverage >= 80) return "#1B7A3A";
  if (coverage >= 60) return "#A67C00";
  return "#C0342B";
}

function CountryScoreCatalog({
  rows,
  selectedCode,
  onSelect,
}: {
  rows: CountryRow[];
  selectedCode: string | null;
  onSelect: (code: string) => void;
}) {
  const { c } = useMapChrome();
  const { narrow } = useMapViewport();
  const { lang, t } = useLocale();
  const ranked = useMemo(() => {
    return [...rows].sort((a, b) => {
      const as = a.score ?? -1;
      const bs = b.score ?? -1;
      if (bs !== as) return bs - as;
      return a.name.localeCompare(b.name, lang === "en" ? "en" : "zh");
    });
  }, [rows, lang]);

  const head: CSSProperties = {
    padding: "8px 10px",
    textAlign: "left",
    fontSize: 12,
    fontWeight: 600,
    color: c.textTertiary,
    borderBottom: `1px solid ${c.panelBorder}`,
    whiteSpace: "nowrap",
  };
  const cell: CSSProperties = {
    padding: "9px 10px",
    fontSize: 13,
    color: c.text,
    borderBottom: `1px solid ${c.panelBorder}`,
    fontVariantNumeric: "tabular-nums",
    verticalAlign: "top",
  };

  const catalogRows = ranked.map((row, index) => {
    const detail = cashloanMacroScoreDetail(row.code);
    const core = detail?.groups.find((group) => group.id === "core");
    const market = detail?.groups.find((group) => group.id === "market");
    const access = detail?.groups.find((group) => group.id === "access");
    return { row, index, detail, core, market, access, active: selectedCode === row.code };
  });

  if (narrow) {
    return (
      <div style={{ width: "100%" }}>
        {catalogRows.map(({ row, index, detail, core, market, access, active }) => (
          <button
            key={row.code}
            type="button"
            onClick={() => onSelect(row.code)}
            style={{
              display: "block",
              width: "100%",
              margin: 0,
              padding: "12px 0",
              border: "none",
              borderBottom: `1px solid ${c.panelBorder}`,
              background: active ? c.fillSoft : "transparent",
              color: c.text,
              textAlign: "left",
              cursor: "pointer",
              font: "inherit",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
              <div style={{ fontWeight: 650 }}>
                {index + 1} · {row.name}
                <span style={{ marginLeft: 6, fontWeight: 400, color: c.textTertiary }}>{row.code}</span>
              </div>
              <div style={{ fontVariantNumeric: "tabular-nums", fontWeight: 650, color: coverageBandColor(detail?.coverage ?? null, c.text) }}>
                {row.score == null ? "—" : Math.round(row.score)}
                <span style={{ marginLeft: 8, fontWeight: 400 }}>
                  {t("覆盖")} {formatCatalogCoverage(detail?.coverage ?? null)}
                </span>
              </div>
            </div>
            <div style={{ marginTop: 6, fontSize: 12, color: c.textSecondary }}>
              {t("消费贷总量")} {formatCatalogLoan(row.loanBn)}
            </div>
            <div style={{ marginTop: 6, fontSize: 12, lineHeight: 1.55 }}>
              <span style={{ color: coverageBandColor(core?.coverage ?? null, c.textSecondary) }}>
                {t("宏观环境")} {formatCatalogScore(core?.score ?? null)} · {t("覆盖")} {formatCatalogCoverage(core?.coverage ?? null)}
              </span>
              {" · "}
              <span style={{ color: coverageBandColor(market?.coverage ?? null, c.textSecondary) }}>
                {t("市场规模")} {formatCatalogScore(market?.score ?? null)} · {t("覆盖")} {formatCatalogCoverage(market?.coverage ?? null)}
              </span>
              {" · "}
              <span style={{ color: coverageBandColor(access?.coverage ?? null, c.textSecondary) }}>
                {t("准入")} {formatCatalogScore(access?.score ?? null)} · {t("覆盖")} {formatCatalogCoverage(access?.coverage ?? null)}
              </span>
            </div>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 980 }}>
        <thead>
          <tr>
            <th style={head}>{t("名次")}</th>
            <th style={head}>{t("国家")}</th>
            <th style={head}>{t("消费贷总量")}</th>
            <th style={head}>{t("总分")}</th>
            <th style={head}>{t("覆盖")}</th>
            <th style={head}>{t("宏观环境")}</th>
            <th style={head}>{t("覆盖")}</th>
            <th style={head}>{t("市场规模")}</th>
            <th style={head}>{t("覆盖")}</th>
            <th style={head}>{t("准入")}</th>
            <th style={head}>{t("覆盖")}</th>
          </tr>
        </thead>
        <tbody>
          {catalogRows.map(({ row, index, detail, core, market, access, active }) => {
            return (
              <tr
                key={row.code}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(row.code)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(row.code);
                  }
                }}
                style={{
                  cursor: "pointer",
                  background: active ? c.fillSoft : "transparent",
                }}
              >
                <td style={cell}>{index + 1}</td>
                <td style={{ ...cell, fontWeight: 600 }}>
                  {row.name}
                  <span style={{ marginLeft: 6, fontWeight: 400, color: c.textTertiary }}>{row.code}</span>
                </td>
                <td style={cell}>{formatCatalogLoan(row.loanBn)}</td>
                <td style={{ ...cell, color: coverageBandColor(detail?.coverage ?? null, c.text), fontWeight: 650 }}>
                  {row.score == null ? "—" : Math.round(row.score)}
                </td>
                <td style={{ ...cell, color: coverageBandColor(detail?.coverage ?? null, c.text) }}>
                  {formatCatalogCoverage(detail?.coverage ?? null)}
                </td>
                <td style={{ ...cell, color: coverageBandColor(core?.coverage ?? null, c.text) }}>
                  {formatCatalogScore(core?.score ?? null)}
                </td>
                <td style={{ ...cell, color: coverageBandColor(core?.coverage ?? null, c.text) }}>
                  {formatCatalogCoverage(core?.coverage ?? null)}
                </td>
                <td style={{ ...cell, color: coverageBandColor(market?.coverage ?? null, c.text) }}>
                  {formatCatalogScore(market?.score ?? null)}
                </td>
                <td style={{ ...cell, color: coverageBandColor(market?.coverage ?? null, c.text) }}>
                  {formatCatalogCoverage(market?.coverage ?? null)}
                </td>
                <td style={{ ...cell, color: coverageBandColor(access?.coverage ?? null, c.text) }}>
                  {formatCatalogScore(access?.score ?? null)}
                </td>
                <td style={{ ...cell, color: coverageBandColor(access?.coverage ?? null, c.text) }}>
                  {formatCatalogCoverage(access?.coverage ?? null)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SizeStep({
  rows,
  noUsd,
  selected,
  macroCode,
  onMacroClose,
  onSelect,
  onIdentify,
}: {
  rows: CountryRow[];
  noUsd: CountryRow[];
  selected: CountryRow | null;
  macroCode: string | null;
  onMacroClose: () => void;
  onSelect: (code: string) => void;
  onIdentify: (code: string) => void;
}) {
  const theme = useHostTheme();
  const { lang, t } = useLocale();
  const [view, setView] = useState<"map" | "catalog">("map");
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
      {view === "catalog" ? (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginBottom: 6 }}>
            <p style={{ margin: 0, fontSize: 13, color: theme.text.tertiary }}>
              {t("按综合分从高到低。缺项显示 —，不写成 0。")}
            </p>
            <button
              type="button"
              onClick={() => setView("map")}
              style={{
                margin: 0,
                padding: 0,
                border: "none",
                background: "transparent",
                color: theme.text.link,
                cursor: "pointer",
                font: "inherit",
                fontSize: 13,
                whiteSpace: "nowrap",
              }}
            >
              {t("地图展示")}
            </button>
          </div>
          <p style={{ margin: "0 0 10px", fontSize: 12, color: theme.text.tertiary, lineHeight: 1.5 }}>
            {t("颜色按覆盖率：≥80 绿色，60–79.99 黄色，低于 60 红色。缺项不着色。")}
          </p>
          <CountryScoreCatalog rows={rows} selectedCode={selected?.code ?? null} onSelect={onSelect} />
        </div>
      ) : null}
      <div
        style={{
          position: "relative",
          width: "100%",
          overflow: "hidden",
          display: view === "map" || macroCode ? "block" : "none",
        }}
      >
        {view === "map" ? (
          <button
            type="button"
            onClick={() => setView("catalog")}
            style={{
              position: "absolute",
              top: 8,
              right: 0,
              zIndex: 3,
              margin: 0,
              padding: 0,
              border: "none",
              background: "transparent",
              color: theme.text.link,
              cursor: "pointer",
              font: "inherit",
              fontSize: 13,
              whiteSpace: "nowrap",
            }}
          >
            {t("目录展示")}
          </button>
        ) : null}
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
