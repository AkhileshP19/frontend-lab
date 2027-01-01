"use client";

import { forwardRef, useId, useMemo } from "react";
import QRCode from "qrcode";
import {
  computeTotals,
  formatMoney,
  getPaperStock,
  getStampColor,
  parseItemLine,
} from "../lib/formatting";
import {
  buildBarcodeBars,
  buildSeededTopJaggedPath,
  DEFAULT_TEAR_SIGNATURE,
  JAGGED_EDGE_HEIGHT,
  RECEIPT_TEETH_COUNT,
  RECEIPT_WIDTH,
  STATIC_BOTTOM_JAGGED_PATH,
} from "../lib/receipt-geometry";
import type {
  HeaderIconId,
  PrintedSnapshot,
  StampMark,
  TearSignature,
} from "../types";

interface ReceiptSheetProps {
  snapshot: PrintedSnapshot;
  isTorn: boolean;
  isLowPaper?: boolean;
  feedSlack?: number;
  tearSignature?: TearSignature;
  /** Number of printed steps visible (omit to show everything immediately) */
  visibleSteps?: number;
  /** Enables warm-charcoal heat bloom on newly revealed lines while printing */
  animateHeat?: boolean;
  /** Shows inner top crease shadow when still attached inside printer slot */
  showTopCrease?: boolean;
  /** Stamps placed on this receipt (defaults to snapshot.stamps) */
  stamps?: StampMark[];
  className?: string;
}

function HeaderGlyph({ icon, color }: { icon: HeaderIconId; color: string }) {
  if (icon === "none") return null;

  return (
    <div className="mb-1.5 flex justify-center" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        width="26"
        height="26"
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon === "coffee" && (
          <>
            <path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9Z" />
            <path d="M16 10h2a2 2 0 0 1 0 4h-2" />
            <path d="M8 5c0 1-1 1.5-1 2.5" />
            <path d="M12 4.5c0 1-1 1.5-1 2.5" />
            <path d="M4 21h14" />
          </>
        )}
        {icon === "skull" && (
          <>
            <path d="M12 3a7 7 0 0 0-7 7c0 2.5 1.2 4.4 2.8 5.4V18h8.4v-2.6C17.8 14.4 19 12.5 19 10a7 7 0 0 0-7-7Z" />
            <circle cx="9.2" cy="10.5" r="1.5" fill={color} stroke="none" />
            <circle cx="14.8" cy="10.5" r="1.5" fill={color} stroke="none" />
            <path d="M10.5 18v2.2M13.5 18v2.2" />
          </>
        )}
        {icon === "heart" && (
          <path
            d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z"
            fill={color}
            fillOpacity="0.14"
          />
        )}
        {icon === "star" && (
          <path
            d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z"
            fill={color}
            fillOpacity="0.14"
          />
        )}
        {icon === "lightning" && (
          <path
            d="M13 2 4.5 13H11l-1 9 9.5-11H13l0-9Z"
            fill={color}
            fillOpacity="0.16"
          />
        )}
      </svg>
    </div>
  );
}

