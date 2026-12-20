/**
 * 大屏与 CRM 共用的 Cursor 扁平 UI 零件（无阴影 / 无渐变 / 主题 token）。
 * 大屏另含指挥台分段控件（ScreenSeg*），强调操作反馈与指标可读性。
 */
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useState } from "react";
import { useHostTheme, Button, mergeStyle } from "./shims/cursor-canvas";
import { useLocale } from "./locale";
import { en } from "./enSurface";
import { heatStopsChuan, heatStopsGreen, mapChrome } from "./heatMapTheme";

/** 宽屏 Natural Earth 画幅；窄屏改矮胖比，避免 SVG height:auto 被压成一条 */
export const MAP_ASPECT_WIDE = 2.05;

/** 视口驱动的地图画幅：小屏更高、详情卡更窄，给底图让位 */
export function useMapViewport(fill?: boolean) {
  const [vw, setVw] = useState(1200);
  const [vh, setVh] = useState(800);
  useEffect(() => {
    const sync = () => {
      if (typeof window === "undefined") return;
      setVw(window.innerWidth);
      setVh(window.innerHeight);
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const narrow = vw < 720;
  const compact = vw < 1100;
  /** 全屏铺容器仍用宽画幅；嵌入小屏用更「竖」的 viewBox，同宽下更高 */
  const aspect = fill ? MAP_ASPECT_WIDE : narrow ? 1.2 : compact ? 1.4 : MAP_ASPECT_WIDE;
  /** 国别聚焦时右侧留给详情的比例（越小地图越大） */
  const focusRightFrac = fill
    ? narrow
      ? 0.36
      : compact
        ? 0.4
        : 0.46
    : narrow
      ? 0.32
      : compact
        ? 0.36
        : 0.46;
  const focusMapMinFrac = narrow ? 0.62 : compact ? 0.56 : 0.48;
  return { vw, vh, narrow, compact, aspect, focusRightFrac, focusMapMinFrac };
}

export function mapFrameWidth(height: number, aspect: number = MAP_ASPECT_WIDE): number {
  return Math.round(height * aspect);
}

/** 嵌入/总览内容区：左右边线 + 与页缘留白（无上下框） */
export const ATLAS_SIDE_RAIL_INSET = 12;

export function atlasSideRailStyle(panelBorder: string, inset = ATLAS_SIDE_RAIL_INSET): CSSProperties {
  return {
    marginLeft: inset,
    marginRight: inset,
    paddingLeft: 14,
    paddingRight: 14,
    borderLeft: `1px solid ${panelBorder}`,
    borderRight: `1px solid ${panelBorder}`,
    boxSizing: "border-box",
  };
}

export function AtlasSideRail({
  children,
  style,
}: {
  children?: ReactNode;
  style?: CSSProperties;
}) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  return <div style={mergeStyle(atlasSideRailStyle(c.panelBorder), style)}>{children}</div>;
}

/** 大屏分段轨道：图层/因子共用，弱化糖果胶囊感 */
export function ScreenSegTrack({
  children,
  style,
}: {
  children?: ReactNode;
  style?: CSSProperties;
}) {
  const theme = useHostTheme();
  return (
    <div
      style={mergeStyle(
        {
          display: "inline-flex",
          flexWrap: "wrap",
          alignItems: "stretch",
          border: `1px solid ${theme.stroke.secondary}`,
          borderRadius: 4,
          overflow: "hidden",
          background: theme.bg.editor,
        },
        style,
      )}
    >
      {children}
    </div>
  );
}

/** 大屏分段钮：矩形、底边高亮、等宽数字 */
export function ScreenSegChip({
  label,
  active,
  clearable,
  onClick,
  title,
}: {
  label: string;
  active?: boolean;
  clearable?: boolean;
  onClick: () => void;
  title?: string;
}) {
  const theme = useHostTheme();
  const accent = theme.accent.primary;
  return (
    <button
      type="button"
      title={title ?? (active && clearable ? "点击清除" : undefined)}
      onClick={onClick}
      style={{
        margin: 0,
        height: 30,
        padding: "0 12px",
        border: "none",
        borderRight: `1px solid ${theme.stroke.tertiary}`,
        borderBottom: active ? `2px solid ${accent}` : "2px solid transparent",
        borderRadius: 0,
        background: active ? theme.fill.tertiary : "transparent",
        color: active ? theme.text.primary : theme.text.tertiary,
        fontSize: 12,
        fontWeight: active ? 600 : 500,
        letterSpacing: "0.03em",
        fontVariantNumeric: "tabular-nums",
        cursor: "pointer",
        whiteSpace: "nowrap",
        transition: "background 120ms ease, color 120ms ease, border-color 120ms ease",
      }}
      onMouseEnter={(e) => {
        if (active) return;
        e.currentTarget.style.background = theme.fill.quaternary;
        e.currentTarget.style.color = theme.text.secondary;
      }}
      onMouseLeave={(e) => {
        if (active) return;
        e.currentTarget.style.background = "transparent";
        e.currentTarget.style.color = theme.text.tertiary;
      }}
    >
      {label}
      {active && clearable ? (
        <span style={{ marginLeft: 6, opacity: 0.55, fontWeight: 500 }}>×</span>
      ) : null}
    </button>
  );
}

/** 地图指标条：小标签 + 等宽主数 */
export function MapMetricBlock({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  return (
    <div style={{ minWidth: 0 }}>
      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: c.textTertiary,
          lineHeight: 1.2,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: "clamp(18px, 1.25vw + 0.55rem, 26px)",
          fontWeight: 700,
          color: accent ? c.accent : c.text,
          lineHeight: 1.12,
          marginTop: 2,
          fontVariantNumeric: "tabular-nums",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
          letterSpacing: "-0.02em",
        }}
      >
        {value}
      </div>
    </div>
  );
}


export function MapSection({
  title,
  children,
  dense = false,
  large = false,
}: {
  title: string;
  children: ReactNode;
  dense?: boolean;
  large?: boolean;
}) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  return (
    <div style={{ marginBottom: large ? 36 : dense ? 10 : 16 }}>
      <div
        style={{
          fontSize: large ? 22 : dense ? 12 : 13,
          fontWeight: 600,
          color: c.text,
          marginBottom: large ? 12 : 6,
          borderBottom: `1px solid ${c.panelBorder}`,
          paddingBottom: large ? 8 : 4,
        }}
      >
        {title}
      </div>
      {children}
    </div>
  );
}

