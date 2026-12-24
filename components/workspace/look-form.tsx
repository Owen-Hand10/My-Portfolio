"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { Camera } from "@/components/studio/camera";
import { send, useSave } from "@/components/workspace/use-save";
import { DEFAULT_LOOK, LOOK_CORNERS, LOOK_FONTS, lookStyle, showsCamera, type DashboardLook, type SiteColors } from "@/lib/dashboard-look";
import { fontStack } from "@/lib/site-style";
import styles from "./workspace.module.css";

const MODES: Array<{ mode: DashboardLook["mode"]; title: string; text: string }> = [
  { mode: "site", title: "Match my website", text: "Your website’s colors, fonts and camera. It follows along when you change them." },
  { mode: "own", title: "My own look", text: "Pick the colors, font and corners yourself." },
  { mode: "stillside", title: "Stillside", text: "The look your dashboard came with." },
];
const PALETTES = [
  { name: "Graphite", background: "#17171b", accent: "#ffe94a" },
  { name: "Midnight", background: "#121b3f", accent: "#ffb020" },
  { name: "Forest", background: "#10241c", accent: "#9be15d" },
  { name: "Clay", background: "#f3e4d7", accent: "#b5401c" },
  { name: "Blush", background: "#f7dfe3", accent: "#9d174d" },
  { name: "Mist", background: "#dfe8ec", accent: "#0f5e6e" },
];
/** Every variable a look can set, so the ones it leaves out can be cleared. */
const VARIABLES = Object.keys(lookStyle({ ...DEFAULT_LOOK, mode: "own" }, null));

/** A small drawing of the dashboard in one look. */
function Mini({ look, site }: { look: DashboardLook; site: SiteColors | null }) {
  return <span className={`${styles.page} ${styles.mini}`} style={lookStyle(look, site)} aria-hidden="true">
    <span className={`${styles.miniTop} ${showsCamera(look) ? styles.cover : ""}`}><span className={styles.topCamera}><Camera sizes="30px" /></span><i /><i /><i /></span>
    <span className={styles.miniBody}><span data-surface>Aa<em /></span><span data-surface>31<em /></span></span>
  </span>;
}

/** Chooses the dashboard's look. The page around the form shows each choice right away; saving keeps it. */
export function LookForm({ saved, site, studioId }: { saved: DashboardLook; site: SiteColors | null; studioId: string }) {
  const { busy, message, save } = useSave();
  const [look, setLook] = useState(saved);
  const form = useRef<HTMLFormElement>(null);
  const isChanged = JSON.stringify(look) !== JSON.stringify(saved);
  const change = (fields: Partial<DashboardLook>) => setLook((current) => ({ ...current, ...fields }));

  useLayoutEffect(() => {
    const page = form.current?.closest<HTMLElement>("[data-workspace]");
    if (!page) return;
    const style = lookStyle(look, site);
    for (const name of VARIABLES) page.style.setProperty(name, style[name as `--${string}`] ?? "");
    page.querySelector("[data-workspace-top]")?.classList.toggle(styles.cover, showsCamera(look));
  }, [look, site]);

  return <form ref={form} onSubmit={(event) => { event.preventDefault(); void save(() => send("/api/admin/look", "PUT", { look }), "Saved."); }}>
    <div className={styles.looks} role="radiogroup" aria-label="Look">
      {MODES.map(({ mode, title, text }) => <label key={mode} className={`${styles.sheet} ${styles.look}`}>
        <input type="radio" name="mode" value={mode} checked={look.mode === mode} onChange={() => change({ mode })} />
        <Mini look={{ ...look, mode }} site={site} />
        <span><b>{title}</b><small>{text}</small></span>
      </label>)}
    </div>

    {look.mode === "site" && <section className={styles.sheet}>
      <p>To change these colors, go to <Link href={`/dashboard/website?studioId=${studioId}`}><u>Website</u></Link>. Your site and dashboard then change together.</p>
    </section>}

    {look.mode === "own" && <div className={styles.sheets}>
      <section className={styles.sheet}>
        <h2>Color</h2>
        <div className={styles.choices} role="group" aria-label="Ready-made colors">{PALETTES.map(({ name, background, accent }) => <button key={name} type="button" className={styles.swatch} onClick={() => change({ background, accent })}>
          <i style={{ background: `linear-gradient(90deg, ${background} 50%, ${accent} 50%)` }} />{name}
        </button>)}</div>
        <div className={styles.two}>
          <label className={styles.field}>Background<input type="color" value={look.background} onChange={(event) => change({ background: event.target.value })} /></label>
          <label className={styles.field}>Accent<input type="color" value={look.accent} onChange={(event) => change({ accent: event.target.value })} /><small>Buttons and highlights.</small></label>
        </div>
        <p className={styles.quiet}>Text turns light or dark by itself, so it stays readable.</p>
      </section>
      <section className={styles.sheet}>
        <h2>Font and shape</h2>
        <fieldset><legend>Font</legend><div className={styles.choices}>{LOOK_FONTS.map((font) => <label key={font} className={styles.choice}>
          <input type="radio" name="font" checked={look.font === font} onChange={() => change({ font })} /><span style={{ fontFamily: fontStack(font) }}>{font === "System Sans" ? "Your computer’s" : font}</span>
        </label>)}</div></fieldset>
        <fieldset><legend>Corners</legend><div className={styles.choices}>{Object.entries(LOOK_CORNERS).map(([corners, name]) => <label key={corners} className={styles.choice}>
          <input type="radio" name="corners" checked={look.corners === corners} onChange={() => change({ corners: corners as DashboardLook["corners"] })} /><span>{name}</span>
        </label>)}</div></fieldset>
        <label className={styles.check}><input type="checkbox" checked={look.camera} onChange={(event) => change({ camera: event.target.checked })} /><span>Show my camera at the top</span></label>
      </section>
    </div>}

    <div className={styles.saveBar}>
      <button className={styles.button} disabled={busy || !isChanged}>{busy ? "Saving" : "Save"}</button>
      {isChanged && !busy && <button type="button" className={styles.quietButton} onClick={() => setLook(saved)}>Undo</button>}
      <p className={message.failed ? styles.error : styles.quiet} role="status">{message.failed ? message.text : isChanged ? "This is a preview. Save to keep it." : message.text}</p>
    </div>
  </form>;
}
