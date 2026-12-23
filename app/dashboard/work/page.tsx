import type { Metadata } from "next";
import { WorkManager } from "@/components/workspace/work-manager";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";
import styles from "@/components/workspace/workspace.module.css";
import { EDIT_SITE, getWorkspaceStudio } from "@/lib/studio-member";
import { FALLBACK_SIZE } from "@/lib/tenant";

export const metadata: Metadata = { title: "Work" };

export default async function WorkPage({ searchParams }: { searchParams: Promise<{ studioId?: string }> }) {
  const { supabase, studio } = await getWorkspaceStudio((await searchParams).studioId, "work");
  const [items, categories] = await Promise.all([
    supabase.from("portfolio_items").select("id, title, description, alt_text, image_path, image_width, image_height, featured, status, category_id").eq("studio_id", studio.id).neq("status", "archived").order("sort_order"),
    supabase.from("portfolio_categories").select("id, name").eq("studio_id", studio.id).order("sort_order"),
  ]);
  if (items.error) throw new Error(`Pictures could not be loaded: ${items.error.message}`);
  if (categories.error) throw new Error(`Picture types could not be loaded: ${categories.error.message}`);
  const names = new Map(categories.data.map((category) => [category.id, category.name as string]));
  const bucket = supabase.storage.from("studio-public-assets");

  return <div className={styles.page}>
    <WorkspaceNav studio={studio} current="work" />
    <main className={styles.main}>
      <div className={styles.head}><div><h1>Work</h1><p>The pictures on your site, in the order visitors see them.</p></div></div>
      {EDIT_SITE.includes(studio.role)
        ? <WorkManager
          studioId={studio.id}
          categories={[...names.values()]}
          pictures={items.data.map((item) => ({
            id: item.id,
            title: item.title,
            description: item.description ?? "",
            altText: item.alt_text,
            category: names.get(item.category_id) ?? "",
            featured: item.featured,
            visible: item.status === "published",
            url: bucket.getPublicUrl(item.image_path).data.publicUrl,
            width: item.image_width ?? FALLBACK_SIZE.width,
            height: item.image_height ?? FALLBACK_SIZE.height,
          }))}
        />
        : <p className={styles.empty}>Ask the studio owner for editing access to change the pictures.</p>}
    </main>
  </div>;
}