function formatZhUnit(n: number): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  const fmt = (v: number) => v.toFixed(2).replace(/\.?0+$/, "");
  if (abs >= 1e8) return `${sign}${fmt(abs / 1e8)}亿`;
  if (abs >= 1e4) return `${sign}${fmt(abs / 1e4)}万`;
  return `${sign}${Math.round(abs).toLocaleString("zh-CN")}`;
}

/** 百万不出现；按百万计的量改成实际数后用万/亿。 */
export function rewriteZhUnits(text: string): string {
  let s = text.replace(
    /(\d[\d,]*(?:\.\d+)?)([^0-9]{0,16}?)百万/g,
    (_full, num: string, mid: string) => {
      const n = Number(num.replace(/,/g, ""));
      if (!Number.isFinite(n)) return _full;
      const unit = mid.replace(/^[\s·\-]+|[\s·\-]+$/g, "");
      return formatZhUnit(n * 1_000_000) + unit;
    },
  );
  s = s.replace(/USD\s*([\d,.]+)\s*bn/gi, (_m, num: string) => `${formatZhUnit(Number(num.replace(/,/g, "")) * 1e9)}美元`);
  s = s.replace(/([\d,.]+)\s*bn\b/gi, (_m, num: string) => formatZhUnit(Number(num.replace(/,/g, "")) * 1e9));
  s = s.replace(/USD\s*([\d,.]+)\s*M\b/gi, (_m, num: string) => `${formatZhUnit(Number(num.replace(/,/g, "")) * 1e6)}美元`);
  s = s.replace(/USD\s*([\d,]{5,}(?:\.\d+)?)/gi, (_m, num: string) => {
    const n = Number(num.replace(/,/g, ""));
    return n >= 10000 ? `${formatZhUnit(n)}美元` : _m;
  });
  return s;
}

/** 正文保持常规字重，只加粗关键数字。年份和日期不加粗。 */
export function FigureText({
  text,
  textSize,
  figureSize,
}: {
  text: string;
  textSize?: number;
  figureSize?: number;
}) {
  const english =
    typeof window !== "undefined" && window.location.hash.toLowerCase().startsWith("#/en");
  const shown = english ? en(text) : rewriteZhUnits(text);
  const parts = shown.split(/(\d{4}-\d{2}(?:-\d{2})?|\d[\d,]*(?:\.\d+)?%?)/g);
  return (
    <>
      {parts.map((part, i) => {
        const date = /^\d{4}-\d{2}/.test(part);
        const figure = /^\d/.test(part) && !date && !/^(19|20)\d{2}$/.test(part);
        const fontSize = figure ? figureSize : textSize;
        return (
          <span key={i} style={{ fontWeight: figure ? 700 : 400, ...(fontSize != null ? { fontSize } : null) }}>
            {part}
          </span>
        );
      })}
    </>
  );
}

function RichFigure({ text }: { text: string }) {
  return <FigureText text={text} textSize={16} figureSize={18} />;
}