function StampOverlay({
  stamp,
  isDarkPaper,
}: {
  stamp: StampMark;
  isDarkPaper: boolean;
}) {
  const filterId = useId().replace(/:/g, "");
  const color = getStampColor(stamp.id, isDarkPaper);
  const label = stamp.id;
  const width = label.length > 7 ? 168 : 138;

  return (
    <div
      className="tp-stamp-press pointer-events-none absolute z-30 select-none"
      style={
        {
          left: `${stamp.xPercent}%`,
          top: `${stamp.yPercent}%`,
          "--stamp-rot": `${stamp.rotation.toFixed(1)}deg`,
        } as React.CSSProperties
      }
      aria-label={`Ink stamp: ${label}`}
    >
      <svg
        viewBox={`0 0 ${width} 56`}
        width={width}
        height={56}
        className="block overflow-visible"
        style={{ mixBlendMode: isDarkPaper ? "screen" : "multiply" }}
      >
        <defs>
          <filter
            id={`ink-bleed-${filterId}`}
            x="-8%"
            y="-12%"
            width="116%"
            height="124%"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.14"
              numOctaves="2"
              seed={stamp.seed % 997}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="2.2"
              xChannelSelector="R"
              yChannelSelector="G"
              result="rough"
            />
            <feGaussianBlur in="rough" stdDeviation="0.28" />
          </filter>
        </defs>
        <g filter={`url(#ink-bleed-${filterId})`}>
          <rect
            x="4"
            y="4"
            width={width - 8}
            height="48"
            rx="5"
            fill="none"
            stroke={color}
            strokeWidth="3.6"
          />
          <rect
            x="9"
            y="9"
            width={width - 18}
            height="38"
            rx="2.5"
            fill="none"
            stroke={color}
            strokeWidth="1.2"
            strokeDasharray="6 2.2 14 1.6"
          />
          <text
            x={width / 2}
            y="34"
            textAnchor="middle"
            fill={color}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontSize={label.length > 7 ? "18" : "22"}
            fontWeight="900"
            letterSpacing="2.4"
          >
            {label}
          </text>
        </g>
      </svg>
    </div>
  );
}

function QrCodeSvg({
  value,
  fgColor,
  bgColor,
}: {
  value: string;
  fgColor: string;
  bgColor: string;
}) {
  const matrix = useMemo(() => {
    try {
      const qr = QRCode.create(value || "TP-80 Thermal Receipt", {
        errorCorrectionLevel: "M",
      });
      return {
        size: qr.modules.size,
        data: qr.modules.data,
      };
    } catch {
      return null;
    }
  }, [value]);

  if (!matrix) return null;

  const quiet = 2;
  const total = matrix.size + quiet * 2;
  const rects: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < matrix.size; y++) {
    for (let x = 0; x < matrix.size; x++) {
      if (matrix.data[y * matrix.size + x]) {
        rects.push({ x: x + quiet, y: y + quiet });
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${total} ${total}`}
      className="h-[108px] w-[108px] rounded-[2px]"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Scannable QR code for ${value}`}
    >
      <rect x={0} y={0} width={total} height={total} fill={bgColor} />
      {rects.map((cell, i) => (
        <rect
          key={i}
          x={cell.x}
          y={cell.y}
          width={1}
          height={1}
          fill={fgColor}
        />
      ))}
    </svg>
  );
}

const DEFAULT_DEFECTS = {
  banding: false,
  creases: false,
  coffeeStain: false,
  deadNozzle: false,
};

const DEFAULT_TOTALS_CONFIG = {
  currency: "none" as const,
  taxEnabled: false,
  taxLabel: "GST 18%",
  taxPercent: 18,
  discountEnabled: false,
  discountLabel: "Discount",
  discountAmount: 0,
};

