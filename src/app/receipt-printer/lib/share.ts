import type { ReceiptConfig } from "../types";
import { createDefaultMetadata } from "./formatting";

const HASH_PREFIX = "#r=";

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlToBytes(base64url: string): Uint8Array {
  const padded = base64url
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(base64url.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Strips raw uploaded photo bytes so shareable URLs remain compact and safe.
 */
function stripLargeMedia(config: ReceiptConfig): ReceiptConfig {
  return {
    ...config,
    photo: null,
  };
}

export function encodeReceiptToHash(config: ReceiptConfig): string {
  const safeConfig = stripLargeMedia(config);
  const json = JSON.stringify(safeConfig);
  const bytes = new TextEncoder().encode(json);
  return `${HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

export function buildShareUrl(config: ReceiptConfig): string {
  if (typeof window === "undefined") return "";
  const hash = encodeReceiptToHash(config);
  return `${window.location.origin}${window.location.pathname}${hash}`;
}

export function decodeReceiptFromHash(
  hash: string,
  fallback: ReceiptConfig,
): ReceiptConfig | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  try {
    const encoded = hash.slice(HASH_PREFIX.length).trim();
    if (!encoded) return null;
    const bytes = base64UrlToBytes(encoded);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<ReceiptConfig>;
    if (!parsed || typeof parsed !== "object") return null;

    return {
      title: typeof parsed.title === "string" ? parsed.title : fallback.title,
      subtitle:
        typeof parsed.subtitle === "string" ? parsed.subtitle : fallback.subtitle,
      items: Array.isArray(parsed.items)
        ? parsed.items.map((item, idx) => ({
            id: typeof item?.id === "string" ? item.id : `shared-${idx}`,
            label: typeof item?.label === "string" ? item.label : "",
            value: typeof item?.value === "string" ? item.value : "",
          }))
        : fallback.items,
      footer: typeof parsed.footer === "string" ? parsed.footer : fallback.footer,
      showBarcode:
        typeof parsed.showBarcode === "boolean"
          ? parsed.showBarcode
          : fallback.showBarcode,
      footerCodeMode:
        parsed.footerCodeMode === "qr" || parsed.footerCodeMode === "barcode"
          ? parsed.footerCodeMode
          : "barcode",
      qrText: typeof parsed.qrText === "string" ? parsed.qrText : "",
      paperStock: parsed.paperStock ?? fallback.paperStock,
      headerIcon: parsed.headerIcon ?? fallback.headerIcon,
      defects: {
        banding: Boolean(parsed.defects?.banding),
        creases: Boolean(parsed.defects?.creases),
        coffeeStain: Boolean(parsed.defects?.coffeeStain),
        deadNozzle: Boolean(parsed.defects?.deadNozzle),
      },
      metadata: parsed.metadata
        ? {
            ...createDefaultMetadata(),
            ...parsed.metadata,
          }
        : createDefaultMetadata(),
      totals: parsed.totals
        ? {
            ...fallback.totals,
            ...parsed.totals,
          }
        : fallback.totals,
      photo: null,
    };
  } catch {
    return null;
  }
}
