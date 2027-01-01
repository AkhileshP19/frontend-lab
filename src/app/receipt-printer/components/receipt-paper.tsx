"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Frame,
  GripVertical,
  Loader2,
  Scissors,
} from "lucide-react";
import type { DeskTheme } from "../lib/desk-themes";
import {
  copyReceiptPngToClipboard,
  exportFlatPng,
  exportStudioCardPng,
} from "../lib/export-image";
import {
  computeTotals,
  getPaperStock,
  STAMP_PRESETS,
} from "../lib/formatting";
import { STATIC_BOTTOM_JAGGED_PATH, RECEIPT_WIDTH } from "../lib/receipt-geometry";
import {
  playPaperTear,
  playPrinterReady,
  playPrintTick,
  playStampThump,
  playTearTick,
} from "../lib/sound";
import type {
  PrintedSnapshot,
  PrinterStatus,
  StampId,
  StampMark,
  TearSignature,
} from "../types";
import { ReceiptSheet } from "./receipt-sheet";

interface ReceiptPaperProps {
  snapshot: PrintedSnapshot | null;
  status: PrinterStatus;
  isPowered: boolean;
  isLowPaper: boolean;
  feedSlack: number;
  soundEnabled: boolean;
  deskTheme: DeskTheme;
  stamps: StampMark[];
  onAddStamp: (stamp: StampMark) => void;
  onClearStamps: () => void;
  onPrintComplete: () => void;
  onLineStep?: (stepIndex: number) => void;
  onTear: (signature: TearSignature) => void;
  onTearProgressChange?: (progress: number) => void;
  onToast?: (message: string) => void;
}

