import type { Metadata } from "next";
import { WebsiteSettingsForm } from "@/components/website-settings-form";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";
import styles from "@/components/workspace/workspace.module.css";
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
          }}
        />
        : <p className={styles.empty}>Ask the studio owner for admin access to change the website.</p>}
    </main>
  </div>;
}