export function MapKV({
  k,
  v,
  dense = false,
  large = false,
  links,
}: {
  k: string;
  v: string;
  dense?: boolean;
  large?: boolean;
  links?: string[];
}) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  const hrefs = [...new Set((links ?? []).filter(Boolean))];
  return (
    <div
      style={{
        display: "flex",
        gap: large ? 16 : 10,
        fontSize: large ? 16 : dense ? 12 : 13,
        lineHeight: 1.55,
        marginBottom: large ? 8 : dense ? 2 : 4,
      }}
    >
      <span style={{ color: c.textTertiary, minWidth: large ? 148 : dense ? 88 : 96, flexShrink: 0, fontSize: large ? 16 : undefined }}>
        {k}
      </span>
      <span style={{ color: c.text, wordBreak: "break-word" }}>
        {large ? <RichFigure text={v} /> : v}
        {hrefs.length ? (
          <span style={{ display: "block", marginTop: 2 }}>
            {hrefs.map((href) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noreferrer"
                style={{ display: "block", fontSize: 14, fontWeight: 400, color: c.link, wordBreak: "break-all" }}
              >
                {href}
              </a>
            ))}
          </span>
        ) : null}
      </span>
    </div>
  );
}

export function MapDetailShell({
  title,
  subtitle,
  onClose,
  closeLabel = "返回全球",
  children,
  overlay = false,
  fillScreen = false,
  headerAside,
  pageHref,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  closeLabel?: string;
  children: ReactNode;
  /** 全屏地图：浮在地图右侧，不挤占底图宽度 */
  overlay?: boolean;
  /** 点开后铺满视口 */
  fillScreen?: boolean;
  /** 标题栏右侧、关闭按钮左侧 */
  headerAside?: ReactNode;
  /** 这一国详情的独立地址 */
  pageHref?: string;
}) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  const { lang, setLang, t } = useLocale();
  const { narrow, compact } = useMapViewport(overlay);
  return (
    <div
      data-no-drag
      style={
        fillScreen
          ? {
              position: "fixed",
              inset: 12,
              zIndex: 40,
              overflow: "auto",
              border: `1px solid ${c.panelBorder}`,
              borderRadius: 8,
              background: c.panelBg,
              padding: "28px 40px 56px",
              fontSize: 18,
              lineHeight: 1.55,
              boxSizing: "border-box",
            }
          : overlay
          ? {
              position: "absolute",
              top: narrow ? 48 : 56,
              right: narrow ? 8 : 12,
              bottom: narrow ? 8 : 12,
              // 小屏收窄详情卡，给地图留出主体；不再强制 max(50vw, 420)
              width: narrow
                ? "min(300px, 42vw)"
                : compact
                  ? "min(360px, 34vw)"
                  : "min(480px, 34vw)",
              maxWidth: narrow ? "44vw" : compact ? "36vw" : "40vw",
              zIndex: 4,
              overflow: "auto",
              border: `1px solid ${c.panelBorder}`,
              borderRadius: 8,
              background: c.panelBg,
              padding: narrow ? 10 : "clamp(12px, 1.4vw, 20px)",
              fontSize: "clamp(13px, 0.9vw + 0.35rem, 15px)",
              lineHeight: 1.55,
            }
          : {
              flex: "1 1 420px",
              minWidth: 360,
              maxWidth: 640,
              maxHeight: 560,
              overflow: "auto",
              border: `1px solid ${c.panelBorder}`,
              borderRadius: 8,
              background: c.panelBg,
              padding: 16,
            }
      }
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 12, alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: fillScreen ? 34 : overlay ? "clamp(16px, 1.2vw + 0.45rem, 20px)" : 15,
              fontWeight: 600,
              color: c.text,
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              style={{
                fontSize: fillScreen ? 16 : overlay ? "clamp(11px, 0.7vw + 0.35rem, 13px)" : 11,
                color: c.textTertiary,
                marginTop: 4,
                lineHeight: 1.45,
              }}
            >
              {subtitle}
            </div>
          ) : null}
          {pageHref ? (
            <a
              href={pageHref}
              style={{
                display: "block",
                marginTop: 6,
                fontSize: 13,
                fontWeight: 400,
                lineHeight: 1.4,
                color: c.link,
                wordBreak: "break-all",
              }}
            >
              {pageHref}
            </a>
          ) : null}
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10, flexShrink: 0 }}>
          {headerAside}
          <ScreenSegTrack>
            <ScreenSegChip label="中文" active={lang === "zh"} onClick={() => setLang("zh")} />
            <ScreenSegChip label="EN" active={lang === "en"} onClick={() => setLang("en")} />
          </ScreenSegTrack>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t(closeLabel)}
          </Button>
        </div>
      </div>
      {children}
    </div>
  );
}

