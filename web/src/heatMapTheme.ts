/**
 * 国家总览热力：市场在贷用藏青或鼠尾草绿面填，已投国用强调色描边。
 */
import type { CanvasHostTheme } from "./shims/cursor-canvas";

function stripAlpha(hex: string): string {
  const h = hex.replace("#", "");
  return `#${h.slice(0, 6)}`;
}

function hexRgb(h: string): [number, number, number] {
  const s = h.replace("#", "").slice(0, 6);
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

function rgbStr(r: number, g: number, b: number): string {
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

function lerpHex(a: string, b: string, t: number): string {
  const pa = hexRgb(a);
  const pb = hexRgb(b);
  const u = Math.min(1, Math.max(0, t));
  return rgbStr(pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u, pa[2] + (pb[2] - pa[2]) * u);
}

function ink(theme: CanvasHostTheme): string {
  return stripAlpha(theme.palette.foreground);
}

const GRAY_EMPTY = "#F0F0F0";
const SAGE_STOPS = ["#C9D4BC", "#B0C0A4", "#97AD8C", "#7E9674", "#667E5E"] as const;
const FOREST_INVESTED = "#1A4730";
const CHUAN_STOPS = ["#E4D4CF", "#C9D0EA", "#8E97BE", "#4A5073", "#2E3653"] as const;

export const CHUAN_INK = "#232946";
export const CHUAN_CREAM = "#FEF1ED";
export const CHUAN_SAND = "#E4D4CF";
export const CHUAN_OCEAN = "#F7EFEA";

export function heatColorGreen(t: number): string {
  const x = Math.min(1, Math.max(0, t));
  const n = SAGE_STOPS.length - 1;
  const i = Math.min(n - 1, Math.floor(x * n));
  const local = x * n - i;
  return lerpHex(SAGE_STOPS[i], SAGE_STOPS[i + 1], local);
}

export function heatColorInvestedForest(): string {
  return FOREST_INVESTED;
}

export function heatColorChuan(t: number): string {
  const x = Math.min(1, Math.max(0, t));
  const n = CHUAN_STOPS.length - 1;
  const i = Math.min(n - 1, Math.floor(x * n));
  const local = x * n - i;
  return lerpHex(CHUAN_STOPS[i], CHUAN_STOPS[i + 1], local);
}

export function heatStopsChuan(): string[] {
  return [...CHUAN_STOPS];
}

export function heatStopsGreen(): string[] {
  return [...SAGE_STOPS];
}

export function logHeatNorm(value: number, minPositive: number, max: number): number {
  if (!(value > 0)) return 0;
  const lo = Math.log10(Math.max(minPositive, 1e-9));
  const hi = Math.log10(Math.max(max, minPositive * 1.01));
  if (hi <= lo) return 1;
  return Math.min(1, Math.max(0, (Math.log10(value) - lo) / (hi - lo)));
}

export function mapChrome(theme: CanvasHostTheme) {
  const black = ink(theme);
  const accent = stripAlpha(theme.accent.primary);
  return {
    mapBg: theme.bg.chrome,
    ocean: theme.bg.editor,
    emptyLand: GRAY_EMPTY,
    landStroke: theme.stroke.tertiary,
    outline: theme.stroke.secondary,
    graticule: theme.stroke.tertiary,
    panelBg: theme.bg.elevated,
    panelBorder: theme.stroke.tertiary,
    text: theme.text.primary,
    textSecondary: theme.text.secondary,
    textTertiary: theme.text.tertiary,
    link: theme.text.link,
    accent,
    ink: black,
    removed: black,
    added: accent,
    removedSoft: "#F0F0F0",
    addedSoft: "#E8F0F6",
    fillSoft: "#F0F0F0",
    buttonBg: theme.bg.elevated,
    buttonBorder: theme.stroke.secondary,
  };
}
