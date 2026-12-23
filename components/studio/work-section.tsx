"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { grow } from "@/components/studio/grow";
import { firstLine } from "@/components/studio/picture-stream";
import { PICTURE_QUALITY } from "@/lib/picture";
import type { BookingStart, WorkItem } from "@/components/studio/studio-experience";
import type { StudioSite } from "@/lib/tenant";
import styles from "./site.module.css";

const PAGE_SIZE = 12;
/** The first rows load right away, so they are there when someone jumps straight to the work. */
const READY = 4;

export function WorkSection({ site, alone, addPicturesHref, bookPath, onBook }: {
  site: StudioSite;
  /** On its own page the section starts at the top, under the menu. */
  alone: boolean;
  addPicturesHref: string | null;
  bookPath: string;
  onBook: (event: MouseEvent<HTMLElement>, start?: BookingStart, from?: HTMLElement) => void;
}) {
  const [filter, setFilter] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);
  const [active, setActive] = useState<WorkItem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const items = site.portfolio.filter((item) => item.imageUrl);
  const kinds = site.categories.map((category) => category.name).filter((name) => items.some((item) => item.category === name));
  const visible = filter ? items.filter((item) => item.category === filter) : items;

  if (!items.length && !addPicturesHref && !alone) return null;

  const position = active ? visible.indexOf(active) : -1;

  function step(by: number) {
    if (position >= 0) setActive(visible[(position + by + visible.length) % visible.length]);
  }

  function onKeys(event: KeyboardEvent) {
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  }

  function show(event: MouseEvent<HTMLButtonElement>, item: WorkItem) {
    const thumb = event.currentTarget.firstElementChild!.getBoundingClientRect();
    setActive(item);
    // The dialog's content is drawn on the next frame; it grows from the picture that was pressed.
    requestAnimationFrame(() => {
      const element = dialog.current;
      if (!element || element.open) return;
      element.showModal();
      grow(element, thumb, element.firstElementChild as HTMLElement | null);
    });
  }

  return (
    <section id="work" className={`${styles.work} ${styles.pad} ${alone ? styles.workAlone : ""}`}>
      <div className={styles.workHead}>
        {alone ? <h1 tabIndex={-1} style={{ fontSize: "clamp(40px, 7.4vw, 112px)" }}>Work</h1> : <h2 tabIndex={-1}>Work</h2>}
        {kinds.length > 1 && <div className={styles.filters} role="group" aria-label="Filter work">
          {["", ...kinds].map((kind) => <button key={kind} type="button" aria-pressed={filter === kind} onClick={() => { setFilter(kind); setShown(PAGE_SIZE); }}>{kind || "All"}</button>)}
        </div>}
      </div>
      {!items.length && <p className={styles.empty}>{addPicturesHref
        ? <>Your pictures will show here, and drift past as people scroll. <Link href={addPicturesHref}>Add your first picture</Link></>
        : "New work is on its way."}</p>}
      <div className={styles.grid}>{visible.slice(0, shown).map((item, index) => <button key={item.id} type="button" style={{ "--ratio": (item.width / item.height).toFixed(4) } as CSSProperties} onClick={(event) => show(event, item)}>
        <span className={styles.thumb}><Image src={item.imageUrl} alt={item.altText} width={item.width} height={item.height} quality={PICTURE_QUALITY} sizes={`(max-width: 820px) 94vw, min(94vw, ${Math.round(56 * item.width / item.height)}vw)`} loading={index < READY ? "eager" : "lazy"} /></span>
        <span className={styles.label}>{item.title && <b>{item.title}</b>}{item.category && <span>{item.category}</span>}{item.description && <i>{firstLine(item.description)}</i>}</span>
      </button>)}</div>
      {visible.length > shown && <p style={{ marginTop: 48 }}><button type="button" className={styles.button} onClick={() => setShown(shown + PAGE_SIZE)}>Show more</button></p>}

      <dialog ref={dialog} className={styles.viewer} aria-label="Picture" onKeyDown={onKeys} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        {active && <div className={styles.viewerBody}>
          <Image key={active.id} src={active.imageUrl} alt={active.altText} width={active.width} height={active.height} quality={PICTURE_QUALITY} sizes={`min(100vw, calc((100vh - 120px) * ${(active.width / active.height).toFixed(4)}))`} loading="eager" />
          <div className={styles.viewerBar}>
            <div className={styles.viewerText}>
              {active.title && <h2>{active.title}</h2>}
              {active.description && <p>{active.description}</p>}
            </div>
            {visible.length > 1 && <>
              <span aria-live="polite">{position + 1} of {visible.length}</span>
              <button type="button" className={styles.pill} aria-label="Previous picture" onClick={() => step(-1)}>←</button>
              <button type="button" className={styles.pill} aria-label="Next picture" onClick={() => step(1)}>→</button>
            </>}
            <a href={bookPath} className={styles.button} onClick={(event) => {
              dialog.current?.close();
              onBook(event, { idea: active.title ? `Something like “${active.title}”. ` : "" });
            }}>Book something like this</a>
          </div>
          <button type="button" className={`${styles.pill} ${styles.viewerClose}`} onClick={() => dialog.current?.close()}>Close</button>
        </div>}
      </dialog>
    </section>
  );
}
