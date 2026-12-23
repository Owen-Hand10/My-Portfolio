"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { BookingPanel } from "@/components/studio/booking-panel";
import { CameraCover } from "@/components/studio/camera-cover";
import { PictureStream } from "@/components/studio/picture-stream";
import { startScrollScene } from "@/components/studio/scroll-scene";
import { StudioNav } from "@/components/studio/studio-nav";
import { WorkSection } from "@/components/studio/work-section";
import { formatPrice, splitTone } from "@/lib/style";
import type { StudioSite } from "@/lib/tenant";
import styles from "./site.module.css";

export type StudioView = "home" | "work" | "book";
export type WorkItem = StudioSite["portfolio"][number];
/** What the visitor had already chosen when they pressed a booking button. */
export type BookingStart = { packageId?: string; idea?: string };

const MAX_STREAM_PICTURES = 6;

export function StudioExperience({ site, basePath, view, isMember, style }: {
  site: StudioSite;
  basePath: string;
  view: StudioView;
  isMember: boolean;
  style: CSSProperties;
}) {
  const root = useRef<HTMLDivElement>(null);
  const pressed = useRef<HTMLElement | null>(null);
  const [start, setStart] = useState<BookingStart>({});
  const pathname = usePathname();
  const homePath = basePath || "/";
  const pagePath = view === "work" ? `${basePath}/work` : homePath;
  const bookPath = `${basePath}/book`;
  // The booking panel has its own address, so it can be linked to and the back button closes it.
  const booking = pathname === bookPath;

  const { settings, packages, portfolio } = site;
  const hero = settings.homepageSections.find((section) => section.type === "hero");
  const featured = portfolio.filter((item) => item.featured && item.imageUrl);
  const stream = (featured.length ? featured : portfolio.filter((item) => item.imageUrl)).slice(0, MAX_STREAM_PICTURES);
  const portrait = portfolio.find((item) => item.imageUrl && item.height > item.width) ?? stream[0];
  const [statement, statementSoft] = splitTone(hero?.title ?? "");
  const testimonial = site.testimonials[0];
  const workspace = (page: string) => `/dashboard/${page}?studioId=${site.id}`;

  useEffect(() => {
    if (view === "work" || !root.current) return;
    return startScrollScene(root.current);
  }, [view]);

  function openBooking(event: MouseEvent<HTMLElement>, next: BookingStart = {}, from: HTMLElement = event.currentTarget) {
    event.preventDefault();
    pressed.current = from;
    setStart(next);
    if (!booking) window.history.pushState(null, "", bookPath);
  }

  return (
    <div ref={root} className={styles.site} style={style}>
      {site.isDraft && <p className={styles.draft}>Draft. Only your team can see it. <Link href={workspace("website")}>Edit or publish</Link></p>}
      <StudioNav site={site} homePath={homePath} view={view} isMember={isMember} inert={booking} workspace={workspace} onBook={openBooking} />

      <main inert={booking}>
        {view !== "work" && <>
          <CameraCover site={site} picture={stream[0]} bookPath={bookPath} onBook={openBooking} />
          {(statement || hero?.body) && <section className={`${styles.statement} ${styles.pad}`}>
            <p className={styles.big}>{statement} {statementSoft && <span className={styles.soft}>{statementSoft}</span>}</p>
            {hero?.body && <p>{hero.body}</p>}
          </section>}
          {stream.length > 0 && <PictureStream pictures={stream} intro={hero?.eyebrow || "Come closer"} />}
        </>}

        <WorkSection site={site} alone={view === "work"} addPicturesHref={isMember ? workspace("work") : null} bookPath={bookPath} onBook={openBooking} />

        {packages.length > 0
          ? <section id="sessions" className={`${styles.sessions} ${styles.pad}`}>
            <h2>Sessions</h2>
            <div className={styles.sessionGrid}>{packages.map((item) => <a key={item.id} href={bookPath} className={styles.session} onClick={(event) => openBooking(event, { packageId: item.id })}>
              <h3>{item.title}</h3>
              {item.description && <p>{item.description}</p>}
              <b>{formatPrice(item.priceCents, item.currency)}</b>
              <span>Pick a day</span>
            </a>)}</div>
          </section>
          : isMember && <section className={`${styles.sessions} ${styles.pad}`}>
            <h2>Sessions</h2>
            <p className={styles.empty}>Your sessions and prices will show here. <Link href={workspace("sessions")}>Add your first session</Link></p>
          </section>}

        {testimonial && <figure className={`${styles.quote} ${styles.pad}`}>
          <blockquote className={styles.big}>“{testimonial.quote}”</blockquote>
          <figcaption>{[testimonial.clientName, testimonial.attribution].filter(Boolean).join(", ")}</figcaption>
        </figure>}

        <section className={`${styles.end} ${styles.pad}`}>
          <h2>Let’s plan <span className={styles.soft}>your shoot.</span></h2>
          <a href={bookPath} className={styles.button} onClick={openBooking}>Book a shoot</a>
          <footer className={styles.footer}>
            <span>{settings.brandName}</span>
            {settings.contactEmail && <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>}
            <span>Made with Stillside</span>
          </footer>
        </section>
      </main>

      <BookingPanel
        site={site}
        open={booking}
        start={start}
        pressed={pressed}
        picture={portrait ? <Image src={portrait.imageUrl} alt="" width={portrait.width} height={portrait.height} sizes="(max-width: 820px) 100vw, 42vw" /> : null}
        onClose={() => window.history.pushState(null, "", pagePath)}
      />
    </div>
  );
}
