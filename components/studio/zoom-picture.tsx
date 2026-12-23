"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { Photo } from "@/components/studio/photo";
import type { WorkItem } from "@/components/studio/studio-experience";
import styles from "./site.module.css";

/** How wide a picture is when all of it fits above the viewer's bar. */
export const wholeSizes = (ratio: number) => `min(100vw, calc((100vh - 76px) * ${ratio.toFixed(4)}))`;

/** The whole picture; pressing it shows every stored pixel, starting from the spot that was pressed. */
export function ZoomPicture({ item, direction }: {
  item: Pick<WorkItem, "id" | "imageUrl" | "altText" | "width" | "height">;
  /** The side a new picture comes in from: 1 is the right, -1 the left, 0 neither. */
  direction: number;
}) {
  // Remembering which picture was zoomed means the next one starts whole, while the button keeps the keyboard's focus.
  const [zoomed, setZoomed] = useState<{ id: string; x: number; y: number } | null>(null);
  const spot = zoomed?.id === item.id ? zoomed : null;
  const frame = useRef<HTMLButtonElement>(null);
  const ratio = item.width / item.height;

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element || !spot) return;
    element.scrollLeft = element.scrollWidth * spot.x - element.clientWidth / 2;
    element.scrollTop = element.scrollHeight * spot.y - element.clientHeight / 2;
  }, [spot]);

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    if (spot) return setZoomed(null);
    // A key press has no position, so it zooms into the middle.
    if (!event.detail) return setZoomed({ id: item.id, x: 0.5, y: 0.5 });
    const box = event.currentTarget.getBoundingClientRect();
    const width = Math.min(box.width, box.height * ratio);
    const height = width / ratio;
    const within = (value: number) => Math.min(1, Math.max(0, value));
    setZoomed({
      id: item.id,
      x: within((event.clientX - box.left - (box.width - width) / 2) / width),
      y: within((event.clientY - box.top - (box.height - height) / 2) / height),
    });
  }

  return (
    <button ref={frame} type="button" data-zoom className={`${styles.zoom} ${spot ? styles.zoomed : ""}`} aria-label={spot ? "Show the whole picture" : "Look closer"} style={{ "--from": `${direction * 14}vw` } as CSSProperties} onClick={toggle}>
      <Photo key={item.id} item={item} loading="eager" sizes={spot ? `${item.width}px` : wholeSizes(ratio)} style={spot ? { width: `calc(${item.width}px / ${window.devicePixelRatio})` } : undefined} />
    </button>
  );
}
