"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Frame, Loader2, Trash2, X } from "lucide-react";
import type { DeskTheme } from "../lib/desk-themes";
import {
  copyReceiptPngToClipboard,
  exportFlatPng,
  exportStudioCardPng,
} from "../lib/export-image";
import { playPaperCrumple, playPaperRustle } from "../lib/sound";
import { MAX_DESK_TICKETS, type DeskTicket } from "../types";
import { ReceiptSheet } from "./receipt-sheet";

interface DeskSurfaceProps {
  tickets: DeskTicket[];
  enteringTicketId: string | null;
  soundEnabled: boolean;
  deskTheme: DeskTheme;
  onMoveTicket: (id: string, x: number, y: number) => void;
  onFocusTicket: (id: string) => void;
  onRemoveTicket: (id: string) => void;
  onClearDesk: () => void;
  onToast?: (message: string) => void;
}

interface DeskTicketCardProps {
  ticket: DeskTicket;
  isEntering: boolean;
  isOverTrash: boolean;
  deskTheme: DeskTheme;
  onPointerStart: (
    e: React.PointerEvent<HTMLDivElement>,
    ticket: DeskTicket,
    cardEl: HTMLDivElement | null,
  ) => void;
  onRemoveWithCrumple: (id: string) => void;
  onToast?: (message: string) => void;
  isCrumpling: boolean;
}

