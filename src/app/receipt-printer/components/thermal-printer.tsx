"use client";

import type { ReactNode } from "react";
import { RotateCw } from "lucide-react";
import { buildSawtoothPath } from "../lib/receipt-geometry";
import type { PrinterStatus } from "../types";

interface ThermalPrinterProps {
  status: PrinterStatus;
  isPowered: boolean;
  isBooting: boolean;
  rollRemaining: number;
  maxRoll: number;
  rattleTick: number;
  tearProgress?: number;
  onTogglePower: () => void;
  onFeed: () => void;
  onReloadRoll: () => void;
  children: ReactNode;
}

const STATUS_META: Record<
  PrinterStatus,
  { label: string; ledClass: string; haloClass: string }
> = {
  idle: {
    label: "STANDBY",
    ledClass: "bg-emerald-400/80",
    haloClass: "bg-emerald-400/35",
  },
  printing: {
    label: "FEEDING",
    ledClass: "bg-amber-400 animate-pulse",
    haloClass: "bg-amber-400/55 animate-pulse",
  },
  printed: {
    label: "TEAR READY",
    ledClass: "bg-emerald-400",
    haloClass: "bg-emerald-400/60",
  },
  torn: {
    label: "CUT COMPLETE",
    ledClass: "bg-sky-300/90",
    haloClass: "bg-sky-300/40",
  },
};

const CUTTER_PATH = buildSawtoothPath(320, 32, 7.5);
const STUB_PATH = buildSawtoothPath(310, 31, 6.5);

