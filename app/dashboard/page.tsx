import type { Metadata } from "next";
import Link from "next/link";
import { DayBoard } from "@/components/workspace/day-board";
import { GalleriesPanel, type Gallery } from "@/components/workspace/galleries-panel";
import { RequestList } from "@/components/workspace/request-list";
import { SignOutButton } from "@/components/workspace/sign-out-button";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";
import styles from "@/components/workspace/workspace.module.css";
import { UNTITLED } from "@/lib/picture";
import { getWorkspaceStudio, MANAGE_BOOKINGS } from "@/lib/studio-member";
import { getUnavailableDays, todayIn } from "@/lib/tenant";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ studioId?: string }> }) {
  const { supabase, studio, studios } = await getWorkspaceStudio((await searchParams).studioId);
  const today = todayIn(studio.timezone);
  const canAnswer = MANAGE_BOOKINGS.includes(studio.role);
  const count = (table: string) => supabase.from(table).select("id", { count: "exact", head: true }).eq("studio_id", studio.id);

  const [settings, pictures, unnamed, sessions, bookings, galleries, closed] = await Promise.all([
    supabase.from("studio_settings").select("contact_email, homepage_sections").eq("studio_id", studio.id).single(),
    count("portfolio_items").neq("status", "archived"),
    count("portfolio_items").neq("status", "archived").eq("title", UNTITLED),
    count("pricing_packages").eq("status", "published"),
    supabase.from("bookings").select("id, client_name, session_type, booking_date, preferred_time, location, status")
      .eq("studio_id", studio.id).in("status", ["pending", "confirmed"]).gte("booking_date", today).order("booking_date").limit(200),
    supabase.from("galleries").select("id, gallery_name, share_slug, downloads_enabled, view_count, created_at, photos!photos_gallery_studio_fkey(id, download_count, favorite_count, alt_text)").eq("studio_id", studio.id).order("created_at", { ascending: false }),
    getUnavailableDays(supabase, studio.id),
  ]);
  const failed = [settings, pictures, unnamed, sessions, bookings, galleries].find((result) => result.error);
  if (failed?.error) throw new Error(`The overview could not be loaded: ${failed.error.message}`);

  const sections: Array<Record<string, unknown> | null> = Array.isArray(settings.data?.homepage_sections) ? settings.data.homepage_sections : [];
  const hero = sections.find((section) => section?.type === "hero");
  const to = (page: string) => `/dashboard/${page}?studioId=${studio.id}`;
  const steps = [
    { done: Boolean(pictures.count), label: "Add your pictures", href: to("work") },
    { done: Boolean(hero?.title && hero.body), label: "Write a few words about yourself", href: to("website") },
    { done: Boolean(hero?.pictureId), label: "Choose the picture in the camera", href: to("website") },
    { done: Boolean(pictures.count) && !unnamed.count, label: unnamed.count ? `Name your pictures (${unnamed.count} left)` : "Name your pictures", href: to("work") },
    { done: Boolean(sessions.count), label: "Add a session people can book", href: to("sessions") },
    { done: Boolean(settings.data?.contact_email), label: "Add your contact email", href: to("website") },
    { done: studio.status === "published", label: "Publish your site", href: to("website") },
  ];
  const left = steps.filter((step) => !step.done).length;
  const requests = (bookings.data ?? []).map((item) => ({
    id: item.id, name: item.client_name, session: item.session_type, date: item.booking_date, time: item.preferred_time, place: item.location, status: item.status,
  }));

  return <div className={styles.page}>
    <WorkspaceNav studio={studio} current="overview"><SignOutButton /></WorkspaceNav>
    <main className={styles.main}>
      <div className={styles.head}><h1>Overview</h1>
        {studios.length > 1 && <nav aria-label="Your studios" className={styles.actions}>{studios.map((item) => <Link key={item.id} href={`/dashboard?studioId=${item.id}`} aria-current={item.id === studio.id ? "page" : undefined} className={styles.quietButton}>{item.name}</Link>)}</nav>}
      </div>
      {left > 0 && <section className={styles.finish}>
        <h2>{left} {left === 1 ? "step" : "steps"} left before your site is ready</h2>
        <ol>{steps.map((step) => <li key={step.label}>{step.done
          ? <span><i aria-hidden="true">✓</i><s>{step.label}</s><span className={styles.hiddenText}> done</span></span>
          : <Link href={step.href}><i aria-hidden="true" />{step.label}</Link>}</li>)}</ol>
      </section>}
      <div className={styles.overview}>
        <RequestList studioId={studio.id} requests={requests} canAnswer={canAnswer} />
        <DayBoard studioId={studio.id} today={today} requests={requests} closed={closed} canEdit={["owner", "admin"].includes(studio.role)} />
      </div>
      <GalleriesPanel studioId={studio.id} studioName={studio.name} galleries={(galleries.data ?? []) as Gallery[]} />
    </main>
  </div>;
}
