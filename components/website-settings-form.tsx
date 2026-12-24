"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { Camera } from "@/components/studio/camera";
import { LensPicker, type LensPicture } from "@/components/workspace/lens-picker";
import { send, useSave } from "@/components/workspace/use-save";
import styles from "@/components/workspace/workspace.module.css";

type StudioInfo = { id: string; slug: string; status: string };
type WebsiteSettings = {
  brandName: string;
  tagline: string;
  contactEmail: string;
  accentColor: string;
  backgroundColor: string;
  heroEyebrow: string;
  heroTitle: string;
  heroBody: string;
  pictureId: string;
  focus: { x: number; y: number };
};

const fields = ["brandName", "tagline", "contactEmail", "accentColor", "backgroundColor", "heroEyebrow", "heroTitle", "heroBody", "pictureId", "focusX", "focusY"] as const;

export function WebsiteSettingsForm({ studio, settings, pictures, canPublish }: { studio: StudioInfo; settings: WebsiteSettings; pictures: LensPicture[]; canPublish: boolean }) {
  const { busy, message, save } = useSave();
  const [isPublished, setIsPublished] = useState(studio.status === "published");
  const [accent, setAccent] = useState(settings.accentColor);
  const form = useRef<HTMLFormElement>(null);

  async function submit(publish: boolean) {
    if (!form.current?.reportValidity()) return;
    const data = new FormData(form.current);
    const body = { studioId: studio.id, publish, ...Object.fromEntries(fields.map((name) => [name, data.get(name)])) };
    const saved = await save(() => send("/api/studios/site", "PATCH", body), publish ? "Your site is live." : "Saved.");
    if (saved && publish) setIsPublished(true);
  }

  return (
    <form ref={form} onSubmit={(event) => { event.preventDefault(); void submit(false); }}>
      <div className={styles.sheets}>
        <section className={styles.sheet}>
          <h2>Cover</h2>
          <label className={styles.field}>Your name or studio name<input required maxLength={100} name="brandName" defaultValue={settings.brandName} /></label>
          <label className={styles.field}>Line at the bottom of the cover<input maxLength={300} name="tagline" defaultValue={settings.tagline} placeholder="Portraits, music, places. Booking from January." /><small>Keep it short. A second sentence is shown in gray.</small></label>
          <label className={styles.field}>Contact email<input type="email" maxLength={254} name="contactEmail" defaultValue={settings.contactEmail} /><small>Shown at the bottom of your site.</small></label>
        </section>
        <section className={styles.sheet}>
          <h2>About you</h2>
          <p>This shows beside the picture that comes out of the camera.</p>
          <label className={styles.field}>Headline<textarea required maxLength={160} rows={2} name="heroTitle" defaultValue={settings.heroTitle} placeholder="Photography for people, stages and places worth a second look." /></label>
          <label className={styles.field}>A few sentences about you and your work<textarea maxLength={800} name="heroBody" defaultValue={settings.heroBody} rows={3} placeholder="Portraits, live performance and architecture, for artists, magazines and small brands." /></label>
          <label className={styles.field}>Words before the pictures<input maxLength={100} name="heroEyebrow" defaultValue={settings.heroEyebrow} placeholder="Come closer" /></label>
        </section>
        <section className={styles.sheet}>
          <h2>Picture in the camera</h2>
          <LensPicker pictures={pictures} pictureId={settings.pictureId} focus={settings.focus} />
        </section>
        <section className={styles.sheet}>
          <h2>Color</h2>
          <div className={styles.cameraPreview} style={{ "--accent": accent } as CSSProperties}><Camera sizes="320px" /></div>
          <div className={styles.two}>
            <label className={styles.field}>Accent<input type="color" name="accentColor" value={accent} onChange={(event) => setAccent(event.target.value)} /><small>Your camera, buttons and highlights.</small></label>
            <label className={styles.field}>Work section<input type="color" name="backgroundColor" defaultValue={settings.backgroundColor} /><small>The background behind your work.</small></label>
          </div>
          <p>Your dashboard can use these colors too. <Link href={`/dashboard/look?studioId=${studio.id}`}><u>Customize it</u></Link></p>
        </section>
        <section className={styles.sheet}>
          <h2>{isPublished ? "Your site is live" : "Only your team can see your site"}</h2>
          <p>{isPublished ? "Changes show as soon as you save." : canPublish ? "Publish it when you are ready for visitors." : "The studio owner can publish it."}</p>
          <div className={styles.dialogEnd}>
            <button className={styles.button} disabled={busy}>{busy ? "Saving" : "Save"}</button>
            {canPublish && !isPublished && <button type="button" className={styles.quietButton} disabled={busy} onClick={() => void submit(true)}>Save and publish</button>}
            <Link href={`/s/${studio.slug}`} target="_blank" className={styles.quietButton}>{isPublished ? "View site" : "Preview site"}</Link>
          </div>
          <p className={`${styles.status} ${message.failed ? styles.error : ""}`} role="status" style={{ marginTop: 14 }}>{message.text}</p>
        </section>
      </div>
    </form>
  );
}
