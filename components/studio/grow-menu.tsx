"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import styles from "./site.module.css";

const LINK_HEIGHT = 48;
const MENU_FRAME = 70;

/** The button in the top right corner that grows into a list. */
export function GrowMenu({ id, title, children }: {
  id: string;
  title: string;
  /** The entries. `close` folds the list away. */
  children: (close: () => void) => ReactElement[];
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

  const links = children(() => setOpen(false));

  return (
    <div ref={menu} data-menu className={`${styles.menu} ${open ? styles.menuOpen : ""}`} style={{ "--menu-height": `${links.length * LINK_HEIGHT + MENU_FRAME}px` } as CSSProperties}>
      <button ref={button} type="button" className={styles.menuButton} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      <div id={id} className={styles.menuList}><p>{title}</p>{links.map((link, index) => <div key={link.key ?? index} className={styles.menuLink} style={{ "--order": index } as CSSProperties}>{link}</div>)}</div>
    </div>
  );
}
