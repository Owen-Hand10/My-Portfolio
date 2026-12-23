import { useEffect, useRef, useState } from "react";

const VISITOR = "northlight-gallery-visitor";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** A browser that blocks storage keeps favorites only until the page is closed. */
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch (reason) {
    console.warn("Favorites can't be remembered in this browser:", reason);
  }
}

/** The pictures this visitor has hearted: remembered in their browser, and counted for the studio. */
export function useFavorites(slug: string, isSample: boolean, onProblem: (message: string) => void) {
  const key = `northlight-favorites-${slug}`;
  const [favorites, setFavorites] = useState<string[]>([]);
  const latest = useRef<string[]>([]);
  const visitor = useRef("");

  useEffect(() => {
    let saved: unknown;
    try {
      saved = JSON.parse(read(key) ?? "[]");
    } catch {
      return;
    }
    if (!Array.isArray(saved)) return;
    latest.current = saved.filter((id): id is string => typeof id === "string");
    const frame = requestAnimationFrame(() => setFavorites(latest.current));
    return () => cancelAnimationFrame(frame);
  }, [key]);

  function mark(id: string, favorite: boolean) {
    const others = latest.current.filter((value) => value !== id);
    latest.current = favorite ? [...others, id] : others;
    setFavorites(latest.current);
    write(key, JSON.stringify(latest.current));
  }

  async function toggle(id: string) {
    const favorite = !latest.current.includes(id);
    mark(id, favorite);
    if (isSample) return;
    if (!visitor.current) {
      visitor.current = read(VISITOR) ?? crypto.randomUUID();
      write(VISITOR, visitor.current);
    }
    try {
      const response = await fetch(`/api/gallery/${encodeURIComponent(slug)}/favorites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId: id, visitorId: visitor.current, favorite }),
      });
      if (!response.ok) throw new Error(`The favorite was refused with ${response.status}.`);
    } catch (reason) {
      console.error(reason);
      mark(id, !favorite);
      onProblem("That favorite wasn’t saved. Refresh the page and try again.");
    }
  }

  return { favorites, toggle };
}
