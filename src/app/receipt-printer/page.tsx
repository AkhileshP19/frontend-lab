"use client";

import "./receipt-printer.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DeskSurface } from "./components/desk-surface";
import { PrinterToolbar } from "./components/printer-toolbar";
import { ReceiptInput } from "./components/receipt-input";
import { ReceiptPaper } from "./components/receipt-paper";
import { ReceiptSheet } from "./components/receipt-sheet";
import { ThermalPrinter } from "./components/thermal-printer";
import { DESK_THEMES, getDeskTheme } from "./lib/desk-themes";
import {
  cloneReceiptConfig,
  DEFAULT_RECEIPT,
  formatReceiptTimestamp,
  generateBarcodeDigits,
  RECEIPT_PRESETS,
} from "./lib/presets";
import { buildShareUrl, decodeReceiptFromHash } from "./lib/share";
import {
  playDeskThud,
  playFeedWhir,
  playPowerSwitch,
  playReloadRoll,
  unlockAudio,
} from "./lib/sound";
import {
  MAX_DESK_TICKETS,
  MAX_ROLL_TICKETS,
  type DeskThemeId,
  type DeskTicket,
  type PrintedSnapshot,
  type PrinterStatus,
  type ReceiptConfig,
  type ReceiptPreset,
  type StampMark,
  type TearSignature,
} from "./types";

const DESK_STORAGE_KEY = "tp80-desk-tickets-v1";
const ROLL_STORAGE_KEY = "tp80-roll-remaining-v1";
const THEME_STORAGE_KEY = "tp80-desk-theme-v1";

type MobileTab = "edit" | "printer" | "desk";

function loadStoredTickets(): DeskTicket[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DESK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(-MAX_DESK_TICKETS) as DeskTicket[];
  } catch {
    return [];
  }
}

