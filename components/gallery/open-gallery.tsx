"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDownToLine, Heart } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type TouchEvent } from "react";
import { SavePictures, saveWay, type Savable, type SaveWay } from "@/components/gallery/save-pictures";
import { useFavorites } from "@/components/gallery/use-favorites";
import { closeInto, grow } from "@/components/studio/grow";
import { GrowMenu } from "@/components/studio/grow-menu";
import { sendAway } from "@/components/studio/motion";
import { Photo } from "@/components/studio/photo";
import { wholeSizes, ZoomPicture } from "@/components/studio/zoom-picture";
import type { GalleryStudio } from "@/lib/gallery-studio";
import { splitParts, ZIP_PART } from "@/lib/download-parts";
import { GALLERY_PREVIEW_EDGE } from "@/lib/picture";
import { textWidth } from "@/lib/style";
import site from "@/components/studio/site.module.css";
import styles from "./gallery.module.css";

type GalleryPhoto = { id: string; url: string; downloadUrl: string; alt: string; size: number; width: number | null; height: number | null };
export type GalleryPayload = { name: string; photos: GalleryPhoto[]; downloadsEnabled: boolean };

/** The first rows load right away. */
const READY = 4;
const NOTE_MS = 5000;
/** How far a finger travels before it counts as turning to the next picture. */
const SWIPE = 50;