export const ReceiptSheet = forwardRef<HTMLDivElement, ReceiptSheetProps>(
  function ReceiptSheet(
    {
      snapshot,
      isTorn,
      isLowPaper = false,
      feedSlack = 0,
      tearSignature = DEFAULT_TEAR_SIGNATURE,
      visibleSteps,
      animateHeat = false,
      showTopCrease = false,
      stamps,
      className = "",
    },
    ref,
  ) {
    const grainFilterId = useId().replace(/:/g, "");
    const coffeeFilterId = useId().replace(/:/g, "");
    const stock = getPaperStock(snapshot.config.paperStock);
    const defects = snapshot.config.defects ?? DEFAULT_DEFECTS;
    const meta = snapshot.config.metadata;
    const totalsConfig = snapshot.config.totals ?? DEFAULT_TOTALS_CONFIG;
    const activeStamps = stamps ?? snapshot.stamps ?? [];

    const parsedLines = useMemo(
      () =>
        snapshot.config.items
          .filter(
            (item) =>
              item.label.trim().length > 0 || item.value.trim().length > 0,
          )
          .map(parseItemLine),
      [snapshot.config.items],
    );

    const computedTotals = useMemo(
      () => computeTotals(snapshot.config.items, totalsConfig),
      [snapshot.config.items, totalsConfig],
    );

    const footerLines = useMemo(
      () =>
        snapshot.config.footer
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      [snapshot.config.footer],
    );

    const barcodeData = useMemo(
      () => buildBarcodeBars(snapshot.barcodeValue),
      [snapshot.barcodeValue],
    );

    const topJaggedPath = useMemo(
      () =>
        buildSeededTopJaggedPath(
          RECEIPT_WIDTH,
          RECEIPT_TEETH_COUNT,
          JAGGED_EDGE_HEIGHT,
          tearSignature,
        ),
      [tearSignature],
    );

    const revealAll = visibleSteps === undefined;
    const stepCount = visibleSteps ?? Number.POSITIVE_INFINITY;

    const footerCodeMode = snapshot.config.footerCodeMode ?? "barcode";
    const qrPayload =
      snapshot.config.qrText?.trim() ||
      snapshot.shareUrl ||
      `${snapshot.config.title || "RECEIPT"} #${snapshot.receiptNumber}`;
    const hasPhoto = Boolean(snapshot.config.photo?.ditheredDataUrl);

    const showHeader = revealAll || stepCount >= 1;
    const showMeta = revealAll || stepCount >= 2;
    const showItemsCount = revealAll
      ? parsedLines.length
      : Math.max(0, stepCount - 2);
    const photoStepIndex = 2 + Math.max(1, parsedLines.length) + 1;
    const showPhoto = hasPhoto && (revealAll || stepCount >= photoStepIndex);
    const totalsStepIndex = photoStepIndex + (hasPhoto ? 1 : 0);
    const showTotals = revealAll || stepCount >= totalsStepIndex;
    const footerStepIndex = totalsStepIndex + (computedTotals.hasTotals ? 1 : 0);
    const showFooter =
      footerLines.length > 0 && (revealAll || stepCount >= footerStepIndex);
    const barcodeStepIndex =
      footerStepIndex + (footerLines.length > 0 ? 1 : 0);
    const showBarcode =
      snapshot.config.showBarcode &&
      (revealAll || stepCount >= barcodeStepIndex);

    const displayTimestamp =
      meta?.timestampMode === "custom" && meta.customTimestamp.trim()
        ? meta.customTimestamp.trim()
        : snapshot.printedAt;

    const itemLineCount = parsedLines.filter(
      (l) => l.kind === "item" || l.kind === "emphasis",
    ).length;

    return (
      <div ref={ref} className={`relative w-full ${className}`}>
        {/* Seeded jagged top edge (visible once torn) */}
        <svg
          viewBox={`0 0 ${RECEIPT_WIDTH} ${JAGGED_EDGE_HEIGHT + 1}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className={`block h-[8px] w-full ${isTorn ? "opacity-100" : "opacity-0"}`}
        >
          <path d={topJaggedPath} fill={stock.topEdge} />
        </svg>

        {/* Thermal paper stock body */}
        <div
          className="relative overflow-hidden px-6 pt-5 pb-6 font-mono"
          style={{
            background: `linear-gradient(to bottom, ${stock.bgFrom}, ${stock.bgVia}, ${stock.bgTo})`,
            color: stock.ink,
          }}
        >
          {/* Self-contained SVG turbulence grain */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
            style={{ opacity: stock.grainOpacity }}
          >
            <defs>
              <filter id={`grain-${grainFilterId}`}>
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.82"
                  numOctaves="3"
                  stitchTiles="stitch"
                />
                <feColorMatrix type="saturate" values="0" />
              </filter>
            </defs>
            <rect
              width="100%"
              height="100%"
              filter={`url(#grain-${grainFilterId})`}
            />
          </svg>

          {/* Defect: subtle horizontal ink banding */}
          {defects.banding && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[15]"
              style={{
                background: stock.isDark
                  ? "repeating-linear-gradient(to bottom, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0.28) 1px, transparent 1px, transparent 6px)"
                  : "repeating-linear-gradient(to bottom, rgba(255,255,255,0.42) 0px, rgba(255,255,255,0.42) 1.5px, transparent 1.5px, transparent 7px)",
                opacity: 0.65,
              }}
            />
          )}

          {/* Defect: faint paper crease / fold lines */}
          {defects.creases && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[16]">
              {/* Primary horizontal fold */}
              <div
                className="absolute inset-x-0 top-[44%] h-[3px]"
                style={{
                  background: stock.isDark
                    ? "linear-gradient(to bottom, rgba(255,255,255,0.09), rgba(0,0,0,0.38), rgba(255,255,255,0.04))"
                    : "linear-gradient(to bottom, rgba(0,0,0,0.09), rgba(255,255,255,0.55), rgba(0,0,0,0.04))",
                }}
              />
              {/* Subtle diagonal lower crease */}
              <div
                className="absolute -left-8 top-[74%] h-[2px] w-[130%] -rotate-[6deg]"
                style={{
                  background: stock.isDark
                    ? "linear-gradient(to bottom, rgba(255,255,255,0.06), rgba(0,0,0,0.26))"
                    : "linear-gradient(to bottom, rgba(0,0,0,0.06), rgba(255,255,255,0.42))",
                }}
              />
            </div>
          )}

          {/* Defect: organic SVG coffee ring stain overlay */}
          {defects.coffeeStain && (
            <svg
              aria-hidden="true"
              viewBox="0 0 140 140"
              className="pointer-events-none absolute -right-7 top-[16%] z-[14] h-36 w-36"
              style={{
                opacity: stock.isDark ? 0.16 : 0.28,
                mixBlendMode: stock.isDark ? "screen" : "multiply",
              }}
            >
              <defs>
                <filter id={`coffee-${coffeeFilterId}`}>
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.06"
                    numOctaves="3"
                    result="n"
                  />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale="5.5" />
                </filter>
              </defs>
              <g filter={`url(#coffee-${coffeeFilterId})`}>
                <circle
                  cx="70"
                  cy="70"
                  r="48"
                  fill={stock.isDark ? "#b88a5a" : "#9c622e"}
                  fillOpacity="0.14"
                  stroke={stock.isDark ? "#c49464" : "#7c471b"}
                  strokeWidth="5.5"
                  strokeOpacity="0.72"
                />
                <circle
                  cx="73"
                  cy="68"
                  r="44"
                  fill="none"
                  stroke={stock.isDark ? "#b88a5a" : "#6b3b14"}
                  strokeWidth="2.2"
                  strokeOpacity="0.55"
                />
                <circle cx="34" cy="34" r="3" fill="#7c471b" fillOpacity="0.45" />
                <circle cx="110" cy="106" r="2.2" fill="#7c471b" fillOpacity="0.4" />
              </g>
            </svg>
          )}

          {/* Defect: 1px vertical clogged printhead missing-ink streak */}
          {defects.deadNozzle && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[63%] z-[22] w-[1.5px]"
              style={{
                background: stock.bgVia,
                opacity: 0.96,
              }}
            />
          )}

          {/* Subtle authentic red diagonal "LOW PAPER" stripe on final roll ticket */}
          {isLowPaper && (
            <div
              aria-label="Low paper warning stripe"
              className="pointer-events-none absolute inset-y-0 right-2.5 z-[5] w-3.5 opacity-80"
              style={{
                background:
                  "repeating-linear-gradient(-45deg, rgba(196,42,42,0.72), rgba(196,42,42,0.72) 4px, rgba(247,244,236,0.08) 4px, rgba(247,244,236,0.08) 8px)",
              }}
            />
          )}

          {/* Soft inner top crease shadow when attached inside the printer slot */}
          {showTopCrease && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-[18] h-5 bg-gradient-to-b from-black/16 to-transparent"
            />
          )}

          {/* Rubber ink stamp marks */}
          {activeStamps.map((stamp) => (
            <StampOverlay
              key={stamp.uid}
              stamp={stamp}
              isDarkPaper={stock.isDark}
            />
          ))}

          {/* Thermal ink content */}
          <div className="relative z-10 text-[11px] leading-[1.45]">
            {/* Header title + monochrome SVG icon */}
            <div
              className={`text-center ${
                showHeader
                  ? animateHeat
                    ? "tp-heat-line"
                    : "opacity-100"
                  : "opacity-0"
              }`}
            >
              <HeaderGlyph
                icon={snapshot.config.headerIcon ?? "none"}
                color={stock.inkStrong}
              />
              <div
                className="text-[10px] tracking-[0.3em]"
                style={{ color: stock.inkMuted }}
              >
                * * * * *
              </div>
              <h2
                className="mt-1.5 break-words text-[17px] font-bold uppercase leading-tight tracking-[0.06em]"
                style={{ color: stock.inkStrong }}
              >
                {snapshot.config.title.trim() || "UNTITLED RECEIPT"}
              </h2>
              {snapshot.config.subtitle.trim() && (
                <p
                  className="mt-1 break-words text-[10px] uppercase tracking-[0.14em]"
                  style={{ color: stock.inkMuted }}
                >
                  {snapshot.config.subtitle.trim()}
                </p>
              )}
            </div>

            {/* Metadata row */}
            <div
              className={`mt-3 border-y border-dashed py-2 text-[9.5px] ${
                showMeta
                  ? animateHeat
                    ? "tp-heat-line"
                    : "opacity-100"
                  : "opacity-0"
              }`}
              style={{ borderColor: stock.rule, color: stock.inkMuted }}
            >
              <div className="flex items-center justify-between tabular-nums">
                <span>
                  SEQ #{meta?.seqNumber || snapshot.receiptNumber}
                </span>
                <span>{displayTimestamp}</span>
              </div>
              {(meta?.cashier || meta?.terminalId || meta?.authCode) && (
                <div className="mt-0.5 flex items-center justify-between gap-2 text-[9px] tabular-nums">
                  <span>
                    CSH: {meta?.cashier || "—"} · {meta?.terminalId || "—"}
                  </span>
                  <span>AUTH: {meta?.authCode || "—"}</span>
                </div>
              )}
              {isLowPaper && (
                <div className="mt-1 text-center text-[9px] font-semibold tracking-[0.2em] text-[#b42c2c]">
                  — END OF ROLL // LOW PAPER —
                </div>
              )}
            </div>

            {/* Smart formatted body lines */}
            <div className="mt-3 space-y-1.5">
              {parsedLines.length > 0 ? (
                parsedLines.map((line, idx) => {
                  const visible = idx < showItemsCount;
                  const animClass = visible
                    ? animateHeat
                      ? "tp-heat-line"
                      : "opacity-100"
                    : "opacity-0";

                  if (line.kind === "dotted-rule") {
                    return (
                      <div
                        key={line.id}
                        className={`my-2 border-t border-dotted ${animClass}`}
                        style={{ borderColor: stock.rule }}
                      />
                    );
                  }

                  if (line.kind === "double-rule") {
                    return (
                      <div
                        key={line.id}
                        className={`my-2 h-[4px] border-y ${animClass}`}
                        style={{ borderColor: stock.inkMuted }}
                      />
                    );
                  }

                  if (line.kind === "note") {
                    return (
                      <p
                        key={line.id}
                        className={`pl-3 text-[9.5px] italic leading-snug ${animClass}`}
                        style={{ color: stock.inkMuted }}
                      >
                        ↳ {line.text}
                      </p>
                    );
                  }

                  if (line.kind === "emphasis") {
                    return (
                      <div
                        key={line.id}
                        className={`flex items-baseline justify-between gap-3 py-0.5 text-[12px] font-bold tracking-[0.02em] ${animClass}`}
                        style={{ color: stock.inkStrong }}
                      >
                        <span className="min-w-0 flex-1 break-words uppercase">
                          {line.text}
                        </span>
                        {line.value && (
                          <span className="shrink-0 text-right tabular-nums">
                            {line.value}
                          </span>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={line.id}
                      className={`flex items-baseline justify-between gap-3 ${animClass}`}
                    >
                      <span className="min-w-0 flex-1 break-words">
                        {line.label}
                      </span>
                      {line.value && (
                        <span
                          className="shrink-0 text-right font-medium tabular-nums"
                          style={{ color: stock.inkStrong }}
                        >
                          {line.value}
                        </span>
                      )}
                    </div>
                  );
                })
              ) : (
                <div
                  className={`text-center text-[10px] italic ${
                    showItemsCount >= 1
                      ? animateHeat
                        ? "tp-heat-line"
                        : "opacity-100"
                      : "opacity-0"
                  }`}
                  style={{ color: stock.inkMuted }}
                >
                  (No items printed)
                </div>
              )}
            </div>

            {/* Optional 1-bit Floyd-Steinberg dithered thermal photo */}
            {snapshot.config.photo?.ditheredDataUrl && (
              <div
                className={`mt-3 flex flex-col items-center ${
                  showPhoto
                    ? animateHeat
                      ? "tp-heat-line"
                      : "opacity-100"
                    : "opacity-0"
                }`}
              >
                <div
                  className="w-full overflow-hidden border border-dashed p-1.5"
                  style={{ borderColor: stock.ruleSubtle }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={snapshot.config.photo.ditheredDataUrl}
                    alt={snapshot.config.photo.name || "Dithered thermal image"}
                    className="mx-auto block h-auto w-full object-contain"
                    style={{
                      imageRendering: "pixelated",
                      filter: stock.isDark
                        ? "invert(1) opacity(0.92)"
                        : "none",
                      mixBlendMode: stock.isDark ? "screen" : "multiply",
                    }}
                  />
                </div>
              </div>
            )}

            {/* Auto-totals section when numeric values exist & currency != None */}
            <div
              className={`mt-3.5 border-t border-dashed pt-2.5 text-[10px] ${
                showTotals
                  ? animateHeat
                    ? "tp-heat-line"
                    : "opacity-100"
                  : "opacity-0"
              }`}
              style={{ borderColor: stock.rule, color: stock.inkMuted }}
            >
              {computedTotals.hasTotals ? (
                <div className="space-y-1 tabular-nums">
                  <div className="flex items-center justify-between">
                    <span>SUBTOTAL</span>
                    <span style={{ color: stock.ink }}>
                      {formatMoney(computedTotals.subtotal, totalsConfig.currency)}
                    </span>
                  </div>

                  {totalsConfig.discountEnabled &&
                    computedTotals.discountAmount > 0 && (
                      <div className="flex items-center justify-between">
                        <span>
                          {(totalsConfig.discountLabel || "DISCOUNT").toUpperCase()}
                        </span>
                        <span style={{ color: stock.ink }}>
                          -{formatMoney(computedTotals.discountAmount, totalsConfig.currency)}
                        </span>
                      </div>
                    )}

                  {totalsConfig.taxEnabled && totalsConfig.taxPercent > 0 && (
                    <div className="flex items-center justify-between">
                      <span>
                        {(totalsConfig.taxLabel || `TAX ${totalsConfig.taxPercent}%`).toUpperCase()}
                      </span>
                      <span style={{ color: stock.ink }}>
                        {formatMoney(computedTotals.taxAmount, totalsConfig.currency)}
                      </span>
                    </div>
                  )}

                  <div
                    className="mt-1.5 flex items-baseline justify-between border-y border-double py-1.5 text-[13px] font-bold"
                    style={{
                      borderColor: stock.inkMuted,
                      color: stock.inkStrong,
                    }}
                  >
                    <span>TOTAL</span>
                    <span>
                      {formatMoney(computedTotals.total, totalsConfig.currency)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between tabular-nums">
                  <span>ITEMS PRINTED</span>
                  <span
                    className="font-semibold"
                    style={{ color: stock.inkStrong }}
                  >
                    {String(itemLineCount).padStart(2, "0")}
                  </span>
                </div>
              )}
            </div>

            {/* Footer text */}
            {footerLines.length > 0 && (
              <div
                className={`mt-3 border-t border-dashed pt-3 text-center text-[10.5px] leading-relaxed ${
                  showFooter
                    ? animateHeat
                      ? "tp-heat-line"
                      : "opacity-100"
                    : "opacity-0"
                }`}
                style={{ borderColor: stock.ruleSubtle, color: stock.inkMuted }}
              >
                {footerLines.map((line, i) => (
                  <p key={i} className="break-words">
                    {line}
                  </p>
                ))}
              </div>
            )}

            {/* Procedural SVG barcode OR scannable QR code */}
            {snapshot.config.showBarcode && (
              <div
                className={`mt-4 flex flex-col items-center ${
                  showBarcode
                    ? animateHeat
                      ? "tp-heat-line"
                      : "opacity-100"
                    : "opacity-0"
                }`}
              >
                {footerCodeMode === "qr" ? (
                  <>
                    <QrCodeSvg
                      value={qrPayload}
                      fgColor={stock.isDark ? "#111113" : stock.inkStrong}
                      bgColor="#f7f4ec"
                    />
                    <p
                      className="mt-1.5 max-w-[200px] truncate text-center text-[8.5px] uppercase tracking-[0.16em]"
                      style={{ color: stock.inkMuted }}
                    >
                      {snapshot.config.qrText?.trim()
                        ? "SCAN FOR LINK / NOTE"
                        : "SCAN TO REPRINT"}
                    </p>
                  </>
                ) : (
                  <>
                    <svg
                      viewBox={`0 0 ${barcodeData.totalWidth.toFixed(1)} 42`}
                      preserveAspectRatio="xMidYMid meet"
                      className="h-[42px] w-full max-w-[230px]"
                      role="img"
                      aria-label={`Receipt barcode ${snapshot.barcodeValue}`}
                    >
                      {barcodeData.bars.map((bar, index) => (
                        <rect
                          key={index}
                          x={bar.x}
                          y={0}
                          width={bar.w}
                          height={40}
                          fill={stock.inkStrong}
                        />
                      ))}
                    </svg>
                    <p
                      className="mt-1 text-[9.5px] tracking-[0.26em] tabular-nums"
                      style={{ color: stock.inkMuted }}
                    >
                      {snapshot.barcodeValue.slice(0, 4)}{" "}
                      {snapshot.barcodeValue.slice(4, 8)}{" "}
                      {snapshot.barcodeValue.slice(8, 12)}
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Extra blank paper slack added by physical FEED button */}
            {feedSlack > 0 && (
              <div
                aria-hidden="true"
                className="transition-[height] duration-150"
                style={{ height: `${feedSlack}px` }}
              />
            )}
          </div>

          {/* Faint bottom paper fade for roll realism */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-6"
            style={{
              background: stock.isDark
                ? "linear-gradient(to top, rgba(0,0,0,0.32), transparent)"
                : "linear-gradient(to top, rgba(0,0,0,0.04), transparent)",
            }}
          />
        </div>

        {/* Jagged bottom edge */}
        <svg
          viewBox={`0 0 ${RECEIPT_WIDTH} 7`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block h-[7px] w-full"
        >
          <path d={STATIC_BOTTOM_JAGGED_PATH} fill={stock.bottomEdge} />
        </svg>
      </div>
    );
  },
);
