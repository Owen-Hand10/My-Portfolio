import type { CSSProperties } from "react";
import { readableOn } from "@/lib/style";

const fonts: Record<string, string> = {
  Archivo: "var(--face-archivo), 'Helvetica Neue', Arial, sans-serif",
  Inter: "var(--face-inter), Arial, sans-serif",
  "Playfair Display": "var(--face-playfair), Georgia, serif",
  Georgia: "Georgia, serif",
  Arial: "Arial, sans-serif",
  "System Sans": "system-ui, sans-serif",
};

export const fontStack = (name: string) => fonts[name] ?? fonts.Archivo;

export type SiteLook = { accentColor: string; backgroundColor: string; headingFont: string; bodyFont: string };

/** The studio's own colours and typefaces, as the variables site.module.css is drawn with. */
export function siteStyle(look: SiteLook): CSSProperties & Record<`--${string}`, string> {
  return {
    "--accent": look.accentColor,
    "--on-accent": readableOn(look.accentColor),
    "--section": look.backgroundColor,
    "--on-section": readableOn(look.backgroundColor),
    "--site-heading": fontStack(look.headingFont),
    "--site-body": fontStack(look.bodyFont),
  };
}