export function OpenGallery({ slug, gallery, studio, isSample }: { slug: string; gallery: GalleryPayload; studio: GalleryStudio | null; isSample: boolean }) {
  const [note, setNote] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  // The pictures being looked through stay the same while the viewer is open, even when one loses its heart.
  const [viewing, setViewing] = useState<{ ids: string[]; at: number } | null>(null);
  const [direction, setDirection] = useState(0);
  // Shapes of photos added before sizes were kept, learned as each one loads.
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState<{ pictures: Savable[]; way: SaveWay } | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const work = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const { favorites, toggle } = useFavorites(slug, isSample, setNote);

  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), NOTE_MS);
    return () => clearTimeout(timer);
  }, [note]);

  const pictures = gallery.photos.map((photo, index) => {
    const ratio = photo.width && photo.height ? photo.width / photo.height : ratios[photo.id] ?? 1.5;
    return {
      ...photo,
      number: index + 1,
      imageUrl: photo.url,
      altText: photo.alt,
      ratio,
      width: photo.width ?? Math.round(GALLERY_PREVIEW_EDGE * Math.min(1, ratio)),
      height: photo.height ?? Math.round(GALLERY_PREVIEW_EDGE / Math.max(1, ratio)),
      sized: Boolean(photo.width && photo.height),
      favorite: favorites.includes(photo.id),
    };
  });
  type Picture = typeof pictures[number];
  const chosen = pictures.filter((picture) => picture.favorite);
  const visible = onlyFavorites ? chosen : pictures;
  const total = pictures.length;
  const brand = studio?.brandName ?? "Stillside";
  const around = (by: number) => viewing ? pictures.find(({ id }) => id === viewing.ids[(viewing.at + by + viewing.ids.length) % viewing.ids.length]) : undefined;
  const active = around(0);

  const step = useCallback((by: number) => {
    sendAway(dialog.current?.querySelector<HTMLElement>("[data-zoom]"), by);
    setDirection(by);
    setViewing((current) => current && { ...current, at: (current.at + by + current.ids.length) % current.ids.length });
  }, []);

  function show(event: MouseEvent<HTMLButtonElement>, at: number) {
    const from = event.currentTarget.getBoundingClientRect();
    setDirection(0);
    setViewing({ ids: visible.map(({ id }) => id), at });
    // The dialog's content is drawn on the next frame; it grows from the picture that was pressed.
    requestAnimationFrame(() => {
      const element = dialog.current;
      if (!element || element.open) return;
      element.showModal();
      grow(element, from, element.firstElementChild as HTMLElement | null);
    });
  }

  /** Back into the picture that is showing now, if the list still has it. */
  function close() {
    const at = visible.findIndex(({ id }) => id === active?.id);
    closeInto(dialog.current, work.current?.querySelectorAll("[data-near]")[at]);
  }

  function endTouch(event: TouchEvent<HTMLDivElement>) {
    const start = touch.current;
    touch.current = null;
    // A picture that is zoomed in is wider than its frame, and the finger is moving it around instead.
    const frame = event.currentTarget.querySelector("button");
    if (!start || !frame || frame.scrollWidth > frame.clientWidth || frame.scrollHeight > frame.clientHeight) return;
    const across = event.changedTouches[0].clientX - start.x;
    const down = event.changedTouches[0].clientY - start.y;
    if (Math.abs(across) > SWIPE && Math.abs(across) > Math.abs(down) * 1.5) step(across < 0 ? 1 : -1);
  }

  // The links work as they are where a plain download is enough; otherwise a panel takes the visitor through it.
  function savePicture(event: MouseEvent, picture: Savable) {
    if (isSample || saveWay() !== "share") return;
    event.preventDefault();
    setSaving({ pictures: [picture], way: "share" });
  }

  function saveAll(event: MouseEvent) {
    const way = saveWay();
    if (way === "zips" && splitParts(pictures, ZIP_PART).length === 1) return;
    event.preventDefault();
    setSaving({ pictures, way });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNote("Link copied.");
    } catch {
      setNote("This browser can’t copy the link. Copy it from the address bar.");
    }
  }

  function toggleOnlyFavorites() {
    setOnlyFavorites(!onlyFavorites);
    work.current?.scrollIntoView({ block: "start" });
  }

  const heart = (picture: Picture, className: string, withWord = false) => <button type="button" className={className} aria-pressed={picture.favorite} aria-label={`Favorite: ${picture.alt}`} onClick={() => void toggle(picture.id)}>
    <Heart size={19} aria-hidden fill={picture.favorite ? "currentColor" : "none"} />{withWord && <span>Favorite</span>}
  </button>;
  const downloadAll = gallery.downloadsEnabled && !isSample && total > 0 ? `/api/gallery/${encodeURIComponent(slug)}/download-all` : null;
  const message = <p role="status" className={note ? styles.note : site.hiddenText}>{note}</p>;

  return (
    <>
      <nav className={site.nav} aria-label="Gallery">
        {total > 0 && <button type="button" className={`${site.pill} ${site.pillAccent}`} onClick={toggleOnlyFavorites}>{onlyFavorites ? "All pictures" : `Favorites ${chosen.length}`}</button>}
        <GrowMenu id="gallery-menu" title={brand}>{(close) => [
          ...(downloadAll ? [<a key="download" href={downloadAll} onClick={(event) => { close(); saveAll(event); }}>Download all</a>] : []),
          <button key="copy" type="button" onClick={() => { close(); void copyLink(); }}>Copy link</button>,
          ...(studio?.sitePath ? [
            <Link key="site" href={studio.sitePath}>Visit the site</Link>,
            <Link key="book" href={`${studio.sitePath}/book`}>Book a shoot</Link>,
          ] : []),
        ]}</GrowMenu>
      </nav>

      <main>
        <header className={`${styles.cover} ${site.pad}`}>
          <div className={styles.brand}>{studio?.logoUrl ? <Image src={studio.logoUrl} alt={brand} width={160} height={40} unoptimized /> : brand}</div>
          <h1 ref={title} tabIndex={-1} style={{ "--name-width": textWidth(gallery.name).toFixed(2) } as CSSProperties}>{gallery.name}</h1>
          <p>{total === 0
            ? <>Your pictures are on their way. <span className={site.soft}>Come back to this link soon.</span></>
            : <>{total === 1 ? "One picture" : `${total} pictures`} by {brand}. <span className={site.soft}>Tap a heart to keep a favorite.</span></>}</p>
        </header>

        {total > 0 && <section ref={work} aria-label="Pictures" className={`${site.work} ${site.pad} ${styles.pictures}`}>
          <div className={styles.head}>
            <div className={site.filters} role="group" aria-label="Show">
              <button type="button" aria-pressed={!onlyFavorites} onClick={() => setOnlyFavorites(false)}>All {total}</button>
              <button type="button" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(true)}>Favorites {chosen.length}</button>
            </div>
            {downloadAll && <a href={downloadAll} className={styles.quiet} onClick={saveAll}><ArrowDownToLine size={18} aria-hidden />Download all</a>}
          </div>
          {!visible.length && <p className={site.empty}>Nothing here yet. Tap the heart on a picture and it will wait for you here.</p>}
          <div key={String(onlyFavorites)} className={styles.grid}>{visible.map((picture, index) => <div key={picture.id} data-rise data-near className={styles.tile} style={{ "--ratio": picture.ratio.toFixed(4) } as CSSProperties}>
            <button type="button" className={styles.look} onClick={(event) => show(event, index)}>
              <Photo
                item={picture}
                sizes={`(max-width: 820px) 94vw, min(94vw, ${Math.round(43 * picture.ratio)}vw, ${Math.round(770 * picture.ratio)}px)`}
                loading={index < READY ? "eager" : "lazy"}
                onLoad={(event) => {
                  const { naturalWidth, naturalHeight } = event.currentTarget;
                  if (!picture.sized && naturalWidth) setRatios((known) => known[picture.id] ? known : { ...known, [picture.id]: naturalWidth / naturalHeight });
                }}
                onError={() => setNote("Some pictures didn’t load. Refresh the page to open the gallery again.")}
              />
            </button>
            <div className={styles.actions}>
              {gallery.downloadsEnabled && <a href={picture.downloadUrl} onClick={(event) => savePicture(event, picture)} className={`${styles.round} ${styles.onHover}`} aria-label={`Download: ${picture.alt}`}><ArrowDownToLine size={19} aria-hidden /></a>}
              {heart(picture, styles.round)}
            </div>
          </div>)}</div>
        </section>}

        {studio?.sitePath && total > 0 && <section className={`${site.end} ${site.pad}`}>
          <h2>Until <span className={site.soft}>next time.</span></h2>
          <Link href={`${studio.sitePath}/book`} className={site.button}>Book a shoot</Link>
        </section>}
        <footer className={`${site.footer} ${site.pad} ${styles.foot}`}><span>{brand}</span>{studio && <span>Made with Stillside</span>}</footer>
      </main>

      <dialog
        ref={dialog}
        className={site.viewer}
        aria-label="Picture"
        onClose={() => setViewing(null)}
        onCancel={(event) => { event.preventDefault(); close(); }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
      >
        {viewing && active && <div className={site.viewerBody}>
          <div
            className={styles.swipe}
            onTouchStart={(event) => { touch.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }}
            onTouchEnd={endTouch}
          >
            <ZoomPicture item={active} direction={direction} />
            {/* The neighbours wait ready, so turning to them shows no gap. */}
            {viewing.ids.length > 1 && [around(1), around(-1)].map((next, side) => next && <Photo key={side} item={next} alt="" hidden loading="eager" sizes={wholeSizes(next.ratio)} />)}
          </div>
          <div className={`${site.viewerBar} ${styles.bar}`}>
            {viewing.ids.length > 1 && <>
              <span aria-live="polite">{viewing.at + 1} of {viewing.ids.length}</span>
              <button type="button" className={site.pill} aria-label="Previous picture" onClick={() => step(-1)}>←</button>
              <button type="button" className={site.pill} aria-label="Next picture" onClick={() => step(1)}>→</button>
            </>}
            <div className={styles.choices}>
              {gallery.downloadsEnabled && <a href={active.downloadUrl} onClick={(event) => savePicture(event, active)} className={site.pill} aria-label={`Download: ${active.alt}`}><ArrowDownToLine size={19} aria-hidden /><span>Download</span></a>}
              {heart(active, `${site.pill} ${styles.pick}`, true)}
            </div>
          </div>
          <button type="button" className={`${site.pill} ${site.viewerClose}`} onClick={close}>Close</button>
          {message}
        </div>}
      </dialog>
      {saving && <SavePictures {...saving} name={gallery.name} zipUrl={`/api/gallery/${encodeURIComponent(slug)}/download-all`} onClose={() => setSaving(null)} />}
      {!viewing && message}
    </>
  );
}
