import type { SiteLook } from "@/lib/site-style";
import { createAdminSupabase } from "@/lib/supabase/admin";

export type GalleryStudio = SiteLook & {
  brandName: string;
  logoUrl: string;
  /** Null while the studio's site is a draft, because clients can't open it yet. */
  sitePath: string | null;
};

/** Whose gallery this is and whether it asks for a password. Shown before unlocking, so it never says whom the gallery is for. */
export async function getGalleryDoor(shareSlug: string): Promise<{ studio: GalleryStudio | null; hasPassword: boolean } | null> {
  const supabase = createAdminSupabase();
  const { data: gallery, error } = await supabase.from("galleries").select("studio_id, password_hash").eq("share_slug", shareSlug).maybeSingle();
  if (error) throw new Error(`Gallery lookup failed: ${error.message}`);
  if (!gallery) return null;

  const [studio, settings] = await Promise.all([
    supabase.from("studios").select("slug, status").eq("id", gallery.studio_id).maybeSingle(),
    supabase.from("studio_settings").select("brand_name, logo_path, accent_color, background_color, heading_font, body_font").eq("studio_id", gallery.studio_id).maybeSingle(),
  ]);
  const failed = studio.error ?? settings.error;
  if (failed) throw new Error(`Gallery studio could not be loaded: ${failed.message}`);
  return {
    hasPassword: Boolean(gallery.password_hash),
    studio: settings.data && {
      brandName: settings.data.brand_name,
      logoUrl: settings.data.logo_path ? supabase.storage.from("studio-public-assets").getPublicUrl(settings.data.logo_path).data.publicUrl : "",
      accentColor: settings.data.accent_color,
      backgroundColor: settings.data.background_color,
      headingFont: settings.data.heading_font,
      bodyFont: settings.data.body_font,
      sitePath: studio.data?.status === "published" ? `/s/${studio.data.slug}` : null,
    },
  };
}