export function ThermalPrinter({
  status,
  isPowered,
  isBooting,
  rollRemaining,
  maxRoll,
  rattleTick,
  tearProgress = 0,
  onTogglePower,
  onFeed,
  onReloadRoll,
  children,
}: ThermalPrinterProps) {
  const isOutOfPaper = rollRemaining <= 0;
  const isLowPaper = rollRemaining === 1;
  const rollRatio = Math.max(0, Math.min(1, rollRemaining / maxRoll));

  const effectiveMeta = !isPowered
    ? {
        label: "OFF",
        ledClass: "bg-[#303034]",
        haloClass: "bg-transparent",
      }
    : isBooting
      ? {
          label: "BOOTING",
          ledClass: "bg-amber-300 tp-boot-flicker",
          haloClass: "bg-amber-300/60 tp-boot-flicker",
        }
      : isOutOfPaper
        ? {
            label: "NO PAPER",
            ledClass: "bg-red-500 animate-pulse",
            haloClass: "bg-red-500/55 animate-pulse",
          }
        : STATUS_META[status];

  const subtleRecoil =
    status === "printed" && tearProgress > 0
      ? Math.min(2.5, tearProgress * 2.5)
      : 0;

  const canFeed = isPowered && !isBooting && !isOutOfPaper && status !== "printing";

  // Translucent roll width shrinks cleanly down toward the cardboard core
  const rollVisualHeightPercent = Math.round(28 + rollRatio * 72);

  return (
    <div className="relative flex w-full max-w-[430px] flex-col items-center">
      {/* Printer body — outer recoil wrapper */}
      <div
        className="relative z-20 w-full select-none"
        style={{
          transform: `translateY(${subtleRecoil}px)`,
          transition:
            tearProgress > 0
              ? "transform 40ms linear"
              : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Synced 1px mechanical rattle wrapper triggered on each line feed */}
        <div key={rattleTick} className={rattleTick > 0 ? "tp-rattle" : ""}>
          {/* Top lid / translucent paper-roll bay */}
          <div className="relative mx-auto w-[92%] rounded-t-[20px] border-x border-t border-[#3b3b40] bg-gradient-to-b from-[#343438] via-[#27272b] to-[#1e1e21] px-4 pt-3.5 pb-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_-10px_28px_-22px_rgba(0,0,0,0.65)] sm:px-5">
            {/* Translucent acrylic paper-roll window */}
            <div className="mb-3 flex items-center gap-3 rounded-xl border border-[#141417] bg-[#161619] p-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.8)]">
              {/* Frosted viewport showing the shrinking paper roll */}
              <div
                aria-label={`Paper roll window: ${rollRemaining} of ${maxRoll} tickets remaining`}
                className="relative h-10 flex-1 overflow-hidden rounded-lg border border-white/10 bg-[#0d0d10]"
              >
                {/* Inner dark chamber */}
                <div className="absolute inset-0 flex items-center justify-center px-2">
                  {/* Cardboard core cylinder (always visible underneath) */}
                  <div className="relative flex h-6 w-full items-center justify-center rounded-sm bg-gradient-to-b from-[#5d4732] via-[#7c6147] to-[#4b3826] shadow-inner">
                    <span className="font-mono text-[8px] font-semibold tracking-[0.22em] text-[#2c1f14]/75">
                      {isOutOfPaper ? "EMPTY CORE" : ""}
                    </span>

                    {/* Cream thermal paper wrap shrinking toward the core */}
                    {!isOutOfPaper && (
                      <div
                        className="absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-[3px] bg-gradient-to-b from-[#d8d3c6] via-[#f6f3ea] to-[#cac4b5] shadow-[0_1px_4px_rgba(0,0,0,0.45)] transition-[height] duration-300"
                        style={{ height: `${rollVisualHeightPercent}%` }}
                      >
                        {/* Red diagonal low-paper warning stripe on final ticket */}
                        {isLowPaper && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-y-0 right-2 w-3.5 opacity-90"
                            style={{
                              background:
                                "repeating-linear-gradient(-45deg, rgba(202,42,42,0.9), rgba(202,42,42,0.9) 3px, transparent 3px, transparent 6px)",
                            }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Translucent smoked glass diagonal glare */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(118deg,rgba(255,255,255,0.16)_0%,rgba(255,255,255,0.03)_34%,transparent_35%,transparent_66%,rgba(255,255,255,0.08)_100%)]"
                />
                {/* Tiny gauge ticks */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 right-1.5 rounded bg-black/55 px-1 py-0.5 font-mono text-[8px] font-medium tabular-nums text-[#dedbd2]"
                >
                  {isOutOfPaper
                    ? "0/" + maxRoll
                    : isLowPaper
                      ? "LOW"
                      : `${rollRemaining}/${maxRoll}`}
                </div>
              </div>

              {/* Reload roll button */}
              <button
                type="button"
                onClick={onReloadRoll}
                disabled={status === "printing" || rollRemaining === maxRoll}
                aria-label="Reload fresh thermal paper roll"
                title={
                  rollRemaining === maxRoll
                    ? "Paper roll is full"
                    : "Reload fresh paper roll"
                }
                className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-not-allowed disabled:opacity-40 ${
                  isOutOfPaper
                    ? "border-amber-400/80 bg-amber-400/20 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.35)] hover:bg-amber-400/30"
                    : isLowPaper
                      ? "border-red-400/60 bg-red-500/15 text-red-200 hover:bg-red-500/25"
                      : "border-[#3c3c42] bg-[#242428] text-[#cfccc3] hover:border-[#55555e] hover:bg-[#2c2c32]"
                }`}
              >
                <RotateCw className="h-3 w-3" aria-hidden="true" />
                <span>Reload</span>
              </button>
            </div>

            {/* Hardware fascia row: Power switch, brand mark, Status LED */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {/* Physical Power rocker switch */}
                <button
                  type="button"
                  onClick={onTogglePower}
                  role="switch"
                  aria-checked={isPowered}
                  aria-label={isPowered ? "Turn printer power off" : "Turn printer power on"}
                  className="group relative flex h-8 w-10 cursor-pointer items-center justify-center rounded-md border border-[#111113] bg-[#161619] p-0.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <div
                    className={`flex h-full w-full flex-col items-center justify-between rounded-[3px] border px-0.5 py-[2px] font-mono text-[6.5px] font-bold leading-none transition-all duration-150 ${
                      isPowered
                        ? "border-[#4b4b52] bg-gradient-to-b from-[#3d3d44] via-[#26262a] to-[#17171a] text-emerald-300 shadow-[inset_0_2px_3px_rgba(0,0,0,0.6),0_-1px_0_rgba(255,255,255,0.14)]"
                        : "border-[#303036] bg-gradient-to-b from-[#17171a] via-[#26262a] to-[#3a3a41] text-[#8d8a82] shadow-[inset_0_-2px_3px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.12)]"
                    }`}
                  >
                    <span className={isPowered ? "opacity-100" : "opacity-35"}>
                      I
                    </span>
                    <span
                      className={`h-[1.5px] w-3.5 rounded-full transition-colors ${
                        isPowered ? "bg-emerald-400/80" : "bg-[#55555c]"
                      }`}
                    />
                    <span className={!isPowered ? "opacity-100" : "opacity-35"}>
                      O
                    </span>
                  </div>
                </button>

                <div>
                  <p className="font-mono text-[10px] font-semibold tracking-[0.26em] text-[#a7a49c]">
                    TP-80
                  </p>
                  <p className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#6a6862]">
                    Direct Thermal // 80mm
                  </p>
                </div>
              </div>

              {/* Status LED cluster */}
              <div className="flex items-center gap-2 rounded-full border border-[#141417] bg-[#19191c] px-2.5 py-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.85)]">
                <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                  <span
                    className={`absolute inset-0 rounded-full blur-[3px] transition-colors duration-200 ${effectiveMeta.haloClass}`}
                  />
                  <span
                    className={`relative h-2 w-2 rounded-full transition-colors duration-200 ${effectiveMeta.ledClass}`}
                  />
                </span>
                <span className="font-mono text-[9px] font-medium tracking-[0.14em] text-[#c7c4bc]">
                  {effectiveMeta.label}
                </span>
              </div>
            </div>
          </div>

          {/* Main matte dark chassis front face */}
          <div className="relative rounded-[22px] border border-[#3a3a3f] bg-gradient-to-b from-[#2b2b30] via-[#1f1f23] to-[#151518] px-4 pt-3 pb-4 shadow-[0_24px_48px_-18px_rgba(18,18,20,0.62),0_4px_10px_-4px_rgba(18,18,20,0.45),inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-2px_0_rgba(0,0,0,0.65)] sm:px-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />

            {/* Side tactile grip ridges */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-6 left-2 flex flex-col justify-center gap-1 opacity-40"
            >
              <span className="h-0.5 w-1.5 rounded-full bg-black/80 shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
              <span className="h-0.5 w-1.5 rounded-full bg-black/80 shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
              <span className="h-0.5 w-1.5 rounded-full bg-black/80 shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-6 right-2 flex flex-col justify-center gap-1 opacity-40"
            >
              <span className="h-0.5 w-1.5 rounded-full bg-black/80 shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
              <span className="h-0.5 w-1.5 rounded-full bg-black/80 shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
              <span className="h-0.5 w-1.5 rounded-full bg-black/80 shadow-[0_1px_0_rgba(255,255,255,0.1)]" />
            </div>

            {/* Control accent strip + interactive physical FEED key */}
            <div className="mb-2.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-[#4e4e54]" />
                <span className="font-mono text-[8px] tracking-[0.2em] text-[#6d6b66]">
                  AUTO-CUT / MANUAL TEAR
                </span>
              </div>

              <button
                type="button"
                onClick={onFeed}
                disabled={!canFeed}
                aria-label="Feed blank thermal paper"
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#44444c] bg-gradient-to-b from-[#34343a] to-[#202024] px-2.5 py-1 font-mono text-[9px] font-semibold tracking-[0.16em] text-[#d9d5cc] shadow-[0_2px_4px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all hover:from-[#3d3d45] hover:to-[#27272c] active:translate-y-[1px] active:shadow-[inset_0_1px_2px_rgba(0,0,0,0.65)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                <span>FEED</span>
                <span aria-hidden="true">↓</span>
              </button>
            </div>

            {/* Recessed output slot frame */}
            <div className="relative mx-auto rounded-lg border border-[#0b0b0d] bg-[#0c0c0e] p-1.5 pb-2 shadow-[inset_0_4px_12px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.08)]">
              <div className="relative h-3.5 w-full overflow-hidden rounded-[4px] bg-gradient-to-b from-[#040405] via-[#0e0e11] to-[#1a1a1f]">
                {/* Subtle torn paper stub inside the slot after tearing */}
                {status === "torn" && !isOutOfPaper && (
                  <div className="mx-auto w-[310px] max-w-[94%] opacity-90 transition-opacity duration-200">
                    <svg
                      viewBox="0 0 310 8"
                      preserveAspectRatio="none"
                      className="mt-1.5 block h-2.5 w-full drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]"
                      aria-hidden="true"
                    >
                      <path d={STUB_PATH} fill="#ece8dd" />
                    </svg>
                  </div>
                )}

                {status === "idle" && !isOutOfPaper && (
                  <div
                    aria-hidden="true"
                    className="mx-auto mt-2.5 h-1.5 w-[296px] max-w-[90%] rounded-t-[2px] bg-gradient-to-b from-[#d8d3c7] to-[#f4f1e8] opacity-35"
                  />
                )}
              </div>

              {/* Metallic serrated cutter bar along lower edge of slot */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-1.5 -bottom-[5px] z-30"
              >
                <div className="h-[5px] w-full rounded-t-[1px] bg-gradient-to-b from-[#eceef0] via-[#b7bcc2] to-[#747980] shadow-[0_-1px_1px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.85)]" />
                <svg
                  viewBox="0 0 320 8"
                  preserveAspectRatio="none"
                  className="block h-[8px] w-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.55)]"
                >
                  <defs>
                    <linearGradient
                      id="tp-cutter-steel"
                      x1="0%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#aeb4bc" />
                      <stop offset="50%" stopColor="#d9dde2" />
                      <stop offset="100%" stopColor="#6c7178" />
                    </linearGradient>
                  </defs>
                  <path d={CUTTER_PATH} fill="url(#tp-cutter-steel)" />
                </svg>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none mx-auto mt-3 h-1 w-[86%] rounded-full bg-gradient-to-r from-transparent via-black/45 to-transparent"
            />
          </div>
        </div>

        {/* Desk cast shadow under printer */}
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto -mt-3 h-4 w-[88%] rounded-full bg-black/20 blur-lg"
        />
      </div>

      {/* Paper emergence viewport tucked directly under the cutter bar */}
      <div className="relative z-10 -mt-[34px] flex w-full flex-col items-center overflow-visible">
        {children}
      </div>
    </div>
  );
}
