import type { Metadata } from "next";
import { WebsiteSettingsForm } from "@/components/website-settings-form";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";
import styles from "@/components/workspace/workspace.module.css";
import { DEFAULT_FOCUS } from "@/lib/picture";
import { FALLBACK_SIZE } from "@/lib/tenant";
import { getWorkspaceStudio } from "@/lib/studio-member";

export const metadata: Metadata = { title: "Website" };

export default async function WebsiteSettingsPage({ searchParams }: { searchParams: Promise<{ studioId?: string }> }) {
  const { supabase, studio } = await getWorkspaceStudio((await searchParams).studioId, "website");
  const { data: settings, error } = await supabase
    .from("studio_settings")
    .select("brand_name, tagline, contact_email, accent_color, background_color, homepage_sections")
    .eq("studio_id", studio.id)
    .maybeSingle();
  if (error) throw new Error(`Could not load website settings: ${error.message}`);
  if (!settings) throw new Error("Studio website settings are missing.");

  const { data: pictures, error: picturesError } = await supabase
    .from("portfolio_items")
    .select("id, title, image_path, image_width, image_height")
    .eq("studio_id", studio.id)
    .eq("status", "published")
    .order("sort_order");
  if (picturesError) throw new Error(`Could not load pictures: ${picturesError.message}`);

  const sections: Array<Record<string, unknown> | null> = Array.isArray(settings.homepage_sections) ? settings.homepage_sections : [];
  const hero = sections.find((section) => section?.type === "hero");
  const heroText = (key: string) => typeof hero?.[key] === "string" ? hero[key] : "";

  return <div className={styles.page}>
    <WorkspaceNav studio={studio} current="website" />
    <main className={styles.main}>
      <div className={styles.head}><div><h1>Website</h1><p>The words and colors visitors see first. Pictures and sessions have their own pages.</p></div></div>
      {["owner", "admin"].includes(studio.role)
        ? <WebsiteSettingsForm
          studio={studio}
          canPublish={studio.role === "owner"}
          settings={{
            brandName: settings.brand_name,
            tagline: settings.tagline ?? "",
            contactEmail: settings.contact_email ?? "",
            accentColor: settings.accent_color,
            backgroundColor: settings.background_color,
            heroEyebrow: heroText("eyebrow"),
            heroTitle: heroText("title"),
            heroBody: heroText("body"),
            pictureId: heroText("pictureId"),
            focus: typeof hero?.focusX === "number" && typeof hero.focusY === "number" ? { x: hero.focusX, y: hero.focusY } : DEFAULT_FOCUS,
          }}
          pictures={pictures.filter((picture) => picture.image_path).map((picture) => ({
            id: picture.id,
            title: picture.title,
            imageUrl: supabase.storage.from("studio-public-assets").getPublicUrl(picture.image_path).data.publicUrl,
            altText: "",
            width: picture.image_width ?? FALLBACK_SIZE.width,
            height: picture.image_height ?? FALLBACK_SIZE.height,
          }))}
        />
        : <p className={styles.empty}>Ask the studio owner for admin access to change the website.</p>}
    </main>
  </div>;
}
