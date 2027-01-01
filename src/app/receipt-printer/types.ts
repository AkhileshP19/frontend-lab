export type PrinterStatus = "idle" | "printing" | "printed" | "torn";

export type PaperStockId =
  | "classic"
  | "archival"
  | "diner-pink"
  | "mint"
  | "midnight";

export type DeskThemeId =
  | "dot-grid"
  | "walnut"
  | "cutting-mat"
  | "studio-felt"
  | "diner-laminate";

export type HeaderIconId =
  | "none"
  | "coffee"
  | "skull"
  | "heart"
  | "star"
  | "lightning";

export type CurrencyCode = "none" | "INR" | "USD" | "EUR" | "GBP" | "JPY";

export type FooterCodeMode = "barcode" | "qr";

export type StampId =
  | "PAID"
  | "APPROVED"
  | "ROASTED"
  | "OVERDUE"
  | "VOID"
  | "NO REFUNDS";

export interface PrintDefects {
  banding: boolean;
  creases: boolean;
  coffeeStain: boolean;
  deadNozzle: boolean;
}

export interface ReceiptMetadata {
  cashier: string;
  terminalId: string;
  seqNumber: string;
  authCode: string;
  timestampMode: "live" | "custom";
  customTimestamp: string;
}

export interface TotalsConfig {
  currency: CurrencyCode;
  taxEnabled: boolean;
  taxLabel: string;
  taxPercent: number;
  discountEnabled: boolean;
  discountLabel: string;
  discountAmount: number;
}

export interface ReceiptPhoto {
  /** Transparent PNG data URL containing 1-bit Floyd-Steinberg dots */
  ditheredDataUrl: string;
  /** Compact resized JPEG source for instant contrast re-dithering */
  sourceDataUrl: string;
  contrast: number;
  width: number;
  height: number;
  name?: string;
}

export interface StampMark {
  uid: string;
  id: StampId;
  xPercent: number;
  yPercent: number;
  rotation: number;
  seed: number;
}

export interface ReceiptItem {
  id: string;
  label: string;
  value: string;
}

export interface ReceiptConfig {
  title: string;
  subtitle: string;
  items: ReceiptItem[];
  footer: string;
  showBarcode: boolean;
  footerCodeMode: FooterCodeMode;
  qrText: string;
  paperStock: PaperStockId;
  headerIcon: HeaderIconId;
  defects: PrintDefects;
  metadata: ReceiptMetadata;
  totals: TotalsConfig;
  photo: ReceiptPhoto | null;
}

export interface ReceiptPreset {
  id: string;
  name: string;
  description: string;
  config: ReceiptConfig;
}

export interface PrintedSnapshot {
  config: ReceiptConfig;
  receiptNumber: string;
  printedAt: string;
  barcodeValue: string;
  stamps?: StampMark[];
  /** Optional share URL encoded at print time for scannable QR fallback */
  shareUrl?: string;
}

export interface TearSignature {
  /** Final tear angle in degrees (-18 to 18) */
  angle: number;
  /** Normalized rip speed (0 = neat/slow, 1 = fast/ragged) */
  speed: number;
  /** Direction the rip peeled across the cutter bar */
  direction: "left" | "right" | "center";
  /** Deterministic seed for jagged top tooth variation */
  seed: number;
}

export interface DeskTicket {
  id: string;
  snapshot: PrintedSnapshot;
  isLowPaper: boolean;
  feedSlack: number;
  tearSignature: TearSignature;
  x: number;
  y: number;
  rotation: number;
  zIndex: number;
  tornAt: number;
}

export const MAX_ROLL_TICKETS = 8;
export const MAX_DESK_TICKETS = 12;