function saveStoredTickets(tickets: DeskTicket[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      DESK_STORAGE_KEY,
      JSON.stringify(tickets.slice(-MAX_DESK_TICKETS)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export default function ReceiptPrinterPage() {
  const [config, setConfig] = useState<ReceiptConfig>(() =>
    cloneReceiptConfig(DEFAULT_RECEIPT),
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(
    RECEIPT_PRESETS[0].id,
  );
  const [status, setStatus] = useState<PrinterStatus>("idle");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isPowered, setIsPowered] = useState(true);
  const [isBooting, setIsBooting] = useState(false);
  const [rollRemaining, setRollRemaining] = useState(MAX_ROLL_TICKETS);
  const [activeLowPaper, setActiveLowPaper] = useState(false);
  const [feedSlack, setFeedSlack] = useState(0);
  const [rattleTick, setRattleTick] = useState(0);
  const [snapshot, setSnapshot] = useState<PrintedSnapshot | null>(null);
  const [activeStamps, setActiveStamps] = useState<StampMark[]>([]);
  const [printRunId, setPrintRunId] = useState(0);
  const [tearProgress, setTearProgress] = useState(0);
  const [deskTickets, setDeskTickets] = useState<DeskTicket[]>([]);
  const [enteringTicketId, setEnteringTicketId] = useState<string | null>(null);
  const [deskThemeId, setDeskThemeId] = useState<DeskThemeId>("dot-grid");
  const [focusMode, setFocusMode] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>("printer");
  const [shareCopied, setShareCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const counterRef = useRef(420);
  const zCounterRef = useRef(10);
  const bootTimerRef = useRef<number | null>(null);
  const enterTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const hydratedRef = useRef(false);

  const deskTheme = useMemo(() => getDeskTheme(deskThemeId), [deskThemeId]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  // Hydrate persisted desk stack, roll, theme, and optional #r= share hash once on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedTickets = loadStoredTickets();
      if (savedTickets.length > 0) {
        let maxZ = 10;
        let maxNo = 420;
        for (const t of savedTickets) {
          if (t.zIndex > maxZ) maxZ = t.zIndex;
          const n = Number.parseInt(t.snapshot.receiptNumber, 10);
          if (Number.isFinite(n) && n > maxNo) maxNo = n;
        }
        zCounterRef.current = maxZ;
        counterRef.current = maxNo;
        setDeskTickets(savedTickets);
      }

      try {
        const rawRoll = window.localStorage.getItem(ROLL_STORAGE_KEY);
        if (rawRoll !== null) {
          const parsedRoll = Number.parseInt(rawRoll, 10);
          if (
            Number.isFinite(parsedRoll) &&
            parsedRoll >= 0 &&
            parsedRoll <= MAX_ROLL_TICKETS
          ) {
            setRollRemaining(parsedRoll);
          }
        }
        const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (
          savedTheme &&
          DESK_THEMES.some((theme) => theme.id === savedTheme)
        ) {
          setDeskThemeId(savedTheme as DeskThemeId);
        }
      } catch {
        // Ignore storage errors
      }

      // Check shareable base64url hash (#r=...)
      const shared = decodeReceiptFromHash(
        window.location.hash,
        cloneReceiptConfig(DEFAULT_RECEIPT),
      );
      if (shared) {
        setConfig(shared);
        setActivePresetId(null);
        setMobileTab("printer");
        showToast("Loaded shared receipt — ready to print!");
      }

      hydratedRef.current = true;
    }, 0);

    return () => {
      window.clearTimeout(timer);
      if (bootTimerRef.current !== null) window.clearTimeout(bootTimerRef.current);
      if (enterTimerRef.current !== null) window.clearTimeout(enterTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, [showToast]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    saveStoredTickets(deskTickets);
  }, [deskTickets]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(ROLL_STORAGE_KEY, String(rollRemaining));
    } catch {
      // Ignore storage errors
    }
  }, [rollRemaining]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, deskThemeId);
    } catch {
      // Ignore storage errors
    }
  }, [deskThemeId]);

  const bumpRattle = useCallback(() => {
    setRattleTick((tick) => tick + 1);
  }, []);

  const handleConfigChange = useCallback((next: ReceiptConfig) => {
    setConfig(next);
    setActivePresetId(null);
  }, []);

  const handleSelectPreset = useCallback((preset: ReceiptPreset) => {
    setConfig(cloneReceiptConfig(preset.config));
    setActivePresetId(preset.id);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) unlockAudio(true);
      showToast(next ? "Sound effects enabled" : "Sound muted");
      return next;
    });
  }, [showToast]);

  const handleTogglePower = useCallback(() => {
    unlockAudio(soundEnabled);
    if (bootTimerRef.current !== null) {
      window.clearTimeout(bootTimerRef.current);
      bootTimerRef.current = null;
    }

    setIsPowered((prev) => {
      const next = !prev;
      playPowerSwitch(next, soundEnabled);
      if (next) {
        setIsBooting(true);
        bootTimerRef.current = window.setTimeout(() => {
          setIsBooting(false);
          bootTimerRef.current = null;
        }, 520);
      } else {
        setIsBooting(false);
        setTearProgress(0);
      }
      return next;
    });
  }, [soundEnabled]);

  const handleFeed = useCallback(() => {
    if (!isPowered || isBooting || rollRemaining <= 0 || status === "printing") {
      return;
    }
    unlockAudio(soundEnabled);
    playFeedWhir(soundEnabled);
    bumpRattle();
    setFeedSlack((prev) => Math.min(108, prev + 18));
  }, [isPowered, isBooting, rollRemaining, status, soundEnabled, bumpRattle]);

  const handleReloadRoll = useCallback(() => {
    unlockAudio(soundEnabled);
    playReloadRoll(soundEnabled);
    bumpRattle();
    setRollRemaining(MAX_ROLL_TICKETS);
    setActiveLowPaper(false);
    setFeedSlack(0);
    if (status === "torn") {
      setStatus("idle");
    }
    showToast("Fresh 8-ticket thermal roll loaded");
  }, [soundEnabled, status, bumpRattle, showToast]);

  const handlePrint = useCallback(() => {
    if (!isPowered || isBooting || rollRemaining <= 0) return;

    unlockAudio(soundEnabled);
    counterRef.current += 1;
    const isFinalTicket = rollRemaining === 1;
    const nextConfig = cloneReceiptConfig(config);
    const shareUrl = buildShareUrl(nextConfig);
    const nextSnapshot: PrintedSnapshot = {
      config: nextConfig,
      receiptNumber: String(counterRef.current).padStart(4, "0"),
      printedAt: formatReceiptTimestamp(new Date()),
      barcodeValue: generateBarcodeDigits(nextConfig),
      shareUrl,
    };

    setTearProgress(0);
    setFeedSlack(0);
    setActiveStamps([]);
    setActiveLowPaper(isFinalTicket);
    setRollRemaining((prev) => Math.max(0, prev - 1));
    setSnapshot(nextSnapshot);
    setPrintRunId((id) => id + 1);
    setStatus("printing");
    setMobileTab("printer");
  }, [config, soundEnabled, isPowered, isBooting, rollRemaining]);

  const handleAddStamp = useCallback((stamp: StampMark) => {
    setActiveStamps((prev) => [...prev.slice(-4), stamp]);
  }, []);

  const handleClearStamps = useCallback(() => {
    setActiveStamps([]);
  }, []);

  const handlePrintComplete = useCallback(() => {
    setStatus("printed");
  }, []);

  const handleTear = useCallback(
    (signature: TearSignature) => {
      setTearProgress(0);
      setStatus("torn");

      if (!snapshot) return;

      zCounterRef.current += 1;
      const ticketId = `ticket-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const indexSpread = (deskTickets.length % 5) * 34;
      const rowOffset = Math.floor((deskTickets.length % 10) / 5) * 28;
      const dropX = 24 + indexSpread + Math.round((Math.random() - 0.5) * 20);
      const dropY = 22 + rowOffset + Math.round((Math.random() - 0.5) * 16);
      const settledRotation = Math.max(
        -9,
        Math.min(9, signature.angle * 0.35 + (Math.random() - 0.5) * 5),
      );

      const nextTicket: DeskTicket = {
        id: ticketId,
        snapshot: {
          ...snapshot,
          config: {
            ...snapshot.config,
            // Drop the reusable raw source JPEG from persisted desk tickets to stay light on localStorage
            photo: snapshot.config.photo
              ? { ...snapshot.config.photo, sourceDataUrl: "" }
              : null,
          },
          stamps: activeStamps,
        },
        isLowPaper: activeLowPaper,
        feedSlack,
        tearSignature: signature,
        x: dropX,
        y: dropY,
        rotation: settledRotation,
        zIndex: zCounterRef.current,
        tornAt: Date.now(),
      };

      setFeedSlack(0);
      setActiveStamps([]);
      setDeskTickets((prev) => [...prev, nextTicket].slice(-MAX_DESK_TICKETS));
      setEnteringTicketId(ticketId);

      window.setTimeout(() => {
        playDeskThud(soundEnabled);
      }, 760);

      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
      }
      enterTimerRef.current = window.setTimeout(() => {
        setEnteringTicketId((curr) => (curr === ticketId ? null : curr));
        enterTimerRef.current = null;
      }, 1050);
    },
    [snapshot, activeStamps, activeLowPaper, feedSlack, deskTickets.length, soundEnabled],
  );

  const handleMoveTicket = useCallback((id: string, x: number, y: number) => {
    setDeskTickets((prev) =>
      prev.map((ticket) => (ticket.id === id ? { ...ticket, x, y } : ticket)),
    );
  }, []);

  const handleFocusTicket = useCallback((id: string) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setDeskTickets((prev) =>
      prev.map((ticket) =>
        ticket.id === id ? { ...ticket, zIndex: nextZ } : ticket,
      ),
    );
  }, []);

  const handleRemoveTicket = useCallback((id: string) => {
    setDeskTickets((prev) => prev.filter((ticket) => ticket.id !== id));
  }, []);

  const handleClearDesk = useCallback(() => {
    setDeskTickets([]);
    showToast("Cleared desk stack");
  }, [showToast]);

  const handleCopyShareLink = useCallback(async () => {
    const url = buildShareUrl(config);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      showToast(
        config.photo
          ? "Copied link (photo omitted to keep URL short)"
          : "Copied shareable receipt link!",
      );
      window.setTimeout(() => setShareCopied(false), 2200);
    } catch {
      window.history.replaceState(null, "", `#${url.split("#")[1] ?? ""}`);
      showToast("Link updated in address bar — copy URL manually");
    }
  }, [config, showToast]);

  const handleWindowPrint = useCallback(() => {
    window.print();
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+Enter print, F feed, M mute, Esc exit focus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handlePrint();
        return;
      }

      if (e.key === "Escape" && focusMode) {
        e.preventDefault();
        setFocusMode(false);
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      const lower = e.key.toLowerCase();
      if (lower === "f") {
        e.preventDefault();
        handleFeed();
      } else if (lower === "m") {
        e.preventDefault();
        handleToggleSound();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePrint, handleFeed, handleToggleSound, focusMode]);

  const printPreviewSnapshot: PrintedSnapshot = useMemo(() => {
    if (snapshot) {
      return {
        ...snapshot,
        stamps: activeStamps.length > 0 ? activeStamps : snapshot.stamps,
      };
    }
    return {
      config,
      receiptNumber: "0421",
      printedAt: config.metadata.customTimestamp.trim() || "READY TO PRINT",
      barcodeValue: generateBarcodeDigits(config),
      stamps: activeStamps,
    };
  }, [snapshot, config, activeStamps]);

  return (
    <main
      className="relative min-h-screen w-full overflow-x-clip transition-colors duration-300"
      style={deskTheme.pageStyle}
    >
      {/* Mobile tab bar (< lg) */}
      <nav
        aria-label="Receipt printer views"
        className="tp-no-print sticky top-0 z-40 flex items-center justify-center gap-1.5 border-b border-black/10 bg-[#faf9f6]/92 px-3 py-2 backdrop-blur-md lg:hidden"
      >
        {(
          [
            { id: "edit", label: "Edit" },
            { id: "printer", label: "Printer" },
            { id: "desk", label: `Desk (${deskTickets.length})` },
          ] as Array<{ id: MobileTab; label: string }>
        ).map((tab) => {
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id)}
              className={`flex-1 cursor-pointer rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold transition-all ${
                active
                  ? "bg-[#232326] text-[#f7f4ec] shadow-sm"
                  : "bg-[#ece8de] text-[#4e4a42]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div
        className={`tp-no-print relative mx-auto flex min-h-screen w-full flex-col gap-6 px-4 py-5 sm:px-6 lg:flex-row lg:items-start lg:gap-8 lg:px-8 lg:py-8 ${
          focusMode ? "max-w-4xl" : "max-w-[1260px]"
        }`}
      >
        {/* Left input panel (hidden in Focus mode, tab-gated on mobile) */}
        {!focusMode && (
          <div
            className={`w-full shrink-0 lg:sticky lg:top-6 lg:block lg:w-[405px] ${
              mobileTab === "edit" ? "block" : "hidden"
            }`}
          >
            <ReceiptInput
              config={config}
              presets={RECEIPT_PRESETS}
              activePresetId={activePresetId}
              status={status}
              isPowered={isPowered}
              isBooting={isBooting}
              rollRemaining={rollRemaining}
              soundEnabled={soundEnabled}
              onConfigChange={handleConfigChange}
              onSelectPreset={handleSelectPreset}
              onToggleSound={handleToggleSound}
              onPrint={handlePrint}
              onReloadRoll={handleReloadRoll}
            />
          </div>
        )}

        {/* Right studio stage: toolbar + printer + draggable desk stack */}
        <div
          className={`flex min-w-0 flex-1 flex-col ${
            mobileTab === "edit" && !focusMode ? "hidden lg:flex" : "flex"
          }`}
        >
          <PrinterToolbar
            deskThemeId={deskThemeId}
            focusMode={focusMode}
            shareCopied={shareCopied}
            soundEnabled={soundEnabled}
            onSelectDeskTheme={setDeskThemeId}
            onToggleFocusMode={() => setFocusMode((f) => !f)}
            onCopyShareLink={handleCopyShareLink}
            onWindowPrint={handleWindowPrint}
          />

          <section
            aria-label="Thermal printer stage"
            style={deskTheme.stageStyle}
            className={`relative flex min-h-[600px] flex-1 flex-col items-center justify-start overflow-hidden rounded-3xl border px-4 pt-9 pb-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_48px_-30px_rgba(0,0,0,0.45)] transition-colors sm:px-7 sm:pt-11 ${deskTheme.stageBorderClass}`}
          >
            {/* Subtle ruler ticks for Green Cutting Mat surface */}
            {deskTheme.showRulerTicks && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-2.5 flex justify-between font-mono text-[8px] text-[#bfe8d4]/60"
              >
                {Array.from({ length: 13 }).map((_, i) => (
                  <span key={i} className="flex flex-col items-center gap-0.5">
                    <span className="h-2 w-px bg-[#bfe8d4]/50" />
                    <span>{i * 2}</span>
                  </span>
                ))}
              </div>
            )}

            <div
              className={`flex w-full flex-col items-center ${
                mobileTab === "desk" ? "hidden lg:flex" : "flex"
              }`}
            >
              <ThermalPrinter
                status={status}
                isPowered={isPowered}
                isBooting={isBooting}
                rollRemaining={rollRemaining}
                maxRoll={MAX_ROLL_TICKETS}
                rattleTick={rattleTick}
                tearProgress={tearProgress}
                onTogglePower={handleTogglePower}
                onFeed={handleFeed}
                onReloadRoll={handleReloadRoll}
              >
                <ReceiptPaper
                  key={printRunId}
                  snapshot={snapshot}
                  status={status}
                  isPowered={isPowered}
                  isLowPaper={activeLowPaper}
                  feedSlack={feedSlack}
                  soundEnabled={soundEnabled}
                  deskTheme={deskTheme}
                  stamps={activeStamps}
                  onAddStamp={handleAddStamp}
                  onClearStamps={handleClearStamps}
                  onPrintComplete={handlePrintComplete}
                  onLineStep={bumpRattle}
                  onTear={handleTear}
                  onTearProgressChange={setTearProgress}
                  onToast={showToast}
                />
              </ThermalPrinter>
            </div>

            <div
              className={`w-full ${
                mobileTab === "printer" ? "hidden lg:block" : "block"
              }`}
            >
              <DeskSurface
                tickets={deskTickets}
                enteringTicketId={enteringTicketId}
                soundEnabled={soundEnabled}
                deskTheme={deskTheme}
                onMoveTicket={handleMoveTicket}
                onFocusTicket={handleFocusTicket}
                onRemoveTicket={handleRemoveTicket}
                onClearDesk={handleClearDesk}
                onToast={showToast}
              />
            </div>
          </section>
        </div>
      </div>

      {/* Dedicated 80mm thermal roll print output */}
      <div className="tp-print-only">
        <ReceiptSheet
          snapshot={printPreviewSnapshot}
          isTorn={true}
          isLowPaper={activeLowPaper}
          feedSlack={feedSlack}
          stamps={activeStamps}
        />
      </div>

      {/* Subtle transient feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="tp-no-print fixed bottom-5 left-1/2 z-[1200] -translate-x-1/2 rounded-full border border-white/15 bg-[#1b1a18]/92 px-4 py-2 font-mono text-[11px] font-medium text-[#f7f4ec] shadow-xl backdrop-blur-md"
        >
          {toast}
        </div>
      )}
    </main>
  );
}
