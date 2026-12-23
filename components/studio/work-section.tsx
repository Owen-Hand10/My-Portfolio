"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { closeInto, grow } from "@/components/studio/grow";
import { firstLine } from "@/components/studio/picture-stream";
import { placesIn, sendAway, settle } from "@/components/studio/motion";
import { Photo } from "@/components/studio/photo";
import { ZoomPicture } from "@/components/studio/zoom-picture";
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
  const [direction, setDirection] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const places = useRef<Map<Element, DOMRect> | null>(null);
  const items = site.portfolio.filter((item) => item.imageUrl);
  const kinds = site.categories.map((category) => category.name).filter((name) => items.some((item) => item.category === name));
  const visible = filter ? items.filter((item) => item.category === filter) : items;

  useLayoutEffect(() => {
    if (places.current) settle(grid.current, places.current);
    places.current = null;
  }, [filter]);

  if (!items.length && !addPicturesHref && !alone) return null;

  const position = active ? visible.indexOf(active) : -1;

  function step(by: number) {
    if (position < 0) return;
    sendAway(dialog.current?.querySelector<HTMLElement>("[data-zoom]"), by);
    setDirection(by);
    setActive(visible[(position + by + visible.length) % visible.length]);
  }

  function onKeys(event: KeyboardEvent) {
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  }

  function choose(kind: string) {
    places.current = placesIn(grid.current);
    setFilter(kind);
    setShown(PAGE_SIZE);
  }

  /** Back into the picture that is showing now, which may not be the one that was pressed. */
  function close() {
    closeInto(dialog.current, grid.current?.children[position]?.firstElementChild);
  }

  function show(event: MouseEvent<HTMLButtonElement>, item: WorkItem) {
    const thumb = event.currentTarget.firstElementChild!.getBoundingClientRect();
    setDirection(0);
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
          {["", ...kinds].map((kind) => <button key={kind} type="button" aria-pressed={filter === kind} onClick={() => choose(kind)}>{kind || "All"}</button>)}
        </div>}
      </div>
      {!items.length && <p className={styles.empty}>{addPicturesHref
        ? <>Your pictures will show here, and drift past as people scroll. <Link href={addPicturesHref}>Add your first picture</Link></>
        : "New work is on its way."}</p>}
      <div ref={grid} className={styles.grid}>{visible.slice(0, shown).map((item, index) => <button key={item.id} type="button" data-rise data-near style={{ "--ratio": (item.width / item.height).toFixed(4) } as CSSProperties} onClick={(event) => show(event, item)}>
        <span className={styles.thumb}><Photo item={item} sizes={`(max-width: 820px) 94vw, min(94vw, ${Math.round(43 * item.width / item.height)}vw, ${Math.round(770 * item.width / item.height)}px)`} loading={index < READY ? "eager" : "lazy"} /></span>
        <span className={styles.label}>{item.title && <b>{item.title}</b>}{item.category && <span>{item.category}</span>}{item.description && <i>{firstLine(item.description)}</i>}</span>
      </button>)}</div>
      {visible.length > shown && <p style={{ marginTop: 48 }}><button type="button" className={styles.button} onClick={() => setShown(shown + PAGE_SIZE)}>Show more</button></p>}

      <dialog ref={dialog} className={styles.viewer} aria-label="Picture" onKeyDown={onKeys} onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        {active && <div className={styles.viewerBody}>
          <ZoomPicture item={active} direction={direction} />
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
          <button type="button" className={`${styles.pill} ${styles.viewerClose}`} onClick={close}>Close</button>
        </div>}
      </dialog>
    </section>
  );
}
