"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { BookingPanel } from "@/components/studio/booking-panel";
import { CameraCover } from "@/components/studio/camera-cover";
import { startMotion } from "@/components/studio/motion";
import { Photo } from "@/components/studio/photo";
import { PictureStream } from "@/components/studio/picture-stream";
import { startScrollScene } from "@/components/studio/scroll-scene";
import { StudioNav } from "@/components/studio/studio-nav";
import { cover, markArriving, takeArriving, uncover, wantsLessMotion } from "@/components/studio/travel";
import { WorkSection } from "@/components/studio/work-section";
import { DEFAULT_FOCUS } from "@/lib/picture";
import { formatPrice } from "@/lib/style";
import type { StudioSite } from "@/lib/tenant";
import styles from "./site.module.css";

export type StudioView = "home" | "work" | "book";
/** The parts of the site the tabs lead to. */
export type Place = "home" | "work" | "sessions";
export type WorkItem = StudioSite["portfolio"][number];
/** What the visitor had already chosen when they pressed a booking button. */
export type BookingStart = { packageId?: string; idea?: string };

const STREAM_PICTURES = 3;
const PLACE_NAMES: Record<Place, string> = { home: "", work: "Work", sessions: "Sessions" };

/** Everything in a section but its heading, which the curtain already shows. */
function risingParts(place: Place) {
  return place === "home" ? [] : [...document.getElementById(place)?.children ?? []].slice(1);
}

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
  const curtain = useRef<HTMLDivElement>(null);
  const travelling = useRef(false);
  const [destination, setDestination] = useState<Place>(view === "work" ? "work" : "home");
  const router = useRouter();
  const pathname = usePathname();
  const homePath = basePath || "/";
  const pagePath = view === "work" ? `${basePath}/work` : homePath;
  const bookPath = `${basePath}/book`;
  // The booking panel has its own address, so it can be linked to and the back button closes it.
  const booking = pathname === bookPath;

  const { settings, packages, portfolio } = site;
  const hero = settings.homepageSections.find((section) => section.type === "hero");
  const featured = portfolio.filter((item) => item.featured && item.imageUrl);
  const opening = featured.length ? featured : portfolio.filter((item) => item.imageUrl);
  const lens = opening.find((item) => item.id === hero?.pictureId) ?? portfolio.find((item) => item.id === hero?.pictureId && item.imageUrl) ?? opening[0];
  // The picture already seen in the lens doesn't come past a second time, unless there are too few to choose from.
  const unseen = opening.filter((item) => item !== lens);
  const stream = (unseen.length >= STREAM_PICTURES ? unseen : opening).slice(0, STREAM_PICTURES);
  const portrait = portfolio.find((item) => item.imageUrl && item.height > item.width) ?? opening[0];
  const testimonial = site.testimonials[0];
  const workspace = (page: string) => `/dashboard/${page}?studioId=${site.id}`;

  useEffect(() => {
    if (view === "work" || !root.current) return;
    return startScrollScene(root.current);
  }, [view]);

  useEffect(() => root.current ? startMotion(root.current) : undefined, []);

  // Coming from another page of this site: the screen is already covered, so only the second half is left to play.
  useLayoutEffect(() => {
    const element = curtain.current;
    if (!element || !takeArriving()) return;
    element.hidden = false;
    void uncover(element, risingParts(view === "work" ? "work" : "home"));
  }, [view]);

  async function goTo(place: Place, from: HTMLElement) {
    if (travelling.current) return;
    const section = place === "home" ? null : document.getElementById(place);
    const elsewhere = view === "work" && place !== "work";
    const arrive = () => {
      window.scrollTo({ top: section ? section.getBoundingClientRect().top + window.scrollY : 0, behavior: "instant" });
      section?.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
    };
    const element = curtain.current;
    if (!element || wantsLessMotion()) {
      if (elsewhere && !section) router.push(homePath);
      else arrive();
      return;
    }
    travelling.current = true;
    try {
      flushSync(() => setDestination(place));
      await cover(element, from.getBoundingClientRect());
      if (elsewhere && !section) {
        markArriving();
        router.push(homePath);
        return;
      }
      arrive();
      await uncover(element, risingParts(place));
    } finally {
      travelling.current = false;
    }
  }

  function openBooking(event: MouseEvent<HTMLElement>, next: BookingStart = {}, from: HTMLElement = event.currentTarget) {
    event.preventDefault();
    pressed.current = from;
    setStart(next);
    if (!booking) window.history.pushState(null, "", bookPath);
  }

  return (
    <div ref={root} className={styles.site} style={style}>
      {site.isDraft && <p className={styles.draft}>Draft. Only your team can see it. <Link href={workspace("website")}>Edit or publish</Link></p>}
      <StudioNav site={site} view={view} isMember={isMember} inert={booking} workspace={workspace} onGo={goTo} onBook={openBooking} />

      <main inert={booking}>
        {view !== "work" && <>
          <CameraCover
            site={site}
            picture={lens}
            focus={hero?.pictureId === lens?.id && hero?.focus ? hero.focus : DEFAULT_FOCUS}
            about={{ title: hero?.title ?? "", body: hero?.body ?? "" }}
            writeAboutHref={isMember ? workspace("website") : null}
            bookPath={bookPath}
            onBook={openBooking}
          />
          {stream.length > 0 && <PictureStream pictures={stream} intro={hero?.eyebrow || "Come closer"} />}
        </>}

        <WorkSection site={site} alone={view === "work"} addPicturesHref={isMember ? workspace("work") : null} bookPath={bookPath} onBook={openBooking} />

        {packages.length > 0
          ? <section id="sessions" className={`${styles.sessions} ${styles.pad}`}>
            <h2 tabIndex={-1}>Sessions</h2>
            <div className={styles.sessionGrid}>{packages.map((item) => <a key={item.id} href={bookPath} data-rise className={styles.session} onClick={(event) => openBooking(event, { packageId: item.id })}>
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

        {testimonial && <figure data-rise className={`${styles.quote} ${styles.pad}`}>
          <blockquote className={styles.big}>“{testimonial.quote}”</blockquote>
          <figcaption>{[testimonial.clientName, testimonial.attribution].filter(Boolean).join(", ")}</figcaption>
        </figure>}

        <section className={`${styles.end} ${styles.pad}`}>
          <h2 data-rise>Let’s plan <span className={styles.soft}>your shoot.</span></h2>
          <a href={bookPath} className={styles.button} onClick={openBooking}>Book a shoot</a>
          <footer className={styles.footer}>
            <span>{settings.brandName}</span>
            {settings.contactEmail && <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>}
            <span>Made with Stillside</span>
          </footer>
        </section>
      </main>

      <div hidden aria-hidden="true" className={styles.curtainEdge} />
      <div ref={curtain} hidden aria-hidden="true" className={`${styles.curtain} ${styles.pad} ${destination === "work" ? styles.curtainWork : ""}`}>
        <span className={styles.curtainName}>{PLACE_NAMES[destination]}</span>
      </div>

      <BookingPanel
        site={site}
        open={booking}
        start={start}
        pressed={pressed}
        picture={portrait ? <Photo item={portrait} alt="" sizes="(max-width: 820px) 100vw, max(42vw, 67vh)" /> : null}
        onClose={() => window.history.pushState(null, "", pagePath)}
      />
    </div>
  );
}
