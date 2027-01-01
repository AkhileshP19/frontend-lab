import type {
  CurrencyCode,
  PaperStockId,
  ReceiptItem,
  ReceiptMetadata,
  StampId,
  TotalsConfig,
} from "../types";

export interface PaperStockTheme {
  id: PaperStockId;
  name: string;
  shortName: string;
  bgFrom: string;
  bgVia: string;
  bgTo: string;
  topEdge: string;
  bottomEdge: string;
  ink: string;
  inkStrong: string;
  inkMuted: string;
  rule: string;
  ruleSubtle: string;
  grainOpacity: number;
  isDark: boolean;
  swatch: string;
  swatchBorder: string;
}

export const PAPER_STOCKS: PaperStockTheme[] = [
  {
    id: "classic",
    name: "Classic White",
    shortName: "Classic",
    bgFrom: "#f0ece2",
    bgVia: "#f7f4ec",
    bgTo: "#f4f0e6",
    topEdge: "#f7f4ec",
    bottomEdge: "#f4f0e6",
    ink: "#1f1e1b",
    inkStrong: "#141311",
    inkMuted: "#5a564e",
    rule: "#a9a396",
    ruleSubtle: "#c8c2b5",
    grainOpacity: 0.065,
    isDark: false,
    swatch: "#f6f3eb",
    swatchBorder: "#c8c2b4",
  },
  {
    id: "archival",
    name: "Aged Archival",
    shortName: "Archival",
    bgFrom: "#e2d5b5",
    bgVia: "#ece0c4",
    bgTo: "#e5d7b7",
    topEdge: "#ece0c4",
    bottomEdge: "#e5d7b7",
    ink: "#2f2519",
    inkStrong: "#1f170e",
    inkMuted: "#6a5841",
    rule: "#a89373",
    ruleSubtle: "#c4b296",
    grainOpacity: 0.11,
    isDark: false,
    swatch: "#eadcbe",
    swatchBorder: "#b9a482",
  },
  {
    id: "diner-pink",
    name: "Faded Diner Pink",
    shortName: "Pink",
    bgFrom: "#ead1d5",
    bgVia: "#f4dfe2",
    bgTo: "#eed6da",
    topEdge: "#f4dfe2",
    bottomEdge: "#eed6da",
    ink: "#2e1b1f",
    inkStrong: "#1d0f12",
    inkMuted: "#6e4b52",
    rule: "#b89098",
    ruleSubtle: "#d1b0b6",
    grainOpacity: 0.08,
    isDark: false,
    swatch: "#f3dce0",
    swatchBorder: "#c7a1a8",
  },
  {
    id: "mint",
    name: "Mint Carbon Copy",
    shortName: "Mint",
    bgFrom: "#cde1d6",
    bgVia: "#dbece3",
    bgTo: "#d2e5db",
    topEdge: "#dbece3",
    bottomEdge: "#d2e5db",
    ink: "#162920",
    inkStrong: "#0d1b15",
    inkMuted: "#456455",
    rule: "#7ea090",
    ruleSubtle: "#a2c0b2",
    grainOpacity: 0.085,
    isDark: false,
    swatch: "#daece2",
    swatchBorder: "#8fb1a1",
  },
  {
    id: "midnight",
    name: "Midnight Inverted",
    shortName: "Midnight",
    bgFrom: "#151518",
    bgVia: "#1d1d21",
    bgTo: "#17171a",
    topEdge: "#1d1d21",
    bottomEdge: "#17171a",
    ink: "#ebe8e0",
    inkStrong: "#ffffff",
    inkMuted: "#a4a096",
    rule: "#525259",
    ruleSubtle: "#37373d",
    grainOpacity: 0.09,
    isDark: true,
    swatch: "#1b1b1f",
    swatchBorder: "#0f0f11",
  },
];

export function getPaperStock(id?: PaperStockId): PaperStockTheme {
  return PAPER_STOCKS.find((s) => s.id === id) ?? PAPER_STOCKS[0];
}

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: "none", symbol: "—", label: "None", decimals: 0 },
  { code: "INR", symbol: "₹", label: "INR ₹", decimals: 2 },
  { code: "USD", symbol: "$", label: "USD $", decimals: 2 },
  { code: "EUR", symbol: "€", label: "EUR €", decimals: 2 },
  { code: "GBP", symbol: "£", label: "GBP £", decimals: 2 },
  { code: "JPY", symbol: "¥", label: "JPY ¥", decimals: 0 },
];

