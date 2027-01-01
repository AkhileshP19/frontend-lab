"use client";

import {
  Check,
  Maximize2,
  Minimize2,
  Printer,
  Share2,
} from "lucide-react";
import { DESK_THEMES, getDeskTheme } from "../lib/desk-themes";
import { playMechanicalClick } from "../lib/sound";
import type { DeskThemeId } from "../types";

interface PrinterToolbarProps {
  deskThemeId: DeskThemeId;
  focusMode: boolean;
  shareCopied: boolean;
  soundEnabled: boolean;
  onSelectDeskTheme: (id: DeskThemeId) => void;
  onToggleFocusMode: () => void;
  onCopyShareLink: () => void;
  onWindowPrint: () => void;
}

export function PrinterToolbar({
  deskThemeId,
  focusMode,
  shareCopied,
  soundEnabled,
  onSelectDeskTheme,
  onToggleFocusMode,
  onCopyShareLink,
  onWindowPrint,
}: PrinterToolbarProps) {
  const activeTheme = getDeskTheme(deskThemeId);

  return (
    <div
      className={`tp-no-print mb-3 flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 py-2 backdrop-blur-md transition-colors ${activeTheme.toolbarToneClass}`}
    >
      {/* Switchable desk surface themes */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] opacity-65">
          Desk
        </span>
        {DESK_THEMES.map((theme) => {
          const active = deskThemeId === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => {
                playMechanicalClick(soundEnabled);
                onSelectDeskTheme(theme.id);
              }}
              title={theme.name}
              aria-label={`Desk surface: ${theme.name}`}
              aria-pressed={active}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2 py-1 font-mono text-[9.5px] font-medium transition-all ${
                active
                  ? activeTheme.isDark
                    ? "border-amber-300/70 bg-white/15 text-white shadow-sm"
                    : "border-[#232326] bg-[#232326] text-[#f7f4ec] shadow-sm"
                  : activeTheme.isDark
                    ? "border-white/15 bg-white/5 text-white/75 hover:bg-white/12"
                    : "border-[#d4cfc3] bg-white/70 text-[#4a463f] hover:border-[#b0aa9c]"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border"
                style={{
                  backgroundColor: theme.swatch,
                  borderColor: theme.swatchBorder,
                }}
              />
              <span className="hidden sm:inline">{theme.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Right actions: shortcuts hint, Share Link, 80mm Print, Focus/Demo mode */}
      <div className="flex items-center gap-1.5">
        <span className="mr-1.5 hidden font-mono text-[9px] tracking-[0.06em] opacity-55 xl:inline">
          ⌘↵ Print · F Feed · M Mute{focusMode ? " · Esc Exit" : ""}
        </span>

        <button
          type="button"
          onClick={() => {
            playMechanicalClick(soundEnabled);
            onCopyShareLink();
          }}
          title="Copy shareable link (#r=...)"
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium transition-all ${
            activeTheme.isDark
              ? "border-white/18 bg-white/8 text-white/90 hover:bg-white/16"
              : "border-[#cfcabe] bg-white text-[#2b2924] hover:bg-[#f2efe8]"
          }`}
        >
          {shareCopied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
              <span>Copied Link</span>
            </>
          ) : (
            <>
              <Share2 className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Share</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            playMechanicalClick(soundEnabled);
            onWindowPrint();
          }}
          title="Print 80mm thermal page"
          aria-label="Print 80mm thermal receipt"
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium transition-all ${
            activeTheme.isDark
              ? "border-white/18 bg-white/8 text-white/90 hover:bg-white/16"
              : "border-[#cfcabe] bg-white text-[#2b2924] hover:bg-[#f2efe8]"
          }`}
        >
          <Printer className="h-3 w-3" aria-hidden="true" />
          <span className="hidden md:inline">80mm</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playMechanicalClick(soundEnabled);
            onToggleFocusMode();
          }}
          aria-pressed={focusMode}
          title={focusMode ? "Exit Focus mode (Esc)" : "Enter Focus / Demo mode"}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition-all ${
            focusMode
              ? "border-amber-400/80 bg-amber-400 text-[#1b1a18] shadow-sm"
              : activeTheme.isDark
                ? "border-white/18 bg-white/10 text-white hover:bg-white/18"
                : "border-[#232326] bg-[#232326] text-[#f7f4ec] hover:bg-[#343438]"
          }`}
        >
          {focusMode ? (
            <>
              <Minimize2 className="h-3 w-3" aria-hidden="true" />
              <span>Exit Focus</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Focus</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
