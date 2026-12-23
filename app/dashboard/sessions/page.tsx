import type { Metadata } from "next";
import { SessionsManager } from "@/components/workspace/sessions-manager";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";
import styles from "@/components/workspace/workspace.module.css";
import { EDIT_SITE, getWorkspaceStudio } from "@/lib/studio-member";

export const metadata: Metadata = { title: "Sessions" };

export default async function SessionsPage({ searchParams }: { searchParams: Promise<{ studioId?: string }> }) {
  const { supabase, studio } = await getWorkspaceStudio((await searchParams).studioId, "sessions");
  const { data, error } = await supabase.from("pricing_packages")
    .select("id, title, description, duration_label, price_cents, currency, status")
    .eq("studio_id", studio.id).neq("status", "archived").order("sort_order");
  if (error) throw new Error(`Sessions could not be loaded: ${error.message}`);

  return <div className={styles.page}>
    <WorkspaceNav studio={studio} current="sessions" />
    <main className={styles.main}>
      <div className={styles.head}><div><h1>Sessions</h1><p>What people can book, how long it takes and what it costs.</p></div></div>
      {EDIT_SITE.includes(studio.role)
        ? <SessionsManager studioId={studio.id} sessions={data.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description ?? "",
          duration: item.duration_label ?? "",
          priceCents: item.price_cents,
          currency: item.currency,
          visible: item.status === "published",
        }))} />
        : <p className={styles.empty}>Ask the studio owner for editing access to change the sessions.</p>}
    </main>
  </div>;
}
