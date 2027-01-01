"use client";

import { useRef, useState } from "react";
import {
  ChevronDown,
  Coffee,
  Dices,
  Heart,
  ImagePlus,
  Plus,
  Power,
  Printer,
  QrCode,
  RotateCcw,
  RotateCw,
  ScanBarcode,
  Skull,
  Sparkles,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import {
  ditherImageFloydSteinberg,
  prepareSourceImage,
} from "../lib/dithering";
import {
  CURRENCIES,
  generateRandomMetadata,
  PAPER_STOCKS,
  TAX_PRESETS,
} from "../lib/formatting";
import { playMechanicalClick } from "../lib/sound";
import type {
  HeaderIconId,
  PrintDefects,
  PrinterStatus,
  ReceiptConfig,
  ReceiptPreset,
} from "../types";

interface ReceiptInputProps {
  config: ReceiptConfig;
  presets: ReceiptPreset[];
  activePresetId: string | null;
  status: PrinterStatus;
  isPowered: boolean;
  isBooting: boolean;
  rollRemaining: number;
  soundEnabled: boolean;
  onConfigChange: (next: ReceiptConfig) => void;
  onSelectPreset: (preset: ReceiptPreset) => void;
  onToggleSound: () => void;
  onPrint: () => void;
  onReloadRoll: () => void;
}

const ICON_OPTIONS: Array<{
  id: HeaderIconId;
  label: string;
  Icon: typeof Coffee | null;
}> = [
  { id: "none", label: "None", Icon: null },
  { id: "coffee", label: "Coffee", Icon: Coffee },
  { id: "skull", label: "Skull", Icon: Skull },
  { id: "heart", label: "Heart", Icon: Heart },
  { id: "star", label: "Star", Icon: Star },
  { id: "lightning", label: "Bolt", Icon: Zap },
];

const DEFECT_OPTIONS: Array<{ key: keyof PrintDefects; label: string }> = [
  { key: "banding", label: "Ink Banding" },
  { key: "creases", label: "Crease Lines" },
  { key: "coffeeStain", label: "Coffee Ring" },
  { key: "deadNozzle", label: "Dead Nozzle" },
];

export function ReceiptInput({
  config,
  presets,
  activePresetId,
  status,
  isPowered,
  isBooting,
  rollRemaining,
  soundEnabled,
  onConfigChange,
  onSelectPreset,
  onToggleSound,
  onPrint,
  onReloadRoll,
}: ReceiptInputProps) {
  const [openSection, setOpenSection] = useState<
    "totals" | "defects" | "metadata" | "photo" | null
  >("photo");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isPrinting = status === "printing";
  const isOutOfPaper = rollRemaining <= 0;
  const isLowPaper = rollRemaining === 1;
  const nonEmptyCount = config.items.filter(
    (item) => item.label.trim() || item.value.trim(),
  ).length;

  const updateField = <K extends keyof ReceiptConfig>(
    key: K,
    value: ReceiptConfig[K],
  ) => {
    onConfigChange({ ...config, [key]: value });
  };

  const updateItem = (id: string, field: "label" | "value", value: string) => {
    updateField(
      "items",
      config.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    );
  };

  const addItem = (label = "", value = "") => {
    playMechanicalClick(soundEnabled);
    const id = `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    updateField("items", [...config.items, { id, label, value }]);
  };

  const removeItem = (id: string) => {
    playMechanicalClick(soundEnabled);
    if (config.items.length <= 1) {
      updateField("items", [{ id, label: "", value: "" }]);
      return;
    }
    updateField(
      "items",
      config.items.filter((item) => item.id !== id),
    );
  };

  const toggleDefect = (key: keyof PrintDefects) => {
    playMechanicalClick(soundEnabled);
    updateField("defects", {
      ...config.defects,
      [key]: !config.defects[key],
    });
  };

  const toggleSection = (
    section: "totals" | "defects" | "metadata" | "photo",
  ) => {
    playMechanicalClick(soundEnabled);
    setOpenSection((prev) => (prev === section ? null : section));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please select an image file.");
      return;
    }

    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const sourceDataUrl = await prepareSourceImage(file);
      const contrast = config.photo?.contrast ?? 22;
      const result = await ditherImageFloydSteinberg(sourceDataUrl, contrast);
      playMechanicalClick(soundEnabled);
      updateField("photo", {
        ditheredDataUrl: result.ditheredDataUrl,
        sourceDataUrl: result.sourceDataUrl,
        contrast,
        width: result.width,
        height: result.height,
        name: file.name,
      });
    } catch {
      setPhotoError("Could not process image.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleContrastChange = async (nextContrast: number) => {
    const current = config.photo;
    if (!current) return;
    try {
      const result = await ditherImageFloydSteinberg(
        current.sourceDataUrl,
        nextContrast,
      );
      updateField("photo", {
        ...current,
        contrast: nextContrast,
        ditheredDataUrl: result.ditheredDataUrl,
        width: result.width,
        height: result.height,
      });
    } catch {
      // Keep previous preview on error
    }
  };

  const handlePrimaryAction = () => {
    if (isOutOfPaper) {
      onReloadRoll();
      return;
    }
    onPrint();
  };

  return (
    <section
      aria-label="Receipt editor"
      className="flex flex-col rounded-2xl border border-[#d6d2c8] bg-[#faf9f6] p-5 shadow-[0_12px_34px_-20px_rgba(24,24,27,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] sm:p-5"
    >
      {/* Header row */}
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#e6e2d8] pb-3.5">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7a756b]">
            TP-80 // Studio
          </p>
          <h1 className="mt-0.5 text-lg font-semibold tracking-tight text-[#1b1a18]">
            Thermal Receipt Printer
          </h1>
          <p className="mt-0.5 text-[11px] text-[#6e6a61]">
            Pick stock, print, stamp, peel across the teeth & keep.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? "Mute printer sound" : "Enable printer sound"}
          className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b1a18] ${
            soundEnabled
              ? "border-[#1f1f22] bg-[#1f1f22] text-[#f4f1ea] shadow-sm"
              : "border-[#d4d0c5] bg-[#f1eee7] text-[#6d695f] hover:border-[#bbb5a7] hover:text-[#1b1a18]"
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{soundEnabled ? "SFX ON" : "MUTED"}</span>
        </button>
      </div>

      {/* Presets */}
      <div className="mb-4">
        <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a756b]">
          Presets
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {presets.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  playMechanicalClick(soundEnabled);
                  onSelectPreset(preset);
                }}
                className={`cursor-pointer rounded-xl border px-2.5 py-1.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b1a18] ${
                  isActive
                    ? "border-[#232326] bg-[#232326] text-[#f6f3eb] shadow-sm"
                    : "border-[#dedad0] bg-[#f4f2ec] text-[#242320] hover:border-[#bdb7a9] hover:bg-[#efece3]"
                }`}
              >
                <span className="block truncate text-[11.5px] font-semibold leading-tight">
                  {preset.name}
                </span>
                <span
                  className={`mt-0.5 block truncate text-[9.5px] leading-tight ${
                    isActive ? "text-[#b8b4aa]" : "text-[#7a766c]"
                  }`}
                >
                  {preset.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Paper stocks */}
      <div className="mb-4">
        <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a756b]">
          Paper Stock
        </span>
        <div className="grid grid-cols-5 gap-1.5">
          {PAPER_STOCKS.map((stock) => {
            const isActive = config.paperStock === stock.id;
            return (
              <button
                key={stock.id}
                type="button"
                onClick={() => {
                  playMechanicalClick(soundEnabled);
                  updateField("paperStock", stock.id);
                }}
                title={stock.name}
                aria-pressed={isActive}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border px-1 py-1.5 transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1b1a18] ${
                  isActive
                    ? "border-[#232326] bg-[#edeae2] shadow-sm ring-1 ring-[#232326]/20"
                    : "border-[#dedad0] bg-white/70 hover:border-[#b9b3a5]"
                }`}
              >
                <span
                  className="h-4 w-7 rounded-[3px] border shadow-inner"
                  style={{
                    backgroundColor: stock.swatch,
                    borderColor: stock.swatchBorder,
                  }}
                />
                <span className="font-mono text-[9px] font-medium text-[#3b3831]">
                  {stock.shortName}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Header fields + monochrome icon picker */}
      <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a756b]">
            Header Title
          </span>
          <input
            type="text"
            value={config.title}
            onChange={(e) => updateField("title", e.target.value)}
            maxLength={32}
            placeholder="COFFEE SHOP"
            className="w-full rounded-lg border border-[#d9d5ca] bg-white px-2.5 py-1.5 font-mono text-xs text-[#1d1c19] placeholder:text-[#aba69a] focus:border-[#232326] focus:outline-none focus:ring-2 focus:ring-[#232326]/10"
          />
        </label>

        <label className="block">
          <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a756b]">
            Subheader / Note
          </span>
          <input
            type="text"
            value={config.subtitle}
            onChange={(e) => updateField("subtitle", e.target.value)}
            maxLength={40}
            placeholder="ORDER #404 // TABLE 2"
            className="w-full rounded-lg border border-[#d9d5ca] bg-white px-2.5 py-1.5 font-mono text-xs text-[#1d1c19] placeholder:text-[#aba69a] focus:border-[#232326] focus:outline-none focus:ring-2 focus:ring-[#232326]/10"
          />
        </label>
      </div>

      {/* Header monochrome icon picker */}
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7a756b]">
          Header Icon
        </span>
        <div className="flex items-center gap-1">
          {ICON_OPTIONS.map(({ id, label, Icon }) => {
            const isActive = config.headerIcon === id;
            return (
              <button
                key={id}
                type="button"
                title={label}
                aria-label={`Header icon: ${label}`}
                aria-pressed={isActive}
                onClick={() => {
                  playMechanicalClick(soundEnabled);
                  updateField("headerIcon", id);
                }}
                className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border font-mono text-[9px] transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1b1a18] ${
                  isActive
                    ? "border-[#232326] bg-[#232326] text-[#f7f4ec]"
                    : "border-[#dcd7cc] bg-white text-[#5d594f] hover:border-[#b5afa1]"
                }`}
              >
                {Icon ? (
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <span>—</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Line items + inline syntax insert helpers */}
      <div className="mb-3.5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a756b]">
            Body Lines ({nonEmptyCount})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Insert dotted rule"
              onClick={() => addItem("---", "")}
              className="cursor-pointer rounded border border-[#dcd7cc] bg-[#f4f1ea] px-1.5 py-0.5 font-mono text-[9px] text-[#4f4b43] hover:bg-[#e8e4da]"
            >
              ---
            </button>
            <button
              type="button"
              title="Insert double rule"
              onClick={() => addItem("===", "")}
              className="cursor-pointer rounded border border-[#dcd7cc] bg-[#f4f1ea] px-1.5 py-0.5 font-mono text-[9px] text-[#4f4b43] hover:bg-[#e8e4da]"
            >
              ===
            </button>
            <button
              type="button"
              title="Insert bold line"
              onClick={() => addItem("**BOLD LINE**", "")}
              className="cursor-pointer rounded border border-[#dcd7cc] bg-[#f4f1ea] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#4f4b43] hover:bg-[#e8e4da]"
            >
              **B**
            </button>
            <button
              type="button"
              title="Insert indented note"
              onClick={() => addItem("> side note", "")}
              className="cursor-pointer rounded border border-[#dcd7cc] bg-[#f4f1ea] px-1.5 py-0.5 font-mono text-[9px] italic text-[#4f4b43] hover:bg-[#e8e4da]"
            >
              &gt; note
            </button>
            <button
              type="button"
              onClick={() => addItem("", "")}
              className="inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#262522] hover:bg-[#ebe8df]"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              Add
            </button>
          </div>
        </div>

        <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
          {config.items.map((item, idx) => (
            <div key={item.id} className="flex items-center gap-1.5">
              <input
                type="text"
                aria-label={`Line ${idx + 1} label`}
                value={item.label}
                onChange={(e) => updateItem(item.id, "label", e.target.value)}
                maxLength={40}
                placeholder={`Line ${idx + 1}`}
                className="min-w-0 flex-1 rounded-lg border border-[#d9d5ca] bg-white px-2.5 py-1 font-mono text-[11.5px] text-[#1d1c19] placeholder:text-[#b2ada1] focus:border-[#232326] focus:outline-none focus:ring-2 focus:ring-[#232326]/10"
              />
              <input
                type="text"
                aria-label={`Line ${idx + 1} right-aligned value`}
                value={item.value}
                onChange={(e) => updateItem(item.id, "value", e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && idx === config.items.length - 1) {
                    e.preventDefault();
                    addItem("", "");
                  }
                }}
                maxLength={14}
                placeholder="Value"
                className="w-22 shrink-0 rounded-lg border border-[#d9d5ca] bg-white px-2 py-1 text-right font-mono text-[11.5px] tabular-nums text-[#1d1c19] placeholder:text-[#b2ada1] focus:border-[#232326] focus:outline-none focus:ring-2 focus:ring-[#232326]/10"
              />
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label={`Remove line ${idx + 1}`}
                className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#948f84] transition-colors hover:bg-[#efe3e0] hover:text-[#a63d2d]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Compact accordion panels: Photo, Totals, Defects, Metadata */}
      <div className="mb-3.5 space-y-2">
        {/* 1-bit dithered image printing */}
        <div className="overflow-hidden rounded-xl border border-[#e0dcd2] bg-[#f4f2ec]">
          <button
            type="button"
            onClick={() => toggleSection("photo")}
            className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4c4840]"
          >
            <span className="inline-flex items-center gap-1.5">
              <ImagePlus className="h-3 w-3" aria-hidden="true" />
              Dithered Photo {config.photo ? "(On)" : ""}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                openSection === "photo" ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSection === "photo" && (
            <div className="space-y-2.5 border-t border-[#e0dcd2] bg-[#faf9f6] p-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
                aria-label="Upload photo for 1-bit thermal dithering"
              />
              {config.photo ? (
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded border border-[#d6d1c6] bg-[#f7f4ec] p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={config.photo.ditheredDataUrl}
                        alt="Dithered thermal preview"
                        className="h-full w-full object-contain"
                        style={{ imageRendering: "pixelated" }}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="truncate font-mono text-[10px] font-medium text-[#2d2b26]">
                        {config.photo.name || "Uploaded photo"}
                      </p>
                      <label className="block">
                        <span className="flex justify-between font-mono text-[9px] text-[#6d6960]">
                          <span>Contrast</span>
                          <span className="tabular-nums">
                            {config.photo.contrast > 0 ? "+" : ""}
                            {config.photo.contrast}
                          </span>
                        </span>
                        <input
                          type="range"
                          min={-40}
                          max={90}
                          step={4}
                          value={config.photo.contrast}
                          onChange={(e) =>
                            void handleContrastChange(Number(e.target.value))
                          }
                          className="mt-1 h-1.5 w-full cursor-pointer accent-[#232326]"
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playMechanicalClick(soundEnabled);
                        updateField("photo", null);
                      }}
                      title="Remove image"
                      aria-label="Remove dithered photo"
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#ded9cd] bg-white text-[#8a655d] hover:bg-[#f2dfdc] hover:text-[#a63d2d]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#c7c1b3] bg-white px-3 py-2 font-mono text-[10px] font-medium text-[#4d4941] transition-colors hover:border-[#8f897c] hover:bg-[#f5f3ed] disabled:opacity-60"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {photoBusy
                      ? "Dithering..."
                      : "Upload Photo / Meme (1-bit local)"}
                  </span>
                </button>
              )}
              {photoError && (
                <p className="font-mono text-[9.5px] text-[#a63d2d]">
                  {photoError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Totals & Currency */}
        <div className="overflow-hidden rounded-xl border border-[#e0dcd2] bg-[#f4f2ec]">
          <button
            type="button"
            onClick={() => toggleSection("totals")}
            className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4c4840]"
          >
            <span>
              Totals & Currency ({config.totals.currency === "none" ? "Off" : config.totals.currency})
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                openSection === "totals" ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSection === "totals" && (
            <div className="space-y-2.5 border-t border-[#e0dcd2] bg-[#faf9f6] p-3">
              <div className="flex flex-wrap gap-1">
                {CURRENCIES.map((cur) => {
                  const active = config.totals.currency === cur.code;
                  return (
                    <button
                      key={cur.code}
                      type="button"
                      onClick={() => {
                        playMechanicalClick(soundEnabled);
                        updateField("totals", {
                          ...config.totals,
                          currency: cur.code,
                        });
                      }}
                      className={`cursor-pointer rounded-md border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                        active
                          ? "border-[#232326] bg-[#232326] text-[#f7f4ec]"
                          : "border-[#d8d3c8] bg-white text-[#4f4b43] hover:border-[#b0aa9c]"
                      }`}
                    >
                      {cur.label}
                    </button>
                  );
                })}
              </div>

              {config.totals.currency !== "none" && (
                <>
                  {/* Tax / Fee row */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-[10px] text-[#3f3c35]">
                        <input
                          type="checkbox"
                          checked={config.totals.taxEnabled}
                          onChange={(e) => {
                            playMechanicalClick(soundEnabled);
                            updateField("totals", {
                              ...config.totals,
                              taxEnabled: e.target.checked,
                            });
                          }}
                          className="accent-[#232326]"
                        />
                        <span>Tax / Fee</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={config.totals.taxLabel}
                          onChange={(e) =>
                            updateField("totals", {
                              ...config.totals,
                              taxLabel: e.target.value,
                            })
                          }
                          maxLength={18}
                          placeholder="GST 18%"
                          className="w-24 rounded border border-[#d9d5ca] bg-white px-2 py-0.5 font-mono text-[10px]"
                        />
                        <input
                          type="number"
                          min={0}
                          max={99}
                          step={0.5}
                          value={config.totals.taxPercent}
                          onChange={(e) =>
                            updateField("totals", {
                              ...config.totals,
                              taxPercent: Number.parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-14 rounded border border-[#d9d5ca] bg-white px-1.5 py-0.5 text-right font-mono text-[10px] tabular-nums"
                        />
                        <span className="font-mono text-[10px] text-[#6d6960]">%</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {TAX_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            playMechanicalClick(soundEnabled);
                            updateField("totals", {
                              ...config.totals,
                              taxEnabled: true,
                              taxLabel: preset.label,
                              taxPercent: preset.percent,
                            });
                          }}
                          className="cursor-pointer rounded border border-[#dfd9ce] bg-[#f2efe8] px-1.5 py-0.5 font-mono text-[9px] text-[#555148] hover:bg-[#e5e0d5]"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Discount row */}
                  <div className="flex items-center justify-between">
                    <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-[10px] text-[#3f3c35]">
                      <input
                        type="checkbox"
                        checked={config.totals.discountEnabled}
                        onChange={(e) => {
                          playMechanicalClick(soundEnabled);
                          updateField("totals", {
                            ...config.totals,
                            discountEnabled: e.target.checked,
                          });
                        }}
                        className="accent-[#232326]"
                      />
                      <span>Discount</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={config.totals.discountLabel}
                        onChange={(e) =>
                          updateField("totals", {
                            ...config.totals,
                            discountLabel: e.target.value,
                          })
                        }
                        maxLength={16}
                        placeholder="Discount"
                        className="w-24 rounded border border-[#d9d5ca] bg-white px-2 py-0.5 font-mono text-[10px]"
                      />
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={config.totals.discountAmount}
                        onChange={(e) =>
                          updateField("totals", {
                            ...config.totals,
                            discountAmount:
                              Number.parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-16 rounded border border-[#d9d5ca] bg-white px-1.5 py-0.5 text-right font-mono text-[10px] tabular-nums"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Print Defects */}
        <div className="overflow-hidden rounded-xl border border-[#e0dcd2] bg-[#f4f2ec]">
          <button
            type="button"
            onClick={() => toggleSection("defects")}
            className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4c4840]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Print Defects
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                openSection === "defects" ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSection === "defects" && (
            <div className="grid grid-cols-2 gap-1.5 border-t border-[#e0dcd2] bg-[#faf9f6] p-2.5">
              {DEFECT_OPTIONS.map(({ key, label }) => {
                const active = config.defects[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDefect(key)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-medium transition-all ${
                      active
                        ? "border-[#232326] bg-[#232326] text-[#f7f4ec]"
                        : "border-[#dad5ca] bg-white text-[#4f4b43] hover:border-[#b3ada0]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Metadata */}
        <div className="overflow-hidden rounded-xl border border-[#e0dcd2] bg-[#f4f2ec]">
          <button
            type="button"
            onClick={() => toggleSection("metadata")}
            className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4c4840]"
          >
            <span>Receipt Metadata</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                openSection === "metadata" ? "rotate-180" : ""
              }`}
            />
          </button>

          {openSection === "metadata" && (
            <div className="space-y-2 border-t border-[#e0dcd2] bg-[#faf9f6] p-3">
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#7a756b]">
                    Cashier
                  </span>
                  <input
                    type="text"
                    value={config.metadata.cashier}
                    maxLength={12}
                    onChange={(e) =>
                      updateField("metadata", {
                        ...config.metadata,
                        cashier: e.target.value,
                      })
                    }
                    className="w-full rounded border border-[#d9d5ca] bg-white px-2 py-1 font-mono text-[10.5px]"
                  />
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#7a756b]">
                    Terminal ID
                  </span>
                  <input
                    type="text"
                    value={config.metadata.terminalId}
                    maxLength={10}
                    onChange={(e) =>
                      updateField("metadata", {
                        ...config.metadata,
                        terminalId: e.target.value,
                      })
                    }
                    className="w-full rounded border border-[#d9d5ca] bg-white px-2 py-1 font-mono text-[10.5px]"
                  />
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#7a756b]">
                    Seq #
                  </span>
                  <input
                    type="text"
                    value={config.metadata.seqNumber}
                    maxLength={8}
                    onChange={(e) =>
                      updateField("metadata", {
                        ...config.metadata,
                        seqNumber: e.target.value,
                      })
                    }
                    className="w-full rounded border border-[#d9d5ca] bg-white px-2 py-1 font-mono text-[10.5px] tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#7a756b]">
                    Auth Code
                  </span>
                  <input
                    type="text"
                    value={config.metadata.authCode}
                    maxLength={10}
                    onChange={(e) =>
                      updateField("metadata", {
                        ...config.metadata,
                        authCode: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full rounded border border-[#d9d5ca] bg-white px-2 py-1 font-mono text-[10.5px] uppercase"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-2 font-mono text-[9.5px] text-[#555148]">
                  <button
                    type="button"
                    onClick={() => {
                      playMechanicalClick(soundEnabled);
                      updateField("metadata", {
                        ...config.metadata,
                        timestampMode:
                          config.metadata.timestampMode === "live"
                            ? "custom"
                            : "live",
                      });
                    }}
                    className="cursor-pointer rounded border border-[#d8d3c8] bg-white px-2 py-1 hover:bg-[#f1eee7]"
                  >
                    {config.metadata.timestampMode === "live"
                      ? "Time: Live"
                      : "Time: Custom"}
                  </button>
                  {config.metadata.timestampMode === "custom" && (
                    <input
                      type="text"
                      value={config.metadata.customTimestamp}
                      placeholder="29 DEC 2026 23:59"
                      maxLength={22}
                      onChange={(e) =>
                        updateField("metadata", {
                          ...config.metadata,
                          customTimestamp: e.target.value,
                        })
                      }
                      className="w-32 rounded border border-[#d9d5ca] bg-white px-1.5 py-0.5 font-mono text-[9.5px]"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playMechanicalClick(soundEnabled);
                    updateField("metadata", generateRandomMetadata());
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#cfcac0] bg-[#ece8df] px-2 py-1 font-mono text-[9.5px] font-semibold text-[#2d2b26] hover:bg-[#e1dcd1]"
                >
                  <Dices className="h-3 w-3" aria-hidden="true" />
                  Random
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer text */}
      <label className="mb-3 block">
        <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a756b]">
          Footer Text
        </span>
        <textarea
          rows={2}
          value={config.footer}
          onChange={(e) => updateField("footer", e.target.value)}
          maxLength={140}
          placeholder="Thank you for visiting. No refunds."
          className="w-full resize-none rounded-lg border border-[#d9d5ca] bg-white px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-[#1d1c19] placeholder:text-[#aba69a] focus:border-[#232326] focus:outline-none focus:ring-2 focus:ring-[#232326]/10"
        />
      </label>

      {/* Footer code toggle: Barcode / QR Code */}
      <div className="mb-3.5 space-y-2 rounded-xl border border-[#e2ded4] bg-[#f4f1ea] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {config.footerCodeMode === "qr" ? (
              <QrCode className="h-4 w-4 text-[#4a4740]" aria-hidden="true" />
            ) : (
              <ScanBarcode className="h-4 w-4 text-[#4a4740]" aria-hidden="true" />
            )}
            <p className="text-xs font-medium text-[#1f1e1b]">Footer Code</p>
          </div>

          <div className="flex items-center gap-1.5">
            {config.showBarcode && (
              <div className="flex rounded-full border border-[#d0cabf] bg-white p-0.5 font-mono text-[9px]">
                <button
                  type="button"
                  onClick={() => {
                    playMechanicalClick(soundEnabled);
                    updateField("footerCodeMode", "barcode");
                  }}
                  className={`cursor-pointer rounded-full px-2 py-0.5 font-semibold transition-colors ${
                    config.footerCodeMode !== "qr"
                      ? "bg-[#232326] text-[#f7f4ec]"
                      : "text-[#635f56]"
                  }`}
                >
                  Bar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playMechanicalClick(soundEnabled);
                    updateField("footerCodeMode", "qr");
                  }}
                  className={`cursor-pointer rounded-full px-2 py-0.5 font-semibold transition-colors ${
                    config.footerCodeMode === "qr"
                      ? "bg-[#232326] text-[#f7f4ec]"
                      : "text-[#635f56]"
                  }`}
                >
                  QR
                </button>
              </div>
            )}

            <button
              type="button"
              role="switch"
              aria-checked={config.showBarcode}
              aria-label="Toggle footer barcode or QR code"
              onClick={() => {
                playMechanicalClick(soundEnabled);
                updateField("showBarcode", !config.showBarcode);
              }}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                config.showBarcode
                  ? "border-[#232326] bg-[#232326]"
                  : "border-[#c9c4b8] bg-[#dedad0]"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#faf9f5] shadow transition-transform ${
                  config.showBarcode ? "translate-x-4" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
        </div>

        {config.showBarcode && config.footerCodeMode === "qr" && (
          <input
            type="text"
            value={config.qrText}
            onChange={(e) => updateField("qrText", e.target.value)}
            maxLength={180}
            placeholder="Custom URL/text (blank = shareable link)"
            className="w-full rounded-lg border border-[#d9d5ca] bg-white px-2.5 py-1 font-mono text-[10.5px] text-[#1d1c19] placeholder:text-[#aba69a] focus:border-[#232326] focus:outline-none"
          />
        )}
      </div>

      {/* Low paper warning */}
      {isLowPaper && isPowered && (
        <p className="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-center font-mono text-[10px] font-medium text-red-700">
          LOW PAPER — final ticket on this roll (red stripe)
        </p>
      )}

      {/* Print / Reload button */}
      <button
        type="button"
        onClick={handlePrimaryAction}
        disabled={isPrinting || (!isPowered && !isOutOfPaper) || isBooting}
        className={`group relative inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold tracking-tight transition-all active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b1a18] ${
          isOutOfPaper
            ? "border-amber-700 bg-gradient-to-b from-amber-600 to-amber-700 text-white shadow-[0_6px_16px_-6px_rgba(180,83,9,0.55)] hover:from-amber-500 hover:to-amber-600"
            : "border-[#141416] bg-gradient-to-b from-[#2e2e32] to-[#1a1a1d] text-[#f7f4ec] shadow-[0_6px_16px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.14)] hover:from-[#36363b] hover:to-[#202024]"
        }`}
      >
        {isOutOfPaper ? (
          <>
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            <span>Reload Paper Roll</span>
          </>
        ) : !isPowered ? (
          <>
            <Power className="h-4 w-4 text-[#a1a1aa]" aria-hidden="true" />
            <span>Printer Powered Off</span>
          </>
        ) : isBooting ? (
          <>
            <Printer className="h-4 w-4 animate-pulse text-amber-300" aria-hidden="true" />
            <span>Booting TP-80...</span>
          </>
        ) : status === "printing" ? (
          <>
            <Printer className="h-4 w-4 animate-pulse text-amber-300" aria-hidden="true" />
            <span>Printing Roll...</span>
          </>
        ) : status === "printed" || status === "torn" ? (
          <>
            <RotateCcw className="h-4 w-4 transition-transform group-hover:-rotate-45" aria-hidden="true" />
            <span>Print New Receipt</span>
          </>
        ) : (
          <>
            <Printer className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span>Print Receipt</span>
          </>
        )}
      </button>
    </section>
  );
}
