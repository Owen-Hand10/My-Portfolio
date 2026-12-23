"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { GrowMenu } from "@/components/studio/grow-menu";
import type { BookingStart, Place, StudioView } from "@/components/studio/studio-experience";
import type { StudioSite } from "@/lib/tenant";
import styles from "./site.module.css";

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
  return (
    <nav className={styles.nav} aria-label="Main" inert={inert}>
      {site.portfolio.length > 0 && view !== "work" && <button type="button" className={styles.pill} onClick={(event) => onGo("work", event.currentTarget)}>Work</button>}
      {site.packages.length > 0 && <div className={styles.wideOnly}><button type="button" className={styles.pill} onClick={(event) => onGo("sessions", event.currentTarget)}>Sessions</button></div>}
      <button type="button" data-book-button className={`${styles.pill} ${styles.pillAccent}`} onClick={onBook}>Book</button>
      <GrowMenu id="studio-menu" title={site.settings.brandName}>{(close) => {
        // What opens next grows out of the menu, or out of its button.
        const go = (place: Place, from: HTMLElement) => {
          close();
          onGo(place, from.closest<HTMLElement>("[data-menu]") ?? from);
        };
        return [
          <button key="home" type="button" onClick={(event) => go("home", event.currentTarget)}>Home</button>,
          <button key="work" type="button" onClick={(event) => go("work", event.currentTarget)}>Work</button>,
          ...(site.packages.length ? [<button key="sessions" type="button" onClick={(event) => go("sessions", event.currentTarget)}>Sessions</button>] : []),
          <button key="book" type="button" onClick={(event) => { close(); onBook(event, {}, event.currentTarget.closest("[data-menu]")?.querySelector("button") ?? undefined); }}>Book a shoot</button>,
          ...(isMember ? [
            <Link key="planning" href={workspace("planning")}>Planning board</Link>,
            <Link key="dashboard" href="/dashboard">Your workspace</Link>,
          ] : []),
        ];
      }}</GrowMenu>
    </nav>
  );
}