function DeskTicketCard({
  ticket,
  isEntering,
  isOverTrash,
  deskTheme,
  onPointerStart,
  onRemoveWithCrumple,
  onToast,
  isCrumpling,
}: DeskTicketCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [busyAction, setBusyAction] = useState<"png" | "card" | "copy" | null>(
    null,
  );
  const [doneAction, setDoneAction] = useState<"png" | "card" | "copy" | null>(
    null,
  );

  const handleExportPng = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const node = exportRef.current;
    if (!node || busyAction) return;

    setBusyAction("png");
    setDoneAction(null);
    try {
      await exportFlatPng(
        node,
        ticket.snapshot.config.title,
        ticket.snapshot.receiptNumber,
      );
      setDoneAction("png");
      onToast?.("Downloaded flat 2× PNG");
      window.setTimeout(() => setDoneAction(null), 1800);
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportCard = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const node = exportRef.current;
    if (!node || busyAction) return;

    setBusyAction("card");
    setDoneAction(null);
    try {
      await exportStudioCardPng(
        node,
        ticket.snapshot.config.title,
        ticket.snapshot.receiptNumber,
        deskTheme,
      );
      setDoneAction("card");
      onToast?.("Downloaded 2× Studio Card");
      window.setTimeout(() => setDoneAction(null), 1800);
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const node = exportRef.current;
    if (!node || busyAction) return;

    setBusyAction("copy");
    setDoneAction(null);
    const result = await copyReceiptPngToClipboard(node);
    if (result.ok) {
      setDoneAction("copy");
      onToast?.("Copied receipt PNG to clipboard");
      window.setTimeout(() => setDoneAction(null), 1800);
    } else {
      onToast?.(result.message);
    }
    setBusyAction(null);
  };

  return (
    <div
      ref={cardRef}
      onPointerDown={(e) => {
        // Skip drag when clicking action buttons
        if ((e.target as HTMLElement).closest("button")) return;
        onPointerStart(e, ticket, cardRef.current);
      }}
      style={
        {
          left: `${ticket.x}px`,
          top: `${ticket.y}px`,
          zIndex: ticket.zIndex,
          transform: `rotate(${ticket.rotation.toFixed(2)}deg)`,
          "--drop-rot": `${ticket.rotation.toFixed(2)}deg`,
        } as React.CSSProperties
      }
      className={`tp-desk-ticket group absolute w-[228px] touch-none select-none cursor-grab active:cursor-grabbing ${
        isEntering ? "tp-flutter-drop" : ""
      } ${isCrumpling ? "tp-crumple" : ""}`}
    >
      {/* Subtle 3D corner-lift hover wrapper */}
      <div
        className={`tp-ticket-surface relative transition-opacity duration-150 ${
          isOverTrash ? "scale-[0.86] opacity-70" : ""
        }`}
      >
        {/* Hover/focus floating action pill */}
        <div className="pointer-events-none absolute -top-3 right-2 z-30 flex items-center gap-0.5 rounded-full border border-[#cbc5b8] bg-[#faf9f6]/95 p-0.5 opacity-0 shadow-md backdrop-blur-sm transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100">
          <button
            type="button"
            onClick={handleExportPng}
            disabled={busyAction !== null}
            title="Download flat 2x PNG"
            aria-label={`Download receipt ${ticket.snapshot.receiptNumber} as PNG`}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#2c2a26] transition-colors hover:bg-[#e8e4da]"
          >
            {busyAction === "png" ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : doneAction === "png" ? (
              <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
            ) : (
              <Download className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handleExportCard}
            disabled={busyAction !== null}
            title="Download 2x Studio Card"
            aria-label={`Download receipt ${ticket.snapshot.receiptNumber} as Studio Card`}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#2c2a26] transition-colors hover:bg-[#e8e4da]"
          >
            {busyAction === "card" ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : doneAction === "card" ? (
              <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
            ) : (
              <Frame className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={busyAction !== null}
            title="Copy PNG to clipboard"
            aria-label={`Copy receipt ${ticket.snapshot.receiptNumber} image`}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#2c2a26] transition-colors hover:bg-[#e8e4da]"
          >
            {busyAction === "copy" ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : doneAction === "copy" ? (
              <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveWithCrumple(ticket.id);
            }}
            title="Crumple & remove ticket"
            aria-label={`Discard receipt ${ticket.snapshot.receiptNumber}`}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#8c6b64] transition-colors hover:bg-[#f2dfdc] hover:text-[#a63d2d]"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        {/* Rendered at native width scaled smoothly OR crisp compact width */}
        <ReceiptSheet
          ref={exportRef}
          snapshot={ticket.snapshot}
          isTorn={true}
          isLowPaper={ticket.isLowPaper}
          feedSlack={Math.min(48, ticket.feedSlack * 0.6)}
          tearSignature={ticket.tearSignature}
          className="filter-[drop-shadow(0_10px_18px_rgba(20,19,17,0.22))_drop-shadow(0_2px_4px_rgba(20,19,17,0.1))]"
        />
      </div>
    </div>
  );
}

export function DeskSurface({
  tickets,
  enteringTicketId,
  soundEnabled,
  deskTheme,
  onMoveTicket,
  onFocusTicket,
  onRemoveTicket,
  onClearDesk,
  onToast,
}: DeskSurfaceProps) {
  const deskRef = useRef<HTMLDivElement | null>(null);
  const trashRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const soundEnabledRef = useRef(soundEnabled);

  const [trashHot, setTrashHot] = useState(false);
  const [hotTicketId, setHotTicketId] = useState<string | null>(null);
  const [crumplingIds, setCrumplingIds] = useState<string[]>([]);

  const dragRef = useRef<{
    pointerId: number;
    ticketId: string;
    cardEl: HTMLDivElement;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    rotation: number;
    dx: number;
    dy: number;
    overTrash: boolean;
  } | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const triggerCrumpleRemove = useCallback(
    (id: string) => {
      playPaperCrumple(soundEnabledRef.current);
      setCrumplingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      window.setTimeout(() => {
        onRemoveTicket(id);
        setCrumplingIds((prev) => prev.filter((item) => item !== id));
      }, 340);
    },
    [onRemoveTicket],
  );

  const checkOverTrash = (clientX: number, clientY: number): boolean => {
    const trash = trashRef.current;
    if (!trash) return false;
    const rect = trash.getBoundingClientRect();
    const pad = 16;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  const handleTicketPointerStart = useCallback(
    (
      e: React.PointerEvent<HTMLDivElement>,
      ticket: DeskTicket,
      cardEl: HTMLDivElement | null,
    ) => {
      if (!cardEl) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      onFocusTicket(ticket.id);
      playPaperRustle(soundEnabledRef.current);
      cardEl.setPointerCapture(e.pointerId);

      dragRef.current = {
        pointerId: e.pointerId,
        ticketId: ticket.id,
        cardEl,
        startClientX: e.clientX,
        startClientY: e.clientY,
        originX: ticket.x,
        originY: ticket.y,
        rotation: ticket.rotation,
        dx: 0,
        dy: 0,
        overTrash: false,
      };

      // Lift shadow depth immediately
      cardEl.style.transition = "none";
      cardEl.style.filter =
        "drop-shadow(0 24px 28px rgba(18,17,15,0.32)) drop-shadow(0 6px 10px rgba(18,17,15,0.16))";
      cardEl.style.zIndex = "999";

      const handleMove = (moveEvent: PointerEvent) => {
        const state = dragRef.current;
        if (!state || moveEvent.pointerId !== state.pointerId) return;

        state.dx = moveEvent.clientX - state.startClientX;
        state.dy = moveEvent.clientY - state.startClientY;

        const over = checkOverTrash(moveEvent.clientX, moveEvent.clientY);
        if (over !== state.overTrash) {
          state.overTrash = over;
          setTrashHot(over);
          setHotTicketId(over ? state.ticketId : null);
        }

        if (rafRef.current === null) {
          rafRef.current = requestAnimationFrame(() => {
            rafRef.current = null;
            const current = dragRef.current;
            if (!current) return;
            const scale = current.overTrash ? 0.88 : 1.03;
            current.cardEl.style.transform = `translate3d(${current.dx.toFixed(1)}px, ${current.dy.toFixed(1)}px, 0) rotate(${(current.rotation * 0.55).toFixed(2)}deg) scale(${scale})`;
          });
        }
      };

      const handleUp = (upEvent: PointerEvent) => {
        const state = dragRef.current;
        if (!state || upEvent.pointerId !== state.pointerId) return;

        if (state.cardEl.hasPointerCapture(upEvent.pointerId)) {
          state.cardEl.releasePointerCapture(upEvent.pointerId);
        }
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        window.removeEventListener("pointercancel", handleUp);

        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }

        const droppedInTrash = state.overTrash;
        setTrashHot(false);
        setHotTicketId(null);

        state.cardEl.style.filter = "";
        state.cardEl.style.zIndex = "";
        state.cardEl.style.transform = `rotate(${state.rotation.toFixed(2)}deg)`;

        if (droppedInTrash) {
          dragRef.current = null;
          triggerCrumpleRemove(state.ticketId);
          return;
        }

        // Clamp within desk area
        const deskRect = deskRef.current?.getBoundingClientRect();
        const maxX = deskRect ? Math.max(20, deskRect.width - 236) : 340;
        const maxY = deskRect ? Math.max(20, deskRect.height - 160) : 260;
        const nextX = Math.max(8, Math.min(maxX, state.originX + state.dx));
        const nextY = Math.max(8, Math.min(maxY, state.originY + state.dy));

        dragRef.current = null;
        onMoveTicket(state.ticketId, Math.round(nextX), Math.round(nextY));
      };

      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp);
      window.addEventListener("pointercancel", handleUp);
    },
    [onFocusTicket, onMoveTicket, triggerCrumpleRemove],
  );

  return (
    <section
      aria-label="Torn receipt desk stack"
      className={`tp-no-print relative mt-6 w-full rounded-2xl border p-3 shadow-[inset_0_2px_10px_rgba(24,24,27,0.1)] transition-colors ${deskTheme.deskSurfaceClass}`}
    >
      {/* Desk header toolbar */}
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] opacity-75">
            Desk Stack
          </span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums ${
              deskTheme.isDark
                ? "bg-white/15 text-white/90"
                : "bg-[#ccc6b9] text-[#3f3c35]"
            }`}
          >
            {tickets.length} / {MAX_DESK_TICKETS}
          </span>
        </div>

        <button
          type="button"
          onClick={onClearDesk}
          disabled={tickets.length === 0}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b1a18] ${
            deskTheme.isDark
              ? "border-white/20 bg-white/10 text-white/90 hover:bg-white/18"
              : "border-[#c5bfb1] bg-[#f4f1ea] text-[#545047] hover:border-[#a6a092] hover:bg-white hover:text-[#1d1c19]"
          }`}
        >
          <Trash2 className="h-3 w-3" aria-hidden="true" />
          <span>Clear Desk</span>
        </button>
      </div>

      {/* Draggable desk canvas */}
      <div
        ref={deskRef}
        className={`relative min-h-[320px] w-full overflow-hidden rounded-xl border border-dashed sm:min-h-[350px] ${
          deskTheme.isDark
            ? "border-white/20 bg-black/15"
            : "border-[#c9c3b6] bg-white/30"
        }`}
      >
        {tickets.length === 0 && (
          <div className="pointer-events-none flex h-[320px] flex-col items-center justify-center px-4 text-center sm:h-[350px]">
            <p className="font-mono text-[11px] opacity-75">
              Torn receipts flutter down here — saved automatically.
            </p>
            <p className="mt-1 font-mono text-[10px] opacity-55">
              Drag tickets to arrange, export PNG / Studio Card, or drop into the bin.
            </p>
          </div>
        )}

        {tickets.map((ticket) => (
          <DeskTicketCard
            key={ticket.id}
            ticket={ticket}
            deskTheme={deskTheme}
            isEntering={enteringTicketId === ticket.id}
            isOverTrash={hotTicketId === ticket.id}
            isCrumpling={crumplingIds.includes(ticket.id)}
            onPointerStart={handleTicketPointerStart}
            onRemoveWithCrumple={triggerCrumpleRemove}
            onToast={onToast}
          />
        ))}

        {/* Small tactile desk trash bin drop target */}
        <div
          ref={trashRef}
          aria-label="Desk trash bin drop target"
          className={`pointer-events-none absolute right-3 bottom-3 z-[900] flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 transition-all duration-150 ${
            trashHot
              ? "scale-110 border-red-400 bg-red-100/95 text-red-700 shadow-[0_10px_22px_-8px_rgba(220,38,38,0.45)]"
              : "border-[#c4beb0] bg-[#dad5c9]/90 text-[#686358] shadow-sm"
          }`}
        >
          <Trash2
            className={`h-4 w-4 transition-transform duration-150 ${
              trashHot ? "-rotate-12 scale-110" : ""
            }`}
            aria-hidden="true"
          />
          <span className="mt-1 font-mono text-[8px] font-semibold uppercase tracking-[0.14em]">
            {trashHot ? "Drop" : "Bin"}
          </span>
        </div>
      </div>
    </section>
  );
}
