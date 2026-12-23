"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { BookingStart, Place, StudioView } from "@/components/studio/studio-experience";
import type { StudioSite } from "@/lib/tenant";
import styles from "./site.module.css";

const LINK_HEIGHT = 48;
const MENU_FRAME = 70;

export function StudioNav({ site, view, isMember, inert, workspace, onGo, onBook }: {
  site: StudioSite;
  view: StudioView;
  isMember: boolean;
  inert: boolean;
  workspace: (page: string) => string;
  /** Moves to a part of the site, growing out of the button that was pressed. */
  onGo: (place: Place, from: HTMLElement) => void;
  onBook: (event: MouseEvent<HTMLElement>, start?: BookingStart, from?: HTMLElement) => void;
}) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function goFromMenu(place: Place) {
    setOpen(false);
    if (menu.current) onGo(place, menu.current);
  }

  const links = [
    <button key="home" type="button" onClick={() => goFromMenu("home")}>Home</button>,
    <button key="work" type="button" onClick={() => goFromMenu("work")}>Work</button>,
    ...(site.packages.length ? [<button key="sessions" type="button" onClick={() => goFromMenu("sessions")}>Sessions</button>] : []),
    <button key="book" type="button" onClick={(event) => { setOpen(false); onBook(event, {}, button.current ?? undefined); }}>Book a shoot</button>,
    ...(isMember ? [
      <Link key="planning" href={workspace("planning")}>Planning board</Link>,
      <Link key="dashboard" href="/dashboard">Your workspace</Link>,
    ] : []),
  ];

  return (
    <nav className={styles.nav} aria-label="Main" inert={inert}>
      {site.portfolio.length > 0 && view !== "work" && <button type="button" className={styles.pill} onClick={(event) => onGo("work", event.currentTarget)}>Work</button>}
      {site.packages.length > 0 && <div className={styles.wideOnly}><button type="button" className={styles.pill} onClick={(event) => onGo("sessions", event.currentTarget)}>Sessions</button></div>}
      <button type="button" data-book-button className={`${styles.pill} ${styles.pillAccent}`} onClick={onBook}>Book</button>
      <div ref={menu} className={`${styles.menu} ${open ? styles.menuOpen : ""}`} style={{ "--menu-height": `${links.length * LINK_HEIGHT + MENU_FRAME}px` } as CSSProperties}>
        <button ref={button} type="button" className={styles.menuButton} aria-expanded={open} aria-controls="studio-menu" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
        <div id="studio-menu" className={styles.menuList}><p>{site.settings.brandName}</p>{links}</div>
      </div>
    </nav>
  );
}
