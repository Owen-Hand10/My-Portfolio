import type { Metadata } from "next";
import { LightroomTray } from "@/components/workspace/lightroom-tray";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";
import styles from "@/components/workspace/workspace.module.css";
import { EDIT_SITE, getWorkspaceStudio, MANAGE_BOOKINGS } from "@/lib/studio-member";

export const metadata: Metadata = { title: "Lightroom" };

export default async function LightroomPage({ searchParams }: { searchParams: Promise<{ studioId?: string }> }) {
  const { supabase, studio } = await getWorkspaceStudio((await searchParams).studioId, "lightroom");
  const [pictures, galleries] = await Promise.all([
    supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("studio_id", studio.id),
    supabase.from("galleries").select("id, gallery_name").eq("studio_id", studio.id).neq("status", "archived").order("created_at", { ascending: false }),
  ]);
  if (pictures.error) throw new Error(`Pictures could not be counted: ${pictures.error.message}`);
  if (galleries.error) throw new Error(`Galleries could not be loaded: ${galleries.error.message}`);

  return <div className={styles.page}>
    <WorkspaceNav studio={studio} current="lightroom" />
    <main className={styles.main}>
      <div className={styles.head}><div><h1>Lightroom</h1><p>Export a finished photo and it appears here. Send it to your work or a client’s gallery.</p></div></div>
      <LightroomTray
        studioId={studio.id}
        workCount={pictures.count ?? 0}
        canEditWork={EDIT_SITE.includes(studio.role)}
        galleries={MANAGE_BOOKINGS.includes(studio.role) ? galleries.data.map((gallery) => ({ id: gallery.id, name: gallery.gallery_name })) : []}
      />
    </main>
  </div>;
}
