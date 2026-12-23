import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { getPublicStudioSite, isSignedInMember } from "@/lib/tenant";
import { readableOn } from "@/lib/style";
import { StudioExperience, type StudioView } from "@/components/studio/studio-experience";

const fonts: Record<string, string> = {
  Archivo: "var(--face-archivo), 'Helvetica Neue', Arial, sans-serif",
  Inter: "var(--face-inter), Arial, sans-serif",
  "Playfair Display": "var(--face-playfair), Georgia, serif",
  Georgia: "Georgia, serif",
  Arial: "Arial, sans-serif",
  "System Sans": "system-ui, sans-serif",
};

type SiteStyle = CSSProperties & Record<`--${string}`, string>;

export async function StudioPage({ slug, basePath, view }: { slug: string; basePath: string; view: StudioView }) {
  const site = await getPublicStudioSite(slug);
  if (!site) notFound();
  const { settings } = site;
  const style: SiteStyle = {
    "--accent": settings.accentColor,
    "--on-accent": readableOn(settings.accentColor),
    "--section": settings.backgroundColor,
    "--on-section": readableOn(settings.backgroundColor),
    "--site-heading": fonts[settings.headingFont] ?? fonts.Archivo,
    "--site-body": fonts[settings.bodyFont] ?? fonts.Archivo,
  };
  return <StudioExperience site={site} basePath={basePath} view={view} isMember={await isSignedInMember(site.id)} style={style} />;
}
