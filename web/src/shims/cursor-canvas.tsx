/**
 * Browser shim for the desk UI primitives.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

/** 对齐 chuanx.xyz：奶油底、藏青字、暖沙描边 */
const paletteLight = {
  foreground: "#232946",
  foregroundSecondary: "#404A68",
  foregroundTertiary: "#4A5073",
  foregroundQuaternary: "#8E97BE",
  editor: "#FEF1ED",
  chrome: "#FBF1EE",
  sidebar: "#F5EAE5",
  elevated: "#FFF9F7",
  fillPrimary: "#23294633",
  fillSecondary: "#2329461A",
  fillTertiary: "#23294612",
  fillQuaternary: "#2329460A",
  strokePrimary: "#23294633",
  strokeSecondary: "#D9C8C1",
  strokeTertiary: "#E4D4CF",
  strokeFocused: "#232946",
  accent: "#232946",
  buttonBackground: "#232946",
  buttonForeground: "#FEF1ED",
  buttonHoverBackground: "#404A68",
  link: "#404A68",
  diffInsertedLine: "#1F8A651F",
  diffRemovedLine: "#CF2D5614",
  diffStripAdded: "#1F8A65CC",
  diffStripRemoved: "#CF2D56CC",
} as const;

function tokensFromPalette(p: typeof paletteLight) {
  return {
    text: {
      primary: p.foreground,
      secondary: p.foregroundSecondary,
      tertiary: p.foregroundTertiary,
      quaternary: p.foregroundQuaternary,
      link: p.link,
      onAccent: p.buttonForeground,
    },
    bg: {
      editor: p.editor,
      chrome: p.chrome,
      elevated: p.elevated,
      sidebar: p.sidebar,
    },
    fill: {
      primary: p.fillPrimary,
      secondary: p.fillSecondary,
      tertiary: p.fillTertiary,
      quaternary: p.fillQuaternary,
    },
    stroke: {
      primary: p.strokePrimary,
      secondary: p.strokeSecondary,
      tertiary: p.strokeTertiary,
      focused: p.strokeFocused,
    },
    accent: {
      primary: p.accent,
      control: p.buttonBackground,
    },
    diff: {
      insertedLine: p.diffInsertedLine,
      removedLine: p.diffRemovedLine,
      stripAdded: p.diffStripAdded,
      stripRemoved: p.diffStripRemoved,
    },
  };
}

const lightTokens = tokensFromPalette(paletteLight);

export type CanvasHostTheme = typeof lightTokens & {
  kind: string;
  tokens: typeof lightTokens;
  palette: typeof paletteLight;
};

const ThemeContext = createContext<CanvasHostTheme>({
  kind: "light",
  ...lightTokens,
  tokens: lightTokens,
  palette: paletteLight,
});

export function useHostTheme(): CanvasHostTheme {
  return useContext(ThemeContext);
}

export function CanvasThemeProvider({ children }: { children: ReactNode }) {
  const theme = useMemo<CanvasHostTheme>(
    () => ({
      kind: "light",
      ...lightTokens,
      tokens: lightTokens,
      palette: paletteLight,
    }),
    [],
  );
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

const STORE_KEY = "crm-atlas-web-state-v1";

/** 内存镜像：同 key 的多个 useCanvasState 必须共享，否则登录 setSession 无法让父组件离开关门页 */
const memoryStore: Record<string, unknown> = (() => {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
})();

const storeListeners = new Map<string, Set<() => void>>();

function writeStore() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(memoryStore));
  } catch {
    /* ignore quota */
  }
}

function subscribeStore(key: string, listener: () => void) {
  let set = storeListeners.get(key);
  if (!set) {
    set = new Set();
    storeListeners.set(key, set);
  }
  set.add(listener);
  return () => {
    set!.delete(listener);
  };
}

function notifyStore(key: string) {
  const set = storeListeners.get(key);
  if (!set) return;
  for (const listener of set) listener();
}

export type SetCanvasState<T> = (action: T | ((prev: T) => T)) => void;

