import type { ReceiptConfig, ReceiptPreset } from "../types";
import { createDefaultMetadata } from "./formatting";

export const RECEIPT_PRESETS: ReceiptPreset[] = [
  {
    id: "weekend-todo",
    name: "Weekend To-Do",
    description: "Slow mornings, errands, and zero guilt",
    config: {
      title: "WEEKEND TO-DO",
      subtitle: "EDITION: NO ALARMS ALLOWED",
      items: [
        { id: "wt-1", label: "Pour-over coffee & stare", value: "09:00" },
        { id: "wt-2", label: "Water the suspicious fern", value: "10m" },
        { id: "wt-3", label: "Farmers market detour", value: "45m" },
        { id: "wt-note", label: "> Bring the big canvas tote", value: "" },
        { id: "wt-rule", label: "---", value: "" },
        { id: "wt-4", label: "Fold laundry (actually)", value: "MAYBE" },
        { id: "wt-5", label: "**Two-hour accidental nap**", value: "14:00" },
        { id: "wt-6", label: "Order spicy noodles", value: "19:30" },
      ],
      footer: "Unfinished items roll over to next weekend.\nNo refunds on lost Saturdays.",
      showBarcode: true,
      footerCodeMode: "barcode",
      qrText: "",
      paperStock: "classic",
      headerIcon: "coffee",
      defects: {
        banding: false,
        creases: false,
        coffeeStain: false,
        deadNozzle: false,
      },
      metadata: createDefaultMetadata(),
      totals: {
        currency: "none",
        taxEnabled: false,
        taxLabel: "GST 18%",
        taxPercent: 18,
        discountEnabled: false,
        discountLabel: "Discount",
        discountAmount: 0,
      },
      photo: null,
    },
  },
  {
    id: "top-5-songs",
    name: "Top 5 Songs",
    description: "Heavy rotation, midnight inverted",
    config: {
      title: "TOP 5 SONGS",
      subtitle: "SIDE A // LATE NIGHT MIX",
      items: [
        { id: "ts-1", label: "01. Midnight City", value: "4:03" },
        { id: "ts-2", label: "02. Dreams Tonite", value: "3:16" },
        { id: "ts-3", label: "03. Pink + White", value: "3:04" },
        { id: "ts-4", label: "04. Space Song", value: "5:20" },
        { id: "ts-5", label: "05. Sunset Roller", value: "3:48" },
        { id: "ts-rule", label: "===", value: "" },
        { id: "ts-note", label: "> Best played with windows cracked", value: "" },
      ],
      footer: "Total vibe duration: 19m 31s\nPlay loud after 11:00 PM.",
      showBarcode: true,
      footerCodeMode: "qr",
      qrText: "",
      paperStock: "midnight",
      headerIcon: "star",
      defects: {
        banding: true,
        creases: false,
        coffeeStain: false,
        deadNozzle: false,
      },
      metadata: {
        cashier: "NORA",
        terminalId: "DJ-01",
        seqNumber: "0099",
        authCode: "SIDEA5",
        timestampMode: "live",
        customTimestamp: "",
      },
      totals: {
        currency: "none",
        taxEnabled: false,
        taxLabel: "Vibe Tax 12%",
        taxPercent: 12,
        discountEnabled: false,
        discountLabel: "Discount",
        discountAmount: 0,
      },
      photo: null,
    },
  },
  {
    id: "friend-roast",
    name: "Friend Roast",
    description: "An itemized bill with auto-totals",
    config: {
      title: "FRIEND ROAST CO.",
      subtitle: "OFFICIAL EMOTIONAL INVOICE",
      items: [
        { id: "fr-1", label: "Said 'on my way' in bed", value: "$18.00" },
        { id: "fr-2", label: "Voice note > 4 minutes", value: "$24.50" },
        { id: "fr-3", label: "Borrowed hoodie, moved on", value: "$45.00" },
        { id: "fr-4", label: "Menu panic after 12 mins", value: "$9.99" },
        { id: "fr-5", label: "Ignored text, sent reel", value: "$32.00" },
        { id: "fr-note", label: "> Unforgivable honestly", value: "" },
        { id: "fr-rule", label: "---", value: "" },
        { id: "fr-6", label: "**Still loyal discount**", value: "-$100.00" },
      ],
      footer: "Owe me one iced coffee.\nThank you for your terrible timing.",
      showBarcode: true,
      footerCodeMode: "barcode",
      qrText: "",
      paperStock: "diner-pink",
      headerIcon: "skull",
      defects: {
        banding: false,
        creases: true,
        coffeeStain: false,
        deadNozzle: false,
      },
      metadata: {
        cashier: "SAM",
        terminalId: "T-07",
        seqNumber: "0777",
        authCode: "BURNED",
        timestampMode: "live",
        customTimestamp: "",
      },
      totals: {
        currency: "USD",
        taxEnabled: true,
        taxLabel: "Vibe Tax 12%",
        taxPercent: 12,
        discountEnabled: false,
        discountLabel: "Good Vibes",
        discountAmount: 0,
      },
      photo: null,
    },
  },
  {
    id: "breakup-text",
    name: "Dramatic Breakup Text",
    description: "Theatrical closure on archival stock",
    config: {
      title: "DEPT. OF CLOSURE",
      subtitle: "FINAL RETURN RECEIPT",
      items: [
        { id: "bt-1", label: "Reason: 'It's not you'", value: "01" },
        { id: "bt-2", label: "Actual reason: 'Maybe you'", value: "01" },
        { id: "bt-3", label: "Unanswered goodnights", value: "14x" },
        { id: "bt-4", label: "Shared Netflix profile", value: "REVOKED" },
        { id: "bt-rule", label: "===", value: "" },
        { id: "bt-5", label: "**Dramatic sigh intensity**", value: "MAX" },
        { id: "bt-note", label: "> Rain window stare quota: 2 hrs", value: "" },
      ],
      footer: "We'll always have that one Tuesday.\nPlease return my vinyl record by Friday.",
      showBarcode: false,
      footerCodeMode: "barcode",
      qrText: "",
      paperStock: "archival",
      headerIcon: "heart",
      defects: {
        banding: false,
        creases: true,
        coffeeStain: true,
        deadNozzle: false,
      },
      metadata: {
        cashier: "MIA",
        terminalId: "EX-01",
        seqNumber: "0001",
        authCode: "CLOSED",
        timestampMode: "live",
        customTimestamp: "",
      },
      totals: {
        currency: "none",
        taxEnabled: false,
        taxLabel: "GST 18%",
        taxPercent: 18,
        discountEnabled: false,
        discountLabel: "Discount",
        discountAmount: 0,
      },
      photo: null,
    },
  },
];