export function MapChip({ children }: { children: ReactNode }) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  return (
    <span
      style={{
        fontSize: "clamp(11px, 0.75vw + 0.4rem, 12.5px)",
        lineHeight: 1.25,
        color: c.text,
        background: c.panelBg,
        borderRadius: 6,
        padding: "0.32em 0.7em",
        border: `1px solid ${c.panelBorder}`,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

export function MapSvgFrame({
  width,
  height,
  fill = false,
  children,
}: {
  width: number;
  height: number;
  /** 铺满父容器（投屏全屏） */
  fill?: boolean;
  children: ReactNode;
}) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={fill ? "100%" : "auto"}
      preserveAspectRatio="xMidYMid meet"
      style={{
        display: "block",
        borderRadius: 0,
        border: "none",
        ...(fill
          ? {
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              background: c.mapBg,
            }
          : {
              aspectRatio: `${width} / ${height}`,
              background: "transparent",
            }),
      }}
    >
      <rect width={width} height={height} fill={fill ? c.mapBg : c.ocean} />
      {children}
    </svg>
  );
}

export function MapTooltip({
  left,
  top,
  accent,
  children,
}: {
  left: number;
  top: number;
  accent?: "removed" | "added" | "neutral";
  children: ReactNode;
}) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  const border =
    accent === "removed" ? c.removed : accent === "added" ? c.added : c.panelBorder;
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        background: c.panelBg,
        color: c.text,
        border: `1px solid ${border}`,
        padding: "8px 10px",
        borderRadius: 6,
        fontSize: 12,
        pointerEvents: "none",
        minWidth: 170,
      }}
    >
      {children}
    </div>
  );
}

/** 离散色阶（禁止 linear-gradient） */
export function SteppedLegend({
  label,
  kind,
  compact = false,
  low,
  high,
}: {
  label: string;
  kind: "green" | "chuan";
  /** 底部/融入图例时更扁 */
  compact?: boolean;
  /** 色阶左端（低） */
  low?: string;
  /** 色阶右端（高） */
  high?: string;
}) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  const stops = kind === "chuan" ? heatStopsChuan() : heatStopsGreen();
  return (
    <div
      style={{
        marginBottom: compact ? 0 : 12,
        flex: compact ? "1 1 200px" : undefined,
        minWidth: compact ? 160 : undefined,
        maxWidth: compact ? 320 : undefined,
      }}
    >
      <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: c.textTertiary, marginBottom: 4 }}>
        {label}
      </div>
      <div
        style={{
          display: "flex",
          height: compact ? 7 : 9,
          borderRadius: 2,
          overflow: "hidden",
          border: `1px solid ${c.panelBorder}`,
        }}
      >
        {stops.map((color, i) => (
          <div key={i} style={{ flex: 1, background: color }} />
        ))}
      </div>
      {low != null || high != null ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 8,
            marginTop: 4,
            fontSize: 11,
            color: c.textSecondary,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span>{low ?? ""}</span>
          <span>{high ?? ""}</span>
        </div>
      ) : null}
    </div>
  );
}

export type MapLegendPlacement = "side" | "bottom";

export function MapSideLegend({
  title,
  children,
  placement = "side",
  overlay = false,
}: {
  title?: string;
  children: ReactNode;
  /** side=右侧栏；bottom=地图框外下方横栏（不叠底图） */
  placement?: MapLegendPlacement;
  /** 大屏：叠在地图底边，不挤占画幅高度 */
  overlay?: boolean;
}) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  if (placement === "bottom") {
    return (
      <div
        data-no-drag
        style={
          overlay
            ? {
                position: "absolute",
                left: 12,
                right: 12,
                bottom: 10,
                zIndex: 3,
                background: c.panelBg,
                border: `1px solid ${c.panelBorder}`,
                borderRadius: 4,
                padding: "8px 12px",
                pointerEvents: "auto",
                backdropFilter: "none",
              }
            : {
                flex: "0 0 auto",
                width: "100%",
                padding: "8px 0 0",
                overflow: "visible",
              }
        }
      >
        {title ? (
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              marginBottom: overlay ? 4 : 8,
              color: c.textSecondary,
            }}
          >
            {title}
          </div>
        ) : null}
        {children}
      </div>
    );
  }
  return (
    <div style={{ flex: "1 1 220px", minWidth: 200, alignSelf: "flex-start" }}>
      {title ? (
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: c.textSecondary }}>{title}</div>
      ) : null}
      {children}
    </div>
  );
}

export function MapMuted({ children }: { children: ReactNode }) {
  const theme = useHostTheme();
  const c = mapChrome(theme);
  return (
    <div style={{ fontSize: 12, color: c.textTertiary, lineHeight: 1.5 }}>{children}</div>
  );
}

export function useMapChrome() {
  const theme = useHostTheme();
  return { theme, c: mapChrome(theme) };
}

export { Button };
