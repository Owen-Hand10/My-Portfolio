"use client";

import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { Photo } from "@/components/studio/photo";
import { DEFAULT_FOCUS } from "@/lib/picture";
import styles from "./workspace.module.css";

export type LensPicture = { id: string; title: string; imageUrl: string; altText: string; width: number; height: number };
type Focus = { x: number; y: number };

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };
const within = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

/** Chooses the picture inside the camera and marks its subject, which the site keeps in the middle of the lens. */
export function LensPicker({ pictures, pictureId, focus: savedFocus }: { pictures: LensPicture[]; pictureId: string; focus: Focus }) {
  const [chosen, setChosen] = useState(() => pictures.find((picture) => picture.id === pictureId) ?? pictures[0]);
  const [focus, setFocus] = useState(savedFocus);

  if (!chosen) return <p>Add pictures on the Work page first. Then you can choose one here.</p>;

  function mark(event: MouseEvent<HTMLButtonElement>) {
    if (!event.detail) return;
    const box = event.currentTarget.getBoundingClientRect();
    setFocus({ x: within(((event.clientX - box.left) / box.width) * 100), y: within(((event.clientY - box.top) / box.height) * 100) });
  }

  function nudge(event: KeyboardEvent) {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    setFocus({ x: within(focus.x + step[0]), y: within(focus.y + step[1]) });
  }

  // The same sizing as the lens on the site: the subject in the middle, the picture just large enough to fill the circle.
  const ratio = chosen.width / chosen.height;
  const base = ratio > 1 ? { width: ratio * 100, height: 100 } : { width: 100, height: 100 / ratio };
  const edge = (value: number, size: number) => (Math.max(2, Math.min(value, 100 - value)) / 100) * size;
  const zoom = Math.min(50 / Math.min(edge(focus.x, base.width), edge(focus.y, base.height)), 1.35);

  return <>
    <input type="hidden" name="pictureId" value={chosen.id} />
    <input type="hidden" name="focusX" value={focus.x} />
    <input type="hidden" name="focusY" value={focus.y} />
    <p>Click the subject, such as a face. It stays in the middle of the lens.</p>
    <div className={styles.lensRow}>
      <button type="button" className={styles.focusPicture} onClick={mark} onKeyDown={nudge} aria-label={`Mark the subject. Now ${focus.x}% across and ${focus.y}% down. Arrow keys move it.`}>
        <Photo item={chosen} alt="" sizes="420px" />
        <span style={{ left: `${focus.x}%`, top: `${focus.y}%` }} />
      </button>
      <div className={styles.lensPreview} aria-hidden="true">
        <Photo item={chosen} alt="" sizes="300px" style={{
          width: `${base.width * zoom}%`,
          height: `${base.height * zoom}%`,
          left: `${50 - (focus.x / 100) * base.width * zoom}%`,
          top: `${50 - (focus.y / 100) * base.height * zoom}%`,
        }} />
      </div>
    </div>
    <div className={styles.lensChoices} role="group" aria-label="Picture in the camera">{pictures.map((picture, index) => <button
      key={picture.id}
      type="button"
      aria-pressed={picture.id === chosen.id}
      aria-label={`Picture ${index + 1}, ${picture.title}`}
      onClick={() => { setChosen(picture); setFocus(picture.id === pictureId ? savedFocus : DEFAULT_FOCUS); }}
    ><Photo item={picture} alt="" sizes="80px" loading="lazy" /></button>)}</div>
  </>;
}