export const DEFAULT_RECEIPT: ReceiptConfig = structuredClone(
  RECEIPT_PRESETS[0].config,
);

export function cloneReceiptConfig(config: ReceiptConfig): ReceiptConfig {
  return {
    title: config.title,
    subtitle: config.subtitle,
    items: config.items.map((item) => ({ ...item })),
    footer: config.footer,
    showBarcode: config.showBarcode,
    footerCodeMode: config.footerCodeMode ?? "barcode",
    qrText: config.qrText ?? "",
    paperStock: config.paperStock,
    headerIcon: config.headerIcon,
    defects: { ...config.defects },
    metadata: { ...config.metadata },
    totals: { ...config.totals },
    photo: config.photo ? { ...config.photo } : null,
  };
}

export function generateBarcodeDigits(config: ReceiptConfig): string {
  const seed = `${config.title}|${config.subtitle}|${config.items
    .map((i) => `${i.label}:${i.value}`)
    .join("|")}|${config.footer}`;

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const partA = String(Math.abs(hash) % 1000000).padStart(6, "0");
  const partB = String(Math.abs(Math.imul(hash, 31)) % 1000000).padStart(
    6,
    "0",
  );
  return `${partA}${partB}`;
}

export function formatReceiptTimestamp(date: Date): string {
  const months = [
    "JAN",
    "FEB",
    "MAR",
    "APR",
    "MAY",
    "JUN",
    "JUL",
    "AUG",
    "SEP",
    "OCT",
    "NOV",
    "DEC",
  ];
  const day = String(date.getDate()).padStart(2, "0");
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}  ${hours}:${minutes}`;
}