export function useCanvasState<T>(key: string, defaultValue: T): [T, SetCanvasState<T>] {
  const read = (): T => (key in memoryStore ? (memoryStore[key] as T) : defaultValue);
  const [value, setValue] = useState<T>(read);

  useEffect(() => {
    setValue(read());
    return subscribeStore(key, () => {
      setValue(read());
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key/defaultValue identity
  }, [key]);

  const setPersistent = useCallback<SetCanvasState<T>>(
    (action) => {
      const prev = read();
      const next = typeof action === "function" ? (action as (p: T) => T)(prev) : action;
      memoryStore[key] = next;
      writeStore();
      setValue(next);
      notifyStore(key);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  return [value, setPersistent];
}

export function mergeStyle(base: CSSProperties, override?: CSSProperties): CSSProperties {
  return override ? { ...base, ...override } : { ...base };
}

export function Stack({
  children,
  gap = 8,
  style,
}: {
  children?: ReactNode;
  gap?: number;
  style?: CSSProperties;
}) {
  return (
    <div style={mergeStyle({ display: "flex", flexDirection: "column", gap }, style)}>
      {children}
    </div>
  );
}

export function Row({
  children,
  gap = 8,
  align = "center",
  justify = "start",
  wrap,
  style,
}: {
  children?: ReactNode;
  gap?: number;
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "space-between";
  wrap?: boolean;
  style?: CSSProperties;
}) {
  const alignMap = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch" };
  const justifyMap = {
    start: "flex-start",
    center: "center",
    end: "flex-end",
    "space-between": "space-between",
  };
  return (
    <div
      style={mergeStyle(
        {
          display: "flex",
          flexDirection: "row",
          gap,
          alignItems: alignMap[align],
          justifyContent: justifyMap[justify],
          flexWrap: wrap ? "wrap" : "nowrap",
        },
        style,
      )}
    >
      {children}
    </div>
  );
}

export function Text({
  children,
  tone = "primary",
  size = "body",
  as,
  weight = "normal",
  italic,
  truncate,
  style,
}: {
  children?: ReactNode;
  tone?: "primary" | "secondary" | "tertiary" | "quaternary";
  size?: "body" | "small";
  as?: "p" | "span";
  weight?: "normal" | "medium" | "semibold" | "bold";
  italic?: boolean;
  truncate?: boolean | "start" | "end";
  style?: CSSProperties;
}) {
  const t = useHostTheme();
  const Tag = as ?? "p";
  const weightMap = { normal: 400, medium: 500, semibold: 600, bold: 700 };
  const truncStyle: CSSProperties =
    truncate === true || truncate === "end"
      ? { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
      : truncate === "start"
        ? { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", direction: "rtl" }
        : {};
  return (
    <Tag
      style={mergeStyle(
        {
          margin: 0,
          color: t.text[tone],
          fontSize: size === "small" ? 12 : 14,
          lineHeight: size === "small" ? "16px" : "20px",
          fontWeight: weightMap[weight],
          fontStyle: italic ? "italic" : undefined,
          ...truncStyle,
        },
        style,
      )}
    >
      {children}
    </Tag>
  );
}

export function Button({
  children,
  onClick,
  variant = "secondary",
  disabled,
  style,
  size,
}: {
  children?: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
  style?: CSSProperties;
  size?: "sm" | "md" | string;
}) {
  const t = useHostTheme();
  const styles: Record<string, CSSProperties> = {
    primary: {
      background: t.accent.control,
      color: t.text.onAccent,
      border: "none",
    },
    secondary: {
      background: t.fill.tertiary,
      color: t.text.primary,
      border: `1px solid ${t.stroke.secondary}`,
    },
    ghost: {
      background: "transparent",
      color: t.text.secondary,
      border: "none",
    },
  };
  const compact = size === "sm";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={mergeStyle(
        {
          ...styles[variant],
          height: compact ? "auto" : 28,
          minHeight: compact ? undefined : 28,
          padding: compact ? "0.32em 0.7em" : "0 10px",
          borderRadius: 8,
          fontSize: compact ? "clamp(11px, 0.75vw + 0.4rem, 12.5px)" : 12,
          fontWeight: 500,
          lineHeight: 1.25,
          whiteSpace: "nowrap",
          flexShrink: 0,
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.5 : 1,
        },
        style,
      )}
    >
      {children}
    </button>
  );
}

export function Callout({
  children,
  style,
}: {
  children?: ReactNode;
  tone?: "info" | "success" | "warning" | "danger" | "neutral";
  style?: CSSProperties;
}) {
  const t = useHostTheme();
  return (
    <div
      style={mergeStyle(
        {
          padding: 12,
          borderRadius: 10,
          background: t.fill.tertiary,
          border: `1px solid ${t.stroke.tertiary}`,
          color: t.text.secondary,
          fontSize: 13,
          lineHeight: "18px",
        },
        style,
      )}
    >
      {children}
    </div>
  );
}
