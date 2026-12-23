import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./workspace.module.css";

const pages = [
  { id: "overview", label: "Overview", href: "/dashboard" },
  { id: "work", label: "Work", href: "/dashboard/work" },
  { id: "lightroom", label: "Lightroom", href: "/dashboard/lightroom" },
  { id: "sessions", label: "Sessions", href: "/dashboard/sessions" },
  { id: "planning", label: "Planning board", href: "/dashboard/planning" },
  { id: "website", label: "Website", href: "/dashboard/website" },
] as const;

export function WorkspaceNav({ studio, current, children }: {
  studio?: { id: string; name: string; slug: string };
  current: (typeof pages)[number]["id"];
  children?: ReactNode;
}) {
  const query = studio ? `?studioId=${studio.id}` : "";
  return (
    <header className={styles.top}>
      <p className={styles.studioName}>{studio?.name ?? "Your studio"}</p>
      <nav aria-label="Workspace" className={styles.tabs}>
        {pages.map((page) => <Link key={page.id} href={page.href + query} aria-current={page.id === current ? "page" : undefined}>{page.label}</Link>)}
      </nav>
      <div className={styles.topEnd}>{studio && <Link href={`/s/${studio.slug}`} target="_blank">View site</Link>}{children}</div>
    </header>
  );
}
