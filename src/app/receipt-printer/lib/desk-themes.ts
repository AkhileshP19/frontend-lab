import type { CSSProperties } from "react";
import type { DeskThemeId } from "../types";

export interface DeskTheme {
  id: DeskThemeId;
  name: string;
  shortName: string;
  isDark: boolean;
  swatch: string;
  swatchBorder: string;
  pageStyle: CSSProperties;
  stageStyle: CSSProperties;
  studioCardBackground: string;
  showRulerTicks?: boolean;
  toolbarToneClass: string;
  stageBorderClass: string;
  deskSurfaceClass: string;
}

export const DESK_THEMES: DeskTheme[] = [
  {
    id: "dot-grid",
    name: "Architectural Dot Grid",
    shortName: "Dots",
    isDark: false,
    swatch: "#ece9e1",
    swatchBorder: "#c4beb0",
    pageStyle: {
      backgroundColor: "#ece9e1",
      backgroundImage:
        "radial-gradient(#c6c1b4 1px, transparent 1px), radial-gradient(ellipse at top right, rgba(255,255,255,0.62), transparent 58%)",
      backgroundSize: "20px 20px, 100% 100%",
    },
    stageStyle: {
      backgroundColor: "rgba(230,226,216,0.72)",
      backgroundImage: "radial-gradient(#c8c2b4 1px, transparent 1px)",
      backgroundSize: "18px 18px",
    },
    studioCardBackground: "#e6e2d8",
    toolbarToneClass:
      "border-[#d4cfc3] bg-[#faf9f6]/92 text-[#24221e] shadow-sm",
    stageBorderClass: "border-[#d6d2c8]/85",
    deskSurfaceClass:
      "border-[#d1cdc2] bg-[#dfdbd0]/88 text-[#22201c]",
  },
  {
    id: "walnut",
    name: "Warm Walnut",
    shortName: "Walnut",
    isDark: true,
    swatch: "#4a3323",
    swatchBorder: "#2d1d13",
    pageStyle: {
      backgroundColor: "#352317",
      backgroundImage:
        "repeating-linear-gradient(92deg, rgba(255,220,185,0.035) 0px, rgba(255,220,185,0.035) 3px, rgba(0,0,0,0.06) 3px, rgba(0,0,0,0.06) 11px), radial-gradient(ellipse at top, rgba(124,84,54,0.45), transparent 64%)",
    },
    stageStyle: {
      backgroundColor: "#3f2a1c",
      backgroundImage:
        "repeating-linear-gradient(90deg, rgba(255,214,175,0.04) 0px, rgba(255,214,175,0.04) 2px, rgba(0,0,0,0.09) 2px, rgba(0,0,0,0.09) 14px), linear-gradient(180deg, rgba(255,226,196,0.06), rgba(0,0,0,0.18))",
    },
    studioCardBackground: "#3b2619",
    toolbarToneClass:
      "border-[#684b36] bg-[#2a1b12]/90 text-[#f3e6d6] shadow-md",
    stageBorderClass: "border-[#5d412d]",
    deskSurfaceClass:
      "border-[#5e422e] bg-[#2b1c12]/80 text-[#efe3d3]",
  },
  {
    id: "cutting-mat",
    name: "Green Cutting Mat",
    shortName: "Mat",
    isDark: true,
    swatch: "#285845",
    swatchBorder: "#1b3d30",
    pageStyle: {
      backgroundColor: "#1e4234",
      backgroundImage:
        "linear-gradient(rgba(182,226,204,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(182,226,204,0.09) 1px, transparent 1px)",
      backgroundSize: "32px 32px",
    },
    stageStyle: {
      backgroundColor: "#24503f",
      backgroundImage:
        "linear-gradient(rgba(205,239,221,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(205,239,221,0.14) 1px, transparent 1px), linear-gradient(rgba(205,239,221,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(205,239,221,0.06) 1px, transparent 1px)",
      backgroundSize: "64px 64px, 64px 64px, 16px 16px, 16px 16px",
    },
    studioCardBackground: "#24503f",
    showRulerTicks: true,
    toolbarToneClass:
      "border-[#3e755f] bg-[#17362a]/92 text-[#dcf2e6] shadow-md",
    stageBorderClass: "border-[#3c765f]",
    deskSurfaceClass:
      "border-[#3b725b] bg-[#1d4032]/82 text-[#ddf2e6]",
  },
  {
    id: "studio-felt",
    name: "Dark Studio Felt",
    shortName: "Felt",
    isDark: true,
    swatch: "#25262a",
    swatchBorder: "#16171a",
    pageStyle: {
      backgroundColor: "#1b1c20",
      backgroundImage:
        "radial-gradient(ellipse at top, rgba(255,255,255,0.06), transparent 56%)",
    },
    stageStyle: {
      backgroundColor: "#24262b",
      backgroundImage:
        "repeating-radial-gradient(circle at 20% 25%, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 5px)",
    },
    studioCardBackground: "#23252a",
    toolbarToneClass:
      "border-[#3d4048] bg-[#1a1b1f]/92 text-[#eceae4] shadow-md",
    stageBorderClass: "border-[#3a3d45]",
    deskSurfaceClass:
      "border-[#3a3d45] bg-[#1c1d22]/85 text-[#e6e3dc]",
  },
  {
    id: "diner-laminate",
    name: "Diner Laminate",
    shortName: "Diner",
    isDark: false,
    swatch: "#e5e9df",
    swatchBorder: "#a8b4a4",
    pageStyle: {
      backgroundColor: "#e6e3d8",
      backgroundImage:
        "radial-gradient(rgba(82,135,118,0.16) 1.5px, transparent 1.5px), radial-gradient(rgba(196,112,112,0.14) 1px, transparent 1px), linear-gradient(135deg, #ebe8de, #dce6df)",
      backgroundSize: "34px 34px, 26px 26px, 100% 100%",
      backgroundPosition: "0 0, 13px 15px, 0 0",
    },
    stageStyle: {
      backgroundColor: "#ece9de",
      backgroundImage:
        "radial-gradient(rgba(68,128,112,0.2) 1.5px, transparent 1.5px), radial-gradient(rgba(198,108,112,0.16) 1.1px, transparent 1.1px)",
      backgroundSize: "30px 30px, 22px 22px",
      backgroundPosition: "0 0, 11px 13px",
    },
    studioCardBackground: "#e6eae3",
    toolbarToneClass:
      "border-[#bcc7be] bg-[#faf9f5]/94 text-[#1f2926] shadow-sm",
    stageBorderClass: "border-[#b9c6bc]",
    deskSurfaceClass:
      "border-[#b8c4bb] bg-[#e2e8e2]/86 text-[#1e2623]",
  },
];

export function getDeskTheme(id?: DeskThemeId): DeskTheme {
  return DESK_THEMES.find((t) => t.id === id) ?? DESK_THEMES[0];
}
