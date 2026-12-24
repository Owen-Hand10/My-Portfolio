import type { Metadata } from "next";
import { LookForm } from "@/components/workspace/look-form";
import { Workspace } from "@/components/workspace/workspace";
import styles from "@/components/workspace/workspace.module.css";
import { getWorkspaceStudio } from "@/lib/studio-member";

export const metadata: Metadata = { title: "Customize" };

export default async function LookPage({ searchParams }: { searchParams: Promise<{ studioId?: string }> }) {
  const workspace = await getWorkspaceStudio((await searchParams).studioId, "look");

  return <Workspace workspace={workspace} current="look">
    <main className={styles.main}>
      <div className={styles.head}><div><h1>Customize</h1><p>How your dashboard looks to you. Visitors and the rest of your team don’t see it.</p></div></div>
      <LookForm saved={workspace.look} site={workspace.site} studioId={workspace.studio.id} />
    </main>
  </Workspace>;
}
