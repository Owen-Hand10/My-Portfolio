"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type MouseEvent } from "react";
import { grow } from "@/components/studio/grow";
import { firstLine } from "@/components/studio/picture-stream";
import type { BookingStart, WorkItem } from "@/components/studio/studio-experience";
import type { StudioSite } from "@/lib/tenant";
import styles from "./site.module.css";

const PAGE_SIZE = 12;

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
        {alone ? <h1 style={{ fontSize: "clamp(40px, 7.4vw, 112px)" }}>Work</h1> : <h2>Work</h2>}
        {kinds.length > 1 && <div className={styles.filters} role="group" aria-label="Filter work">
          {["", ...kinds].map((kind) => <button key={kind} type="button" aria-pressed={filter === kind} onClick={() => { setFilter(kind); setShown(PAGE_SIZE); }}>{kind || "All"}</button>)}
        </div>}
      </div>
      {!items.length && <p className={styles.empty}>{addPicturesHref
        ? <>Your pictures will show here, and drift past as people scroll. <Link href={addPicturesHref}>Add your first picture</Link></>
        : "New work is on its way."}</p>}
      <div className={styles.grid}>{visible.slice(0, shown).map((item) => <button key={item.id} type="button" onClick={(event) => show(event, item)}>
        <span className={styles.thumb}><Image src={item.imageUrl} alt={item.altText} width={item.width} height={item.height} sizes="(max-width: 820px) 100vw, 58vw" /></span>
        <span className={styles.label}><b>{item.title}</b>{item.category && <span>{item.category}</span>}{item.description && <i>{firstLine(item.description)}</i>}</span>
      </button>)}</div>
      {visible.length > shown && <p style={{ marginTop: 48 }}><button type="button" className={styles.button} onClick={() => setShown(shown + PAGE_SIZE)}>Show more</button></p>}

      <dialog ref={dialog} className={styles.dialog} aria-labelledby="work-title" onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        {active && <div className={styles.dialogBody}>
          <Image src={active.imageUrl} alt={active.altText} width={active.width} height={active.height} sizes="(max-width: 820px) 94vw, 670px" />
          <div className={styles.dialogText}>
            <button type="button" className={styles.textButton} onClick={() => dialog.current?.close()}>Close</button>
            <h2 id="work-title">{active.title}</h2>
            {active.category && <p>{active.category}</p>}
            {active.description && <p>{active.description}</p>}
            <a href={bookPath} className={styles.button} onClick={(event) => {
              dialog.current?.close();
              onBook(event, { idea: `Something like “${active.title}”. ` });
            }}>Book something like this</a>
          </div>
        </div>}
      </dialog>
    </section>
  );
}
