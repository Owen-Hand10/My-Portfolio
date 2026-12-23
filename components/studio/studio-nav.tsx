"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { BookingStart, StudioView } from "@/components/studio/studio-experience";
import type { StudioSite } from "@/lib/tenant";
import styles from "./site.module.css";

const LINK_HEIGHT = 48;
const MENU_FRAME = 70;

export function StudioNav({ site, homePath, view, isMember, inert, workspace, onBook }: {
  site: StudioSite;
  homePath: string;
  view: StudioView;
  isMember: boolean;
  inert: boolean;
  workspace: (page: string) => string;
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

  function goTo(id: string) {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView();
  }

  const links = [
    ...(view === "work" ? [<Link key="home" href={homePath}>Home</Link>] : []),
    <button key="work" type="button" onClick={() => goTo("work")}>Work</button>,
    ...(site.packages.length ? [<button key="sessions" type="button" onClick={() => goTo("sessions")}>Sessions</button>] : []),
    <button key="book" type="button" onClick={(event) => { setOpen(false); onBook(event, {}, button.current ?? undefined); }}>Book a shoot</button>,
    ...(isMember ? [
      <Link key="planning" href={workspace("planning")}>Planning board</Link>,
      <Link key="dashboard" href="/dashboard">Your workspace</Link>,
    ] : []),
  ];

  return (
    <nav className={styles.nav} aria-label="Main" inert={inert}>
      <button type="button" data-book-button className={`${styles.pill} ${styles.pillAccent}`} onClick={onBook}>Book</button>
      {isMember && <div className={styles.wideOnly}><Link href={workspace("planning")} className={styles.pill}>Planning board</Link></div>}
      <div ref={menu} className={`${styles.menu} ${open ? styles.menuOpen : ""}`} style={{ "--menu-height": `${links.length * LINK_HEIGHT + MENU_FRAME}px` } as CSSProperties}>
        <button ref={button} type="button" className={styles.menuButton} aria-expanded={open} aria-controls="studio-menu" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
        <div id="studio-menu" className={styles.menuList}><p>{site.settings.brandName}</p>{links}</div>
      </div>
    </nav>
  );
}
