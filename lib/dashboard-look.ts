import type { CSSProperties } from "react";
import { fontStack } from "@/lib/site-style";
import { contrast, mix, readableOn } from "@/lib/style";

export const LOOK_FONTS = ["Archivo", "Inter", "Playfair Display", "System Sans"] as const;
export const LOOK_CORNERS = { round: "Round", soft: "Soft", square: "Square" } as const;
type Corners = keyof typeof LOOK_CORNERS;

/** How one person wants their dashboard to look. It is kept with their account, so it follows them to any computer. */
export type DashboardLook = {
  /** Stillside's own look, the look of the studio's website, or the person's own choices below. */
  mode: "stillside" | "site" | "own";
  background: string;
  accent: string;
  font: (typeof LOOK_FONTS)[number];
  corners: Corners;
  /** Whether the bar at the top is drawn like the website's cover, with the studio's camera. */
  camera: boolean;
};
/** The parts of a website the dashboard can take over. */
export type SiteColors = { accent: string; background: string; headingFont: string; bodyFont: string };

export const DEFAULT_LOOK: DashboardLook = { mode: "stillside", background: "#17171b", accent: "#ffe94a", font: "Archivo", corners: "round", camera: true };

const HEX = /^#[0-9a-f]{6}$/i;
const RADIUS: Record<Corners, { large: string; small: string; button: string }> = {
  round: { large: "clamp(18px, 2vw, 28px)", small: "14px", button: "24px" },
  soft: { large: "12px", small: "8px", button: "10px" },
  square: { large: "0px", small: "0px", button: "0px" },
};

/** Reads a saved look. Anything missing or unknown falls back to the default. */
export function parseLook(value: unknown): DashboardLook {
  const saved = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const color = (key: "background" | "accent") => typeof saved[key] === "string" && HEX.test(saved[key]) ? saved[key].toLowerCase() : DEFAULT_LOOK[key];
  return {
    mode: saved.mode === "site" || saved.mode === "own" ? saved.mode : "stillside",
    background: color("background"),
    accent: color("accent"),
    font: LOOK_FONTS.find((font) => font === saved.font) ?? DEFAULT_LOOK.font,
    corners: typeof saved.corners === "string" && Object.hasOwn(RADIUS, saved.corners) ? saved.corners as Corners : DEFAULT_LOOK.corners,
    camera: typeof saved.camera === "boolean" ? saved.camera : DEFAULT_LOOK.camera,
  };
}

/** The colours that can be read on one surface, whatever colour was chosen for it. */
function surface(name: "page" | "panel", color: string, accent: string) {
  const ink = readableOn(color);
  const legible = (candidate: string) => contrast(candidate, color) >= 4.5;
  const softer = [0.62, 0.7, 0.78, 0.86, 0.94].map((share) => mix(ink, color, share));
  const reds = ["#b80020", "#ff9aa8"];
  return {
    [`--${name}`]: color,
    [`--${name}-fg`]: ink,
    // Small print also lies on the slightly tinted days of the calendar.
    [`--${name}-quiet`]: softer.find((tone) => contrast(tone, mix(ink, color, 0.06)) >= 4.6) ?? ink,
    [`--${name}-alert`]: reds.find(legible) ?? ink,
    [`--${name}-strong`]: legible(accent) ? accent : ink,
  };
}

/** The variables workspace.module.css is drawn with. Stillside's own look needs none: its values are in the file. */
export function lookStyle(look: DashboardLook, site: SiteColors | null): CSSProperties & Record<`--${string}`, string> {
  if (look.mode === "stillside" || (look.mode === "site" && !site)) return {};
  const chosen = look.mode === "site" && site
    ? { background: site.background, accent: site.accent, heading: site.headingFont, body: site.bodyFont, corners: "round" as const }
    : { background: look.background, accent: look.accent, heading: look.font, body: look.font, corners: look.corners };
  const isDark = readableOn(chosen.background) === "#ffffff";
  // Panels stand out by being lighter, unless that would leave white text hard to read.
  const lifted = mix("#ffffff", chosen.background, 0.09);
  const panel = !isDark ? "#ffffff" : contrast("#ffffff", lifted) >= 7 ? lifted : mix("#0a0a0c", chosen.background, 0.4);
  const radius = RADIUS[chosen.corners];
  return {
    ...surface("page", chosen.background, chosen.accent),
    ...surface("panel", panel, chosen.accent),
    "--accent": chosen.accent,
    "--on-accent": readableOn(chosen.accent),
    // A button in the colour of the surface it lies on keeps an outline.
    "--edge": contrast(chosen.accent, panel) < 1.6 || contrast(chosen.accent, chosen.background) < 1.6 ? "#85858e" : "transparent",
    "--banner": isDark ? mix("#0a0a0c", chosen.background, 0.7) : "#0a0a0c",
    "--scheme": isDark ? "dark" : "light",
    "--heading": fontStack(chosen.heading),
    "--body": fontStack(chosen.body),
    "--radius": radius.large,
    "--radius-small": radius.small,
    "--radius-button": radius.button,
  };
}

export const showsCamera = (look: DashboardLook) => look.mode === "site" || (look.mode === "own" && look.camera);