export function getCurrencyMeta(code: CurrencyCode): CurrencyMeta {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export const TAX_PRESETS: Array<{ label: string; percent: number }> = [
  { label: "GST 18%", percent: 18 },
  { label: "Vibe Tax 12%", percent: 12 },
  { label: "Sales Tax 8.5%", percent: 8.5 },
  { label: "VAT 20%", percent: 20 },
  { label: "Service 10%", percent: 10 },
];

export interface StampStyle {
  id: StampId;
  lightColor: string;
  darkColor: string;
}

export const STAMP_PRESETS: StampStyle[] = [
  { id: "PAID", lightColor: "#1e6e46", darkColor: "#54d392" },
  { id: "APPROVED", lightColor: "#1b4f8c", darkColor: "#70b1ff" },
  { id: "ROASTED", lightColor: "#b84414", darkColor: "#ff8c55" },
  { id: "OVERDUE", lightColor: "#a62424", darkColor: "#ff6b6b" },
  { id: "VOID", lightColor: "#5c1b28", darkColor: "#f07c92" },
  { id: "NO REFUNDS", lightColor: "#7a2c1f", darkColor: "#f39a7d" },
];

export function getStampColor(id: StampId, isDarkPaper: boolean): string {
  const found = STAMP_PRESETS.find((s) => s.id === id) ?? STAMP_PRESETS[0];
  return isDarkPaper ? found.darkColor : found.lightColor;
}

export type ParsedLine =
  | { kind: "dotted-rule"; id: string }
  | { kind: "double-rule"; id: string }
  | { kind: "emphasis"; id: string; text: string; value: string }
  | { kind: "note"; id: string; text: string }
  | { kind: "item"; id: string; label: string; value: string };

/**
 * Parses inline thermal receipt formatting syntax:
 * - `---` -> dotted divider rule
 * - `===` -> double divider rule
 * - `**TEXT**` -> bold double-emphasis line
 * - `> note` -> indented micro-note
 */
export function parseItemLine(item: ReceiptItem): ParsedLine {
  const trimmedLabel = item.label.trim();
  const trimmedValue = item.value.trim();

  if (trimmedLabel === "---" && !trimmedValue) {
    return { kind: "dotted-rule", id: item.id };
  }
  if (trimmedLabel === "===" && !trimmedValue) {
    return { kind: "double-rule", id: item.id };
  }
  if (trimmedLabel.startsWith(">")) {
    return {
      kind: "note",
      id: item.id,
      text: trimmedLabel.slice(1).trim(),
    };
  }
  const boldMatch = trimmedLabel.match(/^\*\*(.+?)\*\*$/);
  if (boldMatch) {
    return {
      kind: "emphasis",
      id: item.id,
      text: boldMatch[1].trim(),
      value: trimmedValue,
    };
  }

  return {
    kind: "item",
    id: item.id,
    label: trimmedLabel || "—",
    value: trimmedValue,
  };
}

/**
 * Safely parses monetary numeric values while ignoring timestamps (`09:00`, `4:03`),
 * multipliers (`14x`), or unit durations (`45m`, `2 HRS`).
 */
export function parseNumericValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Reject time strings like 09:00 or 4:03
  if (trimmed.includes(":")) return null;

  // Reject ratio/duration suffixes
  if (/\d\s*(x|m|h|s|hr|hrs|min|mins|sec|secs)$/i.test(trimmed)) return null;

  // Allow optional sign, currency symbols, commas, digits, decimals
  const cleaned = trimmed.replace(/[₹$€£¥,\s]/g, "");
  if (!/^[+-]?\d+(\.\d+)?$/.test(cleaned)) return null;

  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

export interface ComputedTotals {
  hasTotals: boolean;
  numericCount: number;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
}

export function computeTotals(
  items: ReceiptItem[],
  totals: TotalsConfig,
): ComputedTotals {
  if (totals.currency === "none") {
    return {
      hasTotals: false,
      numericCount: 0,
      subtotal: 0,
      taxAmount: 0,
      discountAmount: 0,
      total: 0,
    };
  }

  let subtotal = 0;
  let numericCount = 0;

  for (const item of items) {
    const parsed = parseItemLine(item);
    if (parsed.kind === "dotted-rule" || parsed.kind === "double-rule" || parsed.kind === "note") {
      continue;
    }
    const num = parseNumericValue(item.value);
    if (num !== null) {
      subtotal += num;
      numericCount += 1;
    }
  }

  if (numericCount === 0) {
    return {
      hasTotals: false,
      numericCount: 0,
      subtotal: 0,
      taxAmount: 0,
      discountAmount: 0,
      total: 0,
    };
  }

  const discountAmount = totals.discountEnabled
    ? Math.max(0, Number.isFinite(totals.discountAmount) ? totals.discountAmount : 0)
    : 0;
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxRate = totals.taxEnabled
    ? Math.max(0, Number.isFinite(totals.taxPercent) ? totals.taxPercent : 0)
    : 0;
  const taxAmount = taxableBase * (taxRate / 100);
  const total = taxableBase + taxAmount;

  return {
    hasTotals: true,
    numericCount,
    subtotal,
    taxAmount,
    discountAmount,
    total,
  };
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const meta = getCurrencyMeta(currency);
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString("en-US", {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  });
  const sign = amount < 0 ? "-" : "";
  return meta.code === "none" ? `${sign}${formatted}` : `${sign}${meta.symbol}${formatted}`;
}

const CASHIERS = ["MIA", "DEV", "KAI", "SAM", "NORA", "LEO", "ARIA", "ZED"];
const AUTH_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRandomMetadata(): ReceiptMetadata {
  const cashier = CASHIERS[Math.floor(Math.random() * CASHIERS.length)];
  const termNum = String(1 + Math.floor(Math.random() * 12)).padStart(2, "0");
  const seq = String(100 + Math.floor(Math.random() * 9800)).padStart(4, "0");
  let auth = "";
  for (let i = 0; i < 6; i++) {
    auth += AUTH_CHARS[Math.floor(Math.random() * AUTH_CHARS.length)];
  }
  return {
    cashier,
    terminalId: `T-${termNum}`,
    seqNumber: seq,
    authCode: auth,
    timestampMode: "live",
    customTimestamp: "",
  };
}

export function createDefaultMetadata(): ReceiptMetadata {
  return {
    cashier: "KAI",
    terminalId: "T-04",
    seqNumber: "0421",
    authCode: "8F4K2M",
    timestampMode: "live",
    customTimestamp: "",
  };
}
