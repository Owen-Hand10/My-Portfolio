"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { GalleryDoor } from "@/components/gallery/gallery-door";
import { OpenGallery, type GalleryPayload } from "@/components/gallery/open-gallery";
import { startMotion } from "@/components/studio/motion";
import { wantsLessMotion } from "@/components/studio/travel";
import { demoGallery, photoUrl } from "@/lib/data";
import type { GalleryStudio } from "@/lib/gallery-studio";
import site from "@/components/studio/site.module.css";
import styles from "./gallery.module.css";

export type Door = "locked" | "open" | "missing";

const sample: GalleryPayload = {
  name: "Maya & Julian",
  downloadsEnabled: true,
  photos: demoGallery.map((photo) => ({ id: photo.id, url: photoUrl(photo.image, 1400), downloadUrl: photoUrl(photo.image, 1400), alt: photo.alt, size: 0, width: null, height: null })),
};

/** A client's private gallery: the studio's camera at the door, and the pictures behind its lens. */
export function ClientGallery({ slug, door, studio, style }: { slug: string; door: Door; studio: GalleryStudio | null; style: CSSProperties }) {
  const isSample = slug === "sample";
  const [gallery, setGallery] = useState<GalleryPayload | null>(isSample ? sample : null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(door === "open");
  const [opening, setOpening] = useState(false);
  const whole = useRef<HTMLDivElement>(null);
  const doorway = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const lens = useRef({ x: 0, y: 0, scrolled: 0 });

  const unlock = useCallback(async (password: string) => {
    try {
      const response = await fetch(`/api/gallery/${encodeURIComponent(slug)}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json() as GalleryPayload & { error?: string };
      if (!response.ok) throw new Error(result.error);
      const glass = doorway.current?.querySelector("[data-lens]")?.getBoundingClientRect();
      if (glass) lens.current = { x: glass.left + glass.width / 2, y: glass.top + glass.height / 2, scrolled: window.scrollY };
      setOpening(!wantsLessMotion());
      setGallery(result);
    } catch (reason) {
      const said = reason instanceof Error && !(reason instanceof TypeError || reason instanceof SyntaxError) ? reason.message : "";
      setError(said || "The gallery didn’t open. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }, [slug]);

  function tryPassword(password: string) {
    setBusy(true);
    setError("");
    void unlock(password);
  }

  // Without a password there is nothing to ask, so the lens opens by itself.
  const started = useRef(false);
  useEffect(() => {
    if (door !== "open" || isSample || started.current) return;
    started.current = true;
    void unlock("");
  }, [door, isSample, unlock]);

  useEffect(() => whole.current ? startMotion(whole.current) : undefined, []);

  useEffect(() => {
    if (!opening || !room.current) return;
    const { x, y, scrolled } = lens.current;
    if (doorway.current) doorway.current.scrollTop = scrolled;
    window.scrollTo({ top: 0, behavior: "instant" });
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const animation = room.current.animate(
      [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${reach}px at ${x}px ${y}px)` }],
      { duration: 1100, easing: "cubic-bezier(.65, 0, .15, 1)" },
    );
    animation.onfinish = () => setOpening(false);
    return () => animation.cancel();
  }, [opening]);

  return (
    <div ref={whole} className={site.site} style={style}>
      {(!gallery || opening) && <div ref={doorway} className={gallery ? styles.behind : undefined} inert={Boolean(gallery)}>
        <GalleryDoor door={door} studio={studio} busy={busy} error={error} onOpen={tryPassword} />
      </div>}
      {gallery && <div ref={room} className={styles.room}>
        <OpenGallery slug={slug} gallery={gallery} studio={studio} isSample={isSample} />
      </div>}
    </div>
  );
}
