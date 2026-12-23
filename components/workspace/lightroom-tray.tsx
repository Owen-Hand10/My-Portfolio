"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { addToWork } from "@/components/workspace/add-to-work";
import { addGalleryPhoto } from "@/components/workspace/gallery-photo";
import { useSave } from "@/components/workspace/use-save";
import { remember, remembered, useWatchedFolder } from "@/components/workspace/watched-folder";
import styles from "./workspace.module.css";

const WORK = "work";
type Added = Record<string, string[]>;

/** Photos exported from Lightroom appear here by themselves, ready to go to Work or a client gallery. */
export function LightroomTray({ studioId, workCount, canEditWork, galleries }: {
  studioId: string;
  workCount: number;
  canEditWork: boolean;
  galleries: Array<{ id: string; name: string }>;
}) {
  const { busy, message, setMessage, save } = useSave();
  const [picked, setPicked] = useState<string[]>([]);
  const [added, setAdded] = useState<Added>({});
  const [place, setPlace] = useState(canEditWork ? WORK : galleries[0]?.id ?? "");
  const [progress, setProgress] = useState("");
  const { state, folderName, photos, skipped, choose, resume } = useWatchedFolder(studioId, (keys) => setPicked((before) => [...before, ...keys]));
  const keys = photos.map((photo) => photo.key);
  const chosen = photos.filter((photo) => picked.includes(photo.key));
  const placeName = (id: string) => id === WORK ? "Work" : galleries.find((gallery) => gallery.id === id)?.name;

  useEffect(() => {
    let current = true;
    remembered<Added>(`added:${studioId}`).then((saved) => { if (current && saved) setAdded(saved); }, () => {});
    return () => { current = false; };
  }, [studioId]);

  async function addChosen() {
    if (busy || !place || !chosen.length) return;
    // Oldest first, so a set keeps the order it was exported in.
    const waiting = chosen.filter((photo) => !added[photo.key]?.includes(place)).reverse();
    const failed: string[] = [];
    let done = added;
    await save(async () => {
      for (const [index, { key, file }] of waiting.entries()) {
        setProgress(`Adding ${index + 1} of ${waiting.length}`);
        try {
          if (place === WORK) await addToWork(studioId, file, workCount + index - failed.length);
          else await addGalleryPhoto({ studioId, galleryId: place, file });
          done = { ...done, [key]: [...done[key] ?? [], place] };
          setAdded(done);
          setPicked((before) => before.filter((entry) => entry !== key));
        } catch (reason) {
          failed.push(reason instanceof Error ? reason.message : `${file.name} could not be added.`);
        }
      }
      setProgress("");
      await remember(`added:${studioId}`, done).catch(() => {});
    }, "");
    const count = waiting.length - failed.length;
    const already = chosen.length - waiting.length;
    if (already) setPicked((before) => before.filter((key) => !done[key]?.includes(place)));
    setMessage({
      text: [
        count ? `${count} ${count === 1 ? "photo" : "photos"} added to ${placeName(place)}.` : "",
        already ? `${already} ${already === 1 ? "was" : "were"} already there.` : "",
        ...failed,
      ].filter(Boolean).join(" "),
      failed: failed.length > 0,
    });
  }

  async function pickFolder() {
    setMessage({ text: "", failed: false });
    try {
      await choose();
      setPicked([]);
    } catch {
      setMessage({ text: "That folder could not be opened. Choose one inside Pictures.", failed: true });
    }
  }

  if (state === "checking") return <p className={styles.status} role="status">Looking for your folder</p>;
  if (state === "unsupported") return <p className={styles.empty}>Following a folder needs Chrome or Edge on a computer. In this browser, export from Lightroom and add the photos on the <Link href={`/dashboard/work?studioId=${studioId}`}><u>Work page</u></Link>.</p>;

  return <>
    {state !== "watching" && <section className={`${styles.finish} ${styles.connect}`}>
      <h2>{state === "none" ? "Give Lightroom a folder to send photos to" : state === "paused" ? `Keep following “${folderName}”` : `“${folderName}” can’t be found`}</h2>
      <p>{state === "none"
        ? "Make a new folder in Pictures, such as “To website”, and choose it here. This page only looks inside that folder and never changes it."
        : state === "paused" ? "Your browser wants a yes before it opens the folder again. Choose “Allow on every visit” if it offers that." : "It may have been moved or renamed. Choose it again, or choose another."}</p>
      <div className={styles.dialogEnd}>
        {state === "paused" && <button type="button" className={styles.button} onClick={() => void resume()}>Open the folder</button>}
        <button type="button" className={state === "paused" ? styles.quietButton : styles.button} onClick={() => void pickFolder()}>{state === "none" ? "Choose the folder" : "Choose another folder"}</button>
      </div>
    </section>}

    {state === "watching" && <div className={styles.pickRow}>
      <p role="status"><b>Following “{folderName}”.</b> {photos.length ? "New exports appear here and are ticked for you." : "Export a photo from Lightroom into it and it appears here."}{skipped > 0 && ` ${skipped} ${skipped === 1 ? "file is" : "files are"} not shown. Export as JPG.`}</p>
      <div className={styles.requestActions}>
        {photos.length > 0 && <button type="button" className={styles.quietButton} disabled={busy} onClick={() => setPicked(chosen.length === keys.length ? [] : keys)}>{chosen.length === keys.length ? "Clear all" : "Select all"}</button>}
        <button type="button" className={styles.quietButton} disabled={busy} onClick={() => void pickFolder()}>Change folder</button>
      </div>
    </div>}
    <p className={`${styles.status} ${message.failed ? styles.error : ""}`} role="status">{progress || message.text}</p>

    {(state === "none" || state === "watching" && !photos.length) && <section className={styles.sheet}>
      <h2>In Lightroom</h2>
      <ol className={styles.steps}>
        <li><b>The first time,</b> select a photo and press Shift + E. Choose JPG, Full Size, Quality 100% and the sRGB color space, then export into your folder.</li>
        <li><b>After that,</b> select any photos and press Ctrl + E (⌘ E on a Mac). They go to the same folder with the same settings.</li>
      </ol>
    </section>}

    <div className={styles.pictures}>{photos.map((photo) => {
      const places = (added[photo.key] ?? []).flatMap((id) => placeName(id) ?? []);
      return <label key={photo.key} className={`${styles.card} ${styles.trayCard} ${picked.includes(photo.key) ? styles.cardPicked : ""}`}>
        <span className={styles.pick}><input type="checkbox" disabled={busy} checked={picked.includes(photo.key)} onChange={(event) => { const on = event.target.checked; setPicked((before) => on ? [...before, photo.key] : before.filter((key) => key !== photo.key)); }} aria-label={`Select ${photo.file.name}`} /></span>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small picture made in this browser, not a web address */}
        <img src={photo.thumbnail} alt="" />
        <span className={styles.cardBody}><b>{photo.file.name}</b><span>{places.length ? `In ${places.join(", ")}` : "Not added yet"}</span></span>
      </label>;
    })}</div>

    {chosen.length > 0 && <div className={styles.pickBar} role="region" aria-label="Add the selected photos">
      <b>{chosen.length} selected</b>
      {place ? <form onSubmit={(event) => { event.preventDefault(); void addChosen(); }}>
        <select aria-label="Where to add them" value={place} disabled={busy} onChange={(event) => setPlace(event.target.value)}>
          {canEditWork && <option value={WORK}>Work, on your site</option>}
          {galleries.length > 0 && <optgroup label="Client galleries">{galleries.map((gallery) => <option key={gallery.id} value={gallery.id}>{gallery.name}</option>)}</optgroup>}
        </select>
        <button className={styles.button} disabled={busy}>{busy ? "Adding" : "Add"}</button>
      </form> : <p>Create a gallery on the Overview page first.</p>}
      <button type="button" className={styles.quietButton} disabled={busy} onClick={() => setPicked([])}>Clear</button>
    </div>}
  </>;
}
