"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fileName, PHONE_PART, splitParts, ZIP_PART } from "@/lib/download-parts";
import site from "@/components/studio/site.module.css";
import styles from "./gallery.module.css";

export type Savable = { id: string; downloadUrl: string; size: number; number: number };
export type SaveWay = "share" | "files" | "zips";

const AT_ONCE = 3;

/**
 * How this device keeps pictures. iPhones only put them in Photos through the share sheet, Android phones
 * pick up downloaded pictures by themselves, and a computer is best served with ZIP files.
 */
export function saveWay(): SaveWay {
  const { userAgent, maxTouchPoints } = navigator;
  // An iPad calls itself a Mac, but a Mac has no touch screen.
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  if (apple && navigator.canShare?.({ files: [new File([""], "test.jpg", { type: "image/jpeg" })] })) return "share";
  return /Android/.test(userAgent) ? "files" : "zips";
}

const megabytes = (photos: Savable[]) => `${Math.max(1, Math.round(photos.reduce((sum, { size }) => sum + size, 0) / 1024 / 1024))} MB`;
const range = (part: Savable[]) => part.length === 1 ? `picture ${part[0].number}` : `${part[0].number} to ${part[part.length - 1].number}`;

function keep(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/** Saves originals to the visitor's device, in steps the device can manage. */
export function SavePictures({ pictures, name, way, zipUrl, onClose }: { pictures: Savable[]; name: string; way: SaveWay; zipUrl: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stop = useRef<AbortController | null>(null);
  const [at, setAt] = useState(0);
  const [got, setGot] = useState(0);
  const [ready, setReady] = useState<File[] | null>(null);
  const [error, setError] = useState("");
  const parts = splitParts(pictures, way === "zips" ? ZIP_PART : PHONE_PART);
  const part = parts[at];
  const single = pictures.length === 1;

  const share = useCallback(async (files: File[], next: () => void) => {
    try {
      await navigator.share({ files });
      next();
    } catch (reason) {
      // Closed without saving, or the phone wants a fresh tap: the button stays for another go.
      if (reason instanceof DOMException && ["AbortError", "NotAllowedError"].includes(reason.name)) return;
      console.error(reason);
      setError("Your phone couldn’t take these pictures. Try again.");
    }
  }, []);

  async function get(index: number) {
    const wanted = parts[index];
    const controller = new AbortController();
    stop.current?.abort();
    stop.current = controller;
    setAt(index);
    setGot(0);
    setReady(null);
    setError("");
    if (!wanted) return;
    const files: File[] = [];
    const waiting = wanted.entries();
    const fetchNext = async () => {
      for (const [place, photo] of waiting) {
        const response = await fetch(photo.downloadUrl, { signal: controller.signal });
        if (!response.ok) throw new Error(`Picture ${photo.number} answered with ${response.status}.`);
        const blob = await response.blob();
        const extension = { "image/png": "png", "image/webp": "webp" }[blob.type] ?? "jpg";
        const file = new File([blob], `${fileName(name, "picture")}-${String(photo.number).padStart(3, "0")}.${extension}`, { type: blob.type || "image/jpeg" });
        if (way === "files") keep(file);
        else files[place] = file;
        setGot((count) => count + 1);
      }
    };
    try {
      await Promise.all(Array.from({ length: AT_ONCE }, fetchNext));
      if (controller.signal.aborted) return;
      if (way === "files") return void get(index + 1);
      setReady(files);
      // One picture arrives fast enough that the first tap usually still counts.
      if (single) await share(files, () => setAt(index + 1));
    } catch (reason) {
      if (controller.signal.aborted) return;
      controller.abort();
      console.error(reason);
      setError("The download stopped. Check your connection and try again.");
    }
  }

  const first = useRef(get);
  useEffect(() => {
    dialog.current?.showModal();
    // Something the visitor already asked for starts right away; many pictures wait for a yes.
    const timer = single ? setTimeout(() => void first.current(0)) : undefined;
    return () => {
      clearTimeout(timer);
      stop.current?.abort();
    };
  }, [single]);

  const [begun, setBegun] = useState(single);
  const start = () => { setBegun(true); void get(0); };
  const done = way !== "zips" && at >= parts.length;

  return (
    <dialog ref={dialog} className={styles.save} aria-labelledby="save-title" onClose={onClose}>
      <h2 id="save-title">{done ? "All saved." : single ? "Save this picture" : `Save ${pictures.length} pictures`}</h2>
      {way === "zips" ? <>
        <p>They come as {parts.length} ZIP files, {megabytes(pictures)} in all. Download them one after another.</p>
        <ul>{parts.map((zip, index) => <li key={index}><a href={`${zipUrl}?part=${index + 1}`} className={site.button}>Pictures {range(zip)} <span>{megabytes(zip)}</span></a></li>)}</ul>
      </> : done ? <p>{way === "share" ? "Look in Photos, or wherever you chose to keep them." : "Look in your gallery app, or in Downloads."}</p>
        : !begun ? <>
          <p>{way === "share"
            ? `Full quality, ${megabytes(pictures)} in all. They come ${parts.length > 1 ? `in ${parts.length} groups` : "together"}. Choose “Save Images” each time your phone asks.`
            : `Full quality, ${megabytes(pictures)} in all. If your browser asks, allow it to download several files.`} Wi-Fi is best.</p>
          <button type="button" className={site.button} onClick={start}>Start</button>
        </> : error && !ready ? <button type="button" className={site.button} onClick={() => void get(at)}>Try again</button>
          : ready ? <>
            <p>{single ? "Choose “Save Image” to keep it in Photos." : `Pictures ${range(part)} are ready.`}</p>
            <button type="button" className={site.button} onClick={() => { setError(""); void share(ready, () => void get(at + 1)); }}>{single ? "Save to phone" : `Save ${range(part)}`}</button>
          </> : <>
            <p role="status">{single ? "Getting the full-size picture." : `Getting ${range(part)}: ${got} of ${part.length}.`}</p>
            <progress max={pictures.length} value={part[0].number - pictures[0].number + got} aria-label="Pictures received" />
          </>}
      {error && <p role="alert">{error}</p>}
      <button type="button" className={`${site.pill} ${styles.saveClose}`} onClick={() => dialog.current?.close()}>{done || !begun || way === "zips" ? "Close" : "Stop"}</button>
    </dialog>
  );
}
