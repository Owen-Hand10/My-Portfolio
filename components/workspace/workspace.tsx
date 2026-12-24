import Link from "next/link";
import type { ReactNode } from "react";
import { Camera } from "@/components/studio/camera";
import { lookStyle, showsCamera, type DashboardLook, type SiteColors } from "@/lib/dashboard-look";
import styles from "./workspace.module.css";

const pages = [
  { id: "overview", label: "Overview", href: "/dashboard" },
  { id: "work", label: "Work", href: "/dashboard/work" },
  { id: "lightroom", label: "Lightroom", href: "/dashboard/lightroom" },
  { id: "sessions", label: "Sessions", href: "/dashboard/sessions" },
  { id: "planning", label: "Planning board", href: "/dashboard/planning" },
  { id: "website", label: "Website", href: "/dashboard/website" },
] as const;

/** Every dashboard page: the bar at the top, and the look the person has chosen. */
export function Workspace({ workspace, current, end, children }: {
  workspace: { studio: { id: string; name: string; slug: string }; look: DashboardLook; site: SiteColors | null };
  current: (typeof pages)[number]["id"] | "look";
  /** Anything that belongs at the end of the bar. */
  end?: ReactNode;
  children: ReactNode;
}) {
  const { studio, look, site } = workspace;
  // The planning board is dark unless the person has chosen colors of their own.
  const isDark = current === "planning" && look.mode === "stillside";
  return <div data-workspace className={`${styles.page} ${isDark ? styles.dark : ""}`} style={lookStyle(look, site)}>
    <WorkspaceNav studio={studio} current={current} camera={showsCamera(look)}>{end}</WorkspaceNav>
    {children}
  </div>;
}

function WorkspaceNav({ studio, current, camera, children }: {
  studio: { id: string; name: string; slug: string };
  current: string;
  camera: boolean;
  children?: ReactNode;
}) {
  const query = `?studioId=${studio.id}`;
  return (
    <header data-workspace-top className={`${styles.top} ${camera ? styles.cover : ""}`}>
      <div className={styles.topCamera}><Camera sizes="74px" /></div>
      <p className={styles.studioName}>{studio.name}</p>
      <nav aria-label="Workspace" className={styles.tabs}>
        {pages.map((page) => <Link key={page.id} href={page.href + query} aria-current={page.id === current ? "page" : undefined}>{page.label}</Link>)}
      </nav>
      <div className={styles.topEnd}><Link href={`/dashboard/look${query}`} aria-current={current === "look" ? "page" : undefined}>Customize</Link><Link href={`/s/${studio.slug}`} target="_blank">View site</Link>{children}</div>
    </header>
  );
}