const TEAR_DIAGONAL_SPAN = 112;
const TEAR_VERTICAL_SPAN = 104;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ReceiptPaper({
  snapshot,
  status,
  isPowered,
  isLowPaper,
  feedSlack,
  soundEnabled,
  deskTheme,
  stamps,
  onAddStamp,
  onClearStamps,
  onPrintComplete,
  onLineStep,
  onTear,
  onTearProgressChange,
  onToast,
}: ReceiptPaperProps) {
  const captureRef = useRef<HTMLDivElement | null>(null);
  const draggableRef = useRef<HTMLDivElement | null>(null);
  const splitSlitRef = useRef<HTMLDivElement | null>(null);
  const splitGlowRef = useRef<HTMLDivElement | null>(null);
  const splitVertexRef = useRef<HTMLDivElement | null>(null);
  const fleckLayerRef = useRef<HTMLDivElement | null>(null);
  const meterBarRef = useRef<HTMLDivElement | null>(null);
  const hintLabelRef = useRef<HTMLSpanElement | null>(null);

  const rafRef = useRef<number | null>(null);
  const lastFleckSplitRef = useRef(0);
  const soundEnabledRef = useRef(soundEnabled);
  const onLineStepRef = useRef(onLineStep);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    dx: number;
    dy: number;
    rotate: number;
    split: number;
    direction: "left" | "right" | "center";
  } | null>(null);

  const [visibleSteps, setVisibleSteps] = useState(0);
  const [isDraggingUI, setIsDraggingUI] = useState(false);
  const [exportBusy, setExportBusy] = useState<
    "png" | "card" | "copy" | null
  >(null);
  const [exportDone, setExportDone] = useState<
    "png" | "card" | "copy" | null
  >(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onLineStepRef.current = onLineStep;
  }, [onLineStep]);

  const lines = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.config.items.filter(
      (item) => item.label.trim().length > 0 || item.value.trim().length > 0,
    );
  }, [snapshot]);

  const footerLines = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.config.footer
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }, [snapshot]);

  const totalSteps = useMemo(() => {
    if (!snapshot) return 0;
    const itemCount = Math.max(1, lines.length);
    const hasPhoto = Boolean(snapshot.config.photo?.ditheredDataUrl);
    const hasTotals = computeTotals(
      snapshot.config.items,
      snapshot.config.totals,
    ).hasTotals;
    const footerCount = footerLines.length > 0 ? 1 : 0;
    const barcodeCount = snapshot.config.showBarcode ? 1 : 0;
    return (
      2 +
      itemCount +
      (hasPhoto ? 1 : 0) +
      (hasTotals ? 1 : 0) +
      footerCount +
      barcodeCount +
      1
    );
  }, [snapshot, lines.length, footerLines.length]);

  // Stepped line-by-line feed animation
  useEffect(() => {
    if (!snapshot || status !== "printing") return;

    let step = 0;
    let cancelled = false;
    let timerId: number | undefined;

    const advance = () => {
      if (cancelled) return;
      step += 1;
      setVisibleSteps(step);
      playPrintTick(step, soundEnabledRef.current);
      onLineStepRef.current?.(step);

      if (step >= totalSteps) {
        timerId = window.setTimeout(() => {
          if (cancelled) return;
          playPrinterReady(soundEnabledRef.current);
          onPrintComplete();
        }, 160);
        return;
      }

      const delay = 98 + Math.floor(Math.random() * 28);
      timerId = window.setTimeout(advance, delay);
    };

    timerId = window.setTimeout(advance, 120);

    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [snapshot, status, totalSteps, onPrintComplete]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      onTearProgressChange?.(0);
    };
  }, [onTearProgressChange]);

  const spawnFiberFlecks = useCallback(
    (splitRatio: number, direction: "left" | "right" | "center") => {
      if (prefersReducedMotion()) return;
      const layer = fleckLayerRef.current;
      if (!layer) return;

      const xPercent =
        direction === "left"
          ? Math.max(2, Math.min(98, (1 - splitRatio) * 100))
          : direction === "right"
            ? Math.max(2, Math.min(98, splitRatio * 100))
            : Math.max(5, Math.min(95, 50 + (Math.random() - 0.5) * splitRatio * 90));

      const count = 2 + (Math.random() > 0.55 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const fleck = document.createElement("span");
        fleck.className = "tp-fleck";
        const sizeW = 2 + Math.random() * 3.5;
        const sizeH = 1.5 + Math.random() * 2.5;
        const dx = (Math.random() - 0.5) * 26;
        const dy = 10 + Math.random() * 22;
        const rot = (Math.random() - 0.5) * 240;

        fleck.style.left = `${xPercent}%`;
        fleck.style.width = `${sizeW.toFixed(1)}px`;
        fleck.style.height = `${sizeH.toFixed(1)}px`;
        fleck.style.setProperty("--fleck-dx", `${dx.toFixed(1)}px`);
        fleck.style.setProperty("--fleck-dy", `${dy.toFixed(1)}px`);
        fleck.style.setProperty("--fleck-rot", `${rot.toFixed(0)}deg`);
        fleck.style.borderRadius = `${Math.random() > 0.5 ? "1px" : "0px"}`;

        fleck.addEventListener("animationend", () => fleck.remove(), {
          once: true,
        });
        layer.appendChild(fleck);
        window.setTimeout(() => {
          if (fleck.parentNode) fleck.remove();
        }, 520);
      }
    },
    [],
  );

  // Direct ref/rAF DOM updater — zero React re-renders during drag
  const flushDragVisuals = useCallback(() => {
    rafRef.current = null;
    const state = dragRef.current;
    const body = draggableRef.current;
    const slit = splitSlitRef.current;
    const glow = splitGlowRef.current;
    const vertex = splitVertexRef.current;
    const meter = meterBarRef.current;
    const hint = hintLabelRef.current;

    if (!state || !body) return;

    const { dx, dy, rotate, split, direction } = state;

    body.style.transition = "none";
    body.style.transformOrigin =
      direction === "right"
        ? "top right"
        : direction === "left"
          ? "top left"
          : "top center";
    body.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${rotate.toFixed(2)}deg)`;

    const pct = Math.max(0, Math.min(100, split * 100));

    if (slit) {
      slit.style.opacity = split > 0.02 ? "1" : "0";
      slit.style.width = `${pct.toFixed(1)}%`;
      if (direction === "left") {
        slit.style.left = "auto";
        slit.style.right = "0";
        slit.style.transform = "none";
      } else if (direction === "right") {
        slit.style.left = "0";
        slit.style.right = "auto";
        slit.style.transform = "none";
      } else {
        slit.style.left = "50%";
        slit.style.right = "auto";
        slit.style.transform = "translateX(-50%)";
      }
    }

    if (glow) {
      glow.style.opacity = split > 0.02 ? String(Math.min(1, 0.25 + split * 0.9)) : "0";
    }

    if (vertex) {
      if (split > 0.04 && split < 0.98) {
        vertex.style.opacity = "1";
        const vx =
          direction === "left"
            ? 100 - pct
            : direction === "right"
              ? pct
              : 50 + (dx > 0 ? pct * 0.5 : -pct * 0.5);
        vertex.style.left = `${Math.max(0, Math.min(100, vx)).toFixed(1)}%`;
      } else {
        vertex.style.opacity = "0";
      }
    }

    if (meter) {
      meter.style.width = `${Math.round(pct)}%`;
    }

    if (hint) {
      if (split > 0.78) {
        hint.textContent = "Keep going — finishing the rip...";
      } else if (split > 0.22) {
        hint.textContent =
          direction === "center"
            ? "Tension rising — pull diagonally to peel"
            : `Peeling ${Math.round(pct)}% across teeth...`;
      } else {
        hint.textContent = "Drag down or diagonally across the teeth";
      }
    }

    onTearProgressChange?.(split);
  }, [onTearProgressChange]);

  const resetDragVisuals = useCallback(() => {
    const body = draggableRef.current;
    const slit = splitSlitRef.current;
    const glow = splitGlowRef.current;
    const vertex = splitVertexRef.current;
    const meter = meterBarRef.current;
    const hint = hintLabelRef.current;

    if (body) {
      body.style.transition = prefersReducedMotion()
        ? "none"
        : "transform 340ms cubic-bezier(0.22, 1.28, 0.36, 1)";
      body.style.transformOrigin = "top center";
      body.style.transform = "translate3d(0px, 0px, 0px) rotate(0deg)";
    }
    if (slit) {
      slit.style.opacity = "0";
      slit.style.width = "0%";
    }
    if (glow) glow.style.opacity = "0";
    if (vertex) vertex.style.opacity = "0";
    if (meter) meter.style.width = "0%";
    if (hint) hint.textContent = "Drag down or diagonally across the teeth";
    lastFleckSplitRef.current = 0;
    onTearProgressChange?.(0);
  }, [onTearProgressChange]);

  const completeTear = useCallback(
    (signature: TearSignature) => {
      if (status !== "printed") return;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      dragRef.current = null;
      setIsDraggingUI(false);
      onTearProgressChange?.(0);
      playPaperTear(soundEnabledRef.current, signature.direction, signature.speed);
      onTear(signature);
    },
    [status, onTear, onTearProgressChange],
  );

  const triggerKeyboardTear = useCallback(() => {
    completeTear({
      angle: 0,
      speed: 0.22,
      direction: "center",
      seed: Math.floor(Math.random() * 1_000_000) + 17,
    });
  }, [completeTear]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (status !== "printed") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    lastFleckSplitRef.current = 0;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      dx: 0,
      dy: 0,
      rotate: 0,
      split: 0,
      direction: "center",
    };
    setIsDraggingUI(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state || state.pointerId !== e.pointerId || status !== "printed") {
      return;
    }

    const rawDx = e.clientX - state.startX;
    const rawDy = e.clientY - state.startY;
    const absX = Math.abs(rawDx);
    const posY = Math.max(0, rawDy);

    // Determine peeling direction:
    // Pull right/down-right peels left -> right (pivot near right edge).
    // Pull left/down-left peels right -> left (pivot near left edge).
    const isDiagonal = absX > 18 && posY > 8;
    const direction: "left" | "right" | "center" = isDiagonal
      ? rawDx > 0
        ? "right"
        : "left"
      : absX > 36
        ? rawDx > 0
          ? "right"
          : "left"
        : "center";

    // Real-time progressive perforation split ratio (0 -> 1)
    let split: number;
    let displayDx: number;
    let displayDy: number;
    let rotate: number;

    if (direction === "center") {
      // Straight down: subtle elastic resistance holding evenly across teeth
      const resistance = 1 - Math.min(0.45, posY / 260);
      displayDx = rawDx * 0.65;
      displayDy = rawDy > 0 ? Math.min(92, posY * resistance) : rawDy * 0.14;
      rotate = Math.max(-6, Math.min(6, displayDx * 0.08));
      split = Math.min(1, posY / TEAR_VERTICAL_SPAN);
    } else {
      // Diagonal peel: smooth effortless unzipping across the serrated bar
      const combined = Math.hypot(absX * 0.92, posY * 1.05);
      split = Math.min(1, combined / TEAR_DIAGONAL_SPAN);
      displayDx = Math.max(-145, Math.min(145, rawDx * (0.78 + split * 0.22)));
      displayDy =
        rawDy > 0
          ? Math.min(120, posY * (0.58 + split * 0.32))
          : Math.max(-12, rawDy * 0.16);
      rotate = Math.max(
        -18,
        Math.min(18, rawDx * 0.092 + (rawDx >= 0 ? 1 : -1) * split * 4.5),
      );
    }

    state.dx = displayDx;
    state.dy = displayDy;
    state.rotate = rotate;
    state.split = split;
    state.direction = direction;

    // Emit stereo-panned micro-rip ticks + transient paper-fiber flecks along the active edge
    if (split - lastFleckSplitRef.current >= 0.085 && split < 0.99) {
      lastFleckSplitRef.current = split;
      spawnFiberFlecks(split, direction);
      const elapsedSoFar = Math.max(20, performance.now() - state.startTime);
      const liveSpeed = Math.min(1, Math.max(0.15, Math.hypot(rawDx, rawDy) / elapsedSoFar / 1.1));
      const pan =
        direction === "right"
          ? -0.75 + split * 1.5
          : direction === "left"
            ? 0.75 - split * 1.5
            : Math.max(-0.5, Math.min(0.5, rawDx / 140));
      playTearTick(split, soundEnabledRef.current, pan, liveSpeed);
    }

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(flushDragVisuals);
    }

    // Complete tear naturally once perforation split reaches 100%
    if (split >= 1) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      const elapsed = Math.max(35, performance.now() - state.startTime);
      const velocityPxPerMs = Math.hypot(rawDx, rawDy) / elapsed;
      const speed = Math.min(1, Math.max(0.12, velocityPxPerMs / 1.15));

      spawnFiberFlecks(0.95, direction);
      completeTear({
        angle: Math.max(-18, Math.min(18, rotate)),
        speed,
        direction,
        seed: Math.floor(Math.random() * 1_000_000) + Math.round(elapsed),
      });
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const elapsed = Math.max(20, performance.now() - state.startTime);
    const speed = Math.min(1, Math.hypot(state.dx, state.dy) / elapsed / 1.1);

    // If user already peeled >90% and flicked off, finish the tear cleanly
    if (state.split >= 0.9) {
      completeTear({
        angle: state.rotate,
        speed: Math.max(0.25, speed),
        direction: state.direction,
        seed: Math.floor(Math.random() * 1_000_000) + Math.round(elapsed),
      });
      return;
    }

    dragRef.current = null;
    setIsDraggingUI(false);
    resetDragVisuals();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (status !== "printed") return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerKeyboardTear();
    }
  };

  const handleDownloadPng = async () => {
    const node = captureRef.current;
    if (!node || !snapshot || exportBusy) return;

    setExportBusy("png");
    setExportError(null);
    setExportDone(null);
    resetDragVisuals();

    try {
      await exportFlatPng(node, snapshot.config.title, snapshot.receiptNumber);
      setExportDone("png");
      onToast?.("Downloaded flat 2× PNG");
      window.setTimeout(() => setExportDone(null), 2200);
    } catch {
      setExportError("Could not export PNG. Try again.");
    } finally {
      setExportBusy(null);
    }
  };

  const handleDownloadStudioCard = async () => {
    const node = captureRef.current;
    if (!node || !snapshot || exportBusy) return;

    setExportBusy("card");
    setExportError(null);
    setExportDone(null);
    resetDragVisuals();

    try {
      await exportStudioCardPng(
        node,
        snapshot.config.title,
        snapshot.receiptNumber,
        deskTheme,
      );
      setExportDone("card");
      onToast?.("Downloaded 2× Studio Card");
      window.setTimeout(() => setExportDone(null), 2200);
    } catch {
      setExportError("Could not export studio card.");
    } finally {
      setExportBusy(null);
    }
  };

  const handleCopyImage = async () => {
    const node = captureRef.current;
    if (!node || !snapshot || exportBusy) return;

    setExportBusy("copy");
    setExportError(null);
    setExportDone(null);
    resetDragVisuals();

    const result = await copyReceiptPngToClipboard(node);
    if (result.ok) {
      setExportDone("copy");
      onToast?.("Copied receipt PNG to clipboard");
      window.setTimeout(() => setExportDone(null), 2200);
    } else {
      onToast?.(result.message);
      setExportError(result.message);
    }
    setExportBusy(null);
  };

  const handleApplyStamp = useCallback(
    (stampId: StampId) => {
      if (!snapshot) return;
      playStampThump(soundEnabledRef.current);
      const count = stamps.length;
      const offsetX = count === 0 ? 50 : 38 + ((count * 19) % 28);
      const offsetY = count === 0 ? 56 : 34 + ((count * 23) % 44);
      const rotation = -14 + Math.random() * 24;
      onAddStamp({
        uid: `stamp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        id: stampId,
        xPercent: offsetX,
        yPercent: offsetY,
        rotation,
        seed: Math.floor(Math.random() * 9999) + 11,
      });
    },
    [snapshot, stamps.length, onAddStamp],
  );

  // Blank thermal slack strip when idle & user pressed interactive FEED button
  if (!snapshot || status === "idle" || status === "torn") {
    if (feedSlack > 0 && status !== "printing") {
      return (
        <div className="flex flex-col items-center">
          <div className="relative w-[310px] max-w-[calc(100vw-3rem)] transition-all duration-150">
            <div
              className="relative"
              style={{
                height: `${Math.min(130, 14 + feedSlack)}px`,
                background: snapshot
                  ? `linear-gradient(to bottom, ${getPaperStock(snapshot.config.paperStock).bgFrom}, ${getPaperStock(snapshot.config.paperStock).bgVia}, ${getPaperStock(snapshot.config.paperStock).bgTo})`
                  : "linear-gradient(to bottom, #e8e3d8, #f6f3ea, #f4f0e6)",
              }}
            >
              {isLowPaper && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-2.5 w-3.5 opacity-80"
                  style={{
                    background:
                      "repeating-linear-gradient(-45deg, rgba(196,42,42,0.72), rgba(196,42,42,0.72) 4px, rgba(247,244,236,0.08) 4px, rgba(247,244,236,0.08) 8px)",
                  }}
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-black/14 to-transparent"
              />
            </div>
            <svg
              viewBox={`0 0 ${RECEIPT_WIDTH} 7`}
              preserveAspectRatio="none"
              aria-hidden="true"
              className="block h-[7px] w-full"
            >
              <path
                d={STATIC_BOTTOM_JAGGED_PATH}
                fill={
                  snapshot
                    ? getPaperStock(snapshot.config.paperStock).bottomEdge
                    : "#f4f0e6"
                }
              />
            </svg>
            {/* Curved bottom shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 inset-x-3 -z-10 flex justify-between"
            >
              <span className="h-3.5 w-[44%] -rotate-2 rounded-full bg-black/18 blur-[6px]" />
              <span className="h-3.5 w-[44%] rotate-2 rounded-full bg-black/18 blur-[6px]" />
            </div>
          </div>
          <p className="mt-4 rounded-full border border-[#d6d2c8] bg-[#faf9f6]/90 px-3.5 py-1 font-mono text-[10px] text-[#6d695f] shadow-sm">
            Blank feed slack — press <strong className="font-semibold text-[#1b1a18]">Print Receipt</strong> to print
          </p>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center pt-10 text-center">
        <p className="rounded-full border border-[#d6d2c8] bg-[#faf9f6]/90 px-4 py-1.5 font-mono text-[11px] text-[#6d695f] shadow-sm">
          {!isPowered ? (
            <>Flip the <strong className="font-semibold text-[#1b1a18]">Power Switch</strong> on to wake TP-80</>
          ) : status === "torn" ? (
            <>Ticket dropped onto desk below — drag it around or print another</>
          ) : (
            <>Press <strong className="font-semibold text-[#1b1a18]">Print Receipt</strong> to feed paper</>
          )}
        </p>
      </div>
    );
  }

  const stockTheme = getPaperStock(snapshot.config.paperStock);

  const displayedSteps = status === "printing" ? visibleSteps : totalSteps;
  const feedRatio =
    totalSteps > 0 ? Math.min(1, displayedSteps / totalSteps) : 1;
  const printingTranslatePercent = (1 - feedRatio) * -100;
  const isPrinted = status === "printed";

  const printingStyle: React.CSSProperties | undefined =
    status === "printing"
      ? {
          transform: `translateY(${printingTranslatePercent}%)`,
          transition: "transform 85ms steps(2, end)",
        }
      : undefined;

  return (
    <div className="flex w-full flex-col items-center">
      {/* Clip mask at top so paper emerges smoothly from behind the cutter bar */}
      <div className="relative flex w-full justify-center overflow-hidden pb-4">
        <div
          ref={draggableRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleKeyDown}
          tabIndex={isPrinted ? 0 : -1}
          role={isPrinted ? "button" : "article"}
          aria-label={
            isPrinted
              ? "Printed receipt. Drag down or diagonally across the teeth, or press Enter, to tear off."
              : "Thermal receipt printing"
          }
          style={printingStyle}
          className={`relative w-[310px] max-w-[calc(100vw-3rem)] touch-none select-none will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1b1a18] ${
            isPrinted
              ? isDraggingUI
                ? "cursor-grabbing"
                : "cursor-grab"
              : ""
          }`}
        >
          {/* Real-time perforation slit opening across the cutter width */}
          <div
            ref={splitSlitRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 z-30 h-[4px] bg-gradient-to-b from-[#171614]/85 via-[#2e2b27]/55 to-transparent opacity-0"
            style={{ width: "0%" }}
          />
          {/* Subtle warm amber perforation stress seam */}
          <div
            ref={splitGlowRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] bg-gradient-to-r from-amber-500/20 via-amber-600/85 to-amber-500/20 opacity-0"
          />
          {/* Active tearing vertex notch */}
          <div
            ref={splitVertexRef}
            aria-hidden="true"
            className="pointer-events-none absolute -top-[1px] z-40 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-amber-300/80 opacity-0 shadow-[0_0_8px_rgba(245,158,11,0.9)] blur-[1px]"
          />
          {/* Lightweight CSS paper-fiber fleck spawn layer */}
          <div
            ref={fleckLayerRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-40 h-10 overflow-visible"
          />

          {/* Curved bottom shadow on hanging un-torn paper */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2.5 inset-x-3 -z-10 flex justify-between"
          >
            <span className="h-4 w-[45%] -rotate-2 rounded-full bg-black/22 blur-[7px]" />
            <span className="h-4 w-[45%] rotate-2 rounded-full bg-black/22 blur-[7px]" />
          </div>

          {/* Flat inner sheet ref used for clean 2x PNG export */}
          <ReceiptSheet
            ref={captureRef}
            snapshot={snapshot}
            isTorn={false}
            isLowPaper={isLowPaper}
            feedSlack={feedSlack}
            stamps={stamps}
            visibleSteps={displayedSteps}
            animateHeat={status === "printing"}
            showTopCrease={true}
            className="filter-[drop-shadow(0_14px_22px_rgba(20,19,17,0.2))_drop-shadow(0_2px_4px_rgba(20,19,17,0.1))]"
          />
        </div>
      </div>

      {/* Stage status / click-to-stamp ink bar / keyboard tear / quick PNG bar */}
      <div className="relative z-20 mt-2 flex w-full max-w-[390px] flex-col items-center gap-2.5">
        {status === "printing" && (
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6f6a60]">
            Feeding line {Math.min(displayedSteps, totalSteps)} / {totalSteps}...
          </p>
        )}

        {isPrinted && (
          <>
            {/* Click-to-stamp ink bar */}
            <div className="w-full rounded-xl border border-[#cfcabe] bg-[#faf9f6]/92 px-3 py-2 shadow-sm">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#6a655c]">
                  Rubber Ink Stamps
                </span>
                {stamps.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearStamps}
                    className="cursor-pointer font-mono text-[9px] font-medium text-[#8a655d] underline-offset-2 hover:text-[#a63d2d] hover:underline"
                  >
                    Clear ({stamps.length})
                  </button>
                )}
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {STAMP_PRESETS.map((stamp) => {
                  const color = stockTheme.isDark ? stamp.darkColor : stamp.lightColor;
                  return (
                    <button
                      key={stamp.id}
                      type="button"
                      onClick={() => handleApplyStamp(stamp.id)}
                      style={{ color, borderColor: `${color}66` }}
                      className="cursor-pointer rounded border border-dashed bg-white px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-[0.08em] transition-transform hover:-rotate-2 hover:scale-105 active:scale-95"
                    >
                      {stamp.id}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#5e5a51]">
              <GripVertical
                className="h-3.5 w-3.5 text-[#878277]"
                aria-hidden="true"
              />
              <span ref={hintLabelRef}>
                Drag down or diagonally across the teeth
              </span>
            </div>

            <div className="h-1 w-48 overflow-hidden rounded-full bg-[#dbd7cd]">
              <div
                ref={meterBarRef}
                className="h-full rounded-full bg-[#242320]"
                style={{ width: "0%" }}
              />
            </div>

            <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={triggerKeyboardTear}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#232326] bg-[#232326] px-4 py-2 text-xs font-semibold text-[#f7f4ec] shadow-sm transition-all hover:bg-[#323236] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b1a18]"
              >
                <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tear Receipt</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={exportBusy !== null}
                title="Download flat transparent 2x PNG"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#cfcabe] bg-[#faf9f6] px-3 py-2 text-xs font-medium text-[#2c2a26] shadow-sm transition-all hover:border-[#b0aa9c] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exportBusy === "png" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : exportDone === "png" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>PNG</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadStudioCard}
                disabled={exportBusy !== null}
                title="Download 2x Studio Card on current desk mat"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#cfcabe] bg-[#faf9f6] px-3 py-2 text-xs font-medium text-[#2c2a26] shadow-sm transition-all hover:border-[#b0aa9c] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exportBusy === "card" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : exportDone === "card" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Frame className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Card</span>
              </button>

              <button
                type="button"
                onClick={handleCopyImage}
                disabled={exportBusy !== null}
                title="Copy receipt PNG to clipboard"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#cfcabe] bg-[#faf9f6] px-3 py-2 text-xs font-medium text-[#2c2a26] shadow-sm transition-all hover:border-[#b0aa9c] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exportBusy === "copy" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : exportDone === "copy" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Copy</span>
              </button>
            </div>
          </>
        )}

        {exportError && (
          <p role="alert" className="text-xs font-medium text-[#a63d2d]">
            {exportError}
          </p>
        )}
      </div>
    </div>
  );
}
