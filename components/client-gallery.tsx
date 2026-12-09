"use client";

import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowDownToLine, ArrowLeft, ArrowRight, Check, Heart, LockKeyhole, Share2, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { demoGallery, photoUrl } from "@/lib/data";

type GalleryPhoto = { id: string; url: string; alt: string; downloadUrl?: string };
type GalleryPayload = { name: string; photos: GalleryPhoto[]; downloadsEnabled: boolean };

export function ClientGallery({ slug }: { slug: string }) {
  const isDemo = slug === "sample";
  const [gallery, setGallery] = useState<GalleryPayload | null>(isDemo ? {
    name: "Maya & Julian — the wedding",
    downloadsEnabled: true,
    photos: demoGallery.map((photo) => ({ id: photo.id, url: photoUrl(photo.image, 1400), alt: photo.alt })),
  } : null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [active, setActive] = useState<number | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isDemo) return;
    let active = true;
    void fetch(`/api/gallery/${encodeURIComponent(slug)}/unlock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "" }),
    }).then(async (response) => {
      if (response.status === 401) return;
      const result = await response.json() as GalleryPayload & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Gallery could not be loaded.");
      if (active) setGallery(result);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Gallery could not be loaded.");
    });
    return () => { active = false; };
  }, [isDemo, slug]);

  useEffect(() => {
    let frame = 0;
    try {
      const saved = window.localStorage.getItem(`northlight-favorites-${slug}`);
      if (saved) {
        const parsed = JSON.parse(saved) as unknown;
        if (Array.isArray(parsed) && parsed.every((value) => typeof value === "string")) {
          frame = window.requestAnimationFrame(() => setFavorites(parsed));
        }
      }
    } catch {
      frame = window.requestAnimationFrame(() => setError("Saved favorites are unavailable in this browser."));
    }
    return () => { if (frame) window.cancelAnimationFrame(frame); };
  }, [slug]);

  const navigate = useCallback((direction: number) => {
    setActive((current) => current === null || !gallery ? null : (current + direction + gallery.photos.length) % gallery.photos.length);
  }, [gallery]);

  useEffect(() => {
    if (active === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
      if (event.key === "ArrowRight") navigate(1);
      if (event.key === "ArrowLeft") navigate(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKeyDown); document.body.style.overflow = ""; };
  }, [active, navigate]);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch(`/api/gallery/${encodeURIComponent(slug)}/unlock`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }),
      });
      const result = await response.json() as GalleryPayload & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "We couldn't open this gallery.");
      setGallery(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong. Please try again.");
    }
  }

  function toggleFavorite(id: string) {
    const favorite = !favorites.includes(id);
    const next = favorite ? [...favorites, id] : favorites.filter((value) => value !== id);
    setFavorites(next);
    try {
      window.localStorage.setItem(`northlight-favorites-${slug}`, JSON.stringify(next));
    } catch {
      setError("This browser couldn't save your favorites. You can still view them until you leave.");
    }
    if (isDemo) return;

    let visitorId: string;
    try {
      visitorId = window.localStorage.getItem("northlight-gallery-visitor") ?? window.crypto.randomUUID();
      window.localStorage.setItem("northlight-gallery-visitor", visitorId);
    } catch {
      setError("This browser couldn't save your favorites securely.");
      return;
    }
    void fetch(`/api/gallery/${encodeURIComponent(slug)}/favorites`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId: id, visitorId, favorite }),
    }).then(async (response) => {
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error ?? "Favorite could not be saved.");
      }
    }).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "Favorite could not be saved.");
    });
  }

  async function shareGallery() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Sharing isn't available in this browser. Copy the page address to share it.");
    }
  }

  async function download(photo: GalleryPhoto) {
    if (photo.downloadUrl) {
      window.location.assign(photo.downloadUrl);
      return;
    }
    const link = document.createElement("a");
    link.href = photo.url;
    link.download = `${slug}-${photo.id}.jpg`;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.click();
  }

  if (!gallery) {
    return (
      <main className="grid min-h-[calc(100svh-76px)] place-items-center bg-[#e6e3da] px-5 py-16">
        <form onSubmit={unlock} className="w-full max-w-[440px] bg-paper p-8 shadow-xl md:p-12">
          <div className="mb-8 grid h-12 w-12 place-items-center rounded-full bg-ink text-paper"><LockKeyhole size={18} /></div>
          <p className="eyebrow text-orange">A private collection</p>
          <h1 className="serif mt-3 text-4xl tracking-[-.04em]">Your photographs<br />are waiting.</h1>
          <p className="mt-4 text-sm leading-6 text-ink/60">Enter the gallery password your photographer shared with you.</p>
          <label className="eyebrow mt-8 block text-ink/55">Gallery password<input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full border-b border-black/25 bg-transparent py-3 text-sm normal-case tracking-normal text-ink outline-none focus:border-orange" /></label>
          {error && <p role="alert" className="mt-4 text-xs text-orange">{error}</p>}
          <button className="mt-7 w-full bg-ink px-5 py-4 text-[10px] font-semibold uppercase tracking-[.15em] text-paper transition hover:bg-orange">Open your gallery <ArrowRight size={14} className="ml-2 inline" /></button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-5 pb-20 md:px-10">
      <section className="relative -mx-5 mb-10 overflow-hidden bg-ink px-5 py-14 text-paper md:-mx-10 md:mb-14 md:px-10 md:py-20">
        <div className="absolute inset-y-0 right-0 hidden w-[48%] md:block"><Image src={gallery.photos[0]?.url ?? photoUrl(demoGallery[0].image, 1200)} alt="" fill sizes="50vw" className="object-cover opacity-35" /><div className="absolute inset-0 bg-gradient-to-r from-ink to-transparent" /></div>
        <div className="relative z-10 mx-auto max-w-[1600px]">
          <p className="eyebrow text-white/55">Northlight / your private collection</p>
          <div className="mt-8 flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div><h1 className="serif text-[clamp(3.2rem,7vw,6.8rem)] leading-[.85] tracking-[-.065em]">{gallery.name}</h1><p className="eyebrow mt-5 text-white/55">{gallery.photos.length} photographs <span className="px-2 text-orange">/</span> Captured with care</p></div>
            <div className="flex flex-wrap gap-2">
              <button onClick={shareGallery} className="focus-ring inline-flex items-center gap-2 border border-white/35 px-4 py-3 text-[10px] uppercase tracking-[.13em] hover:bg-white/10"><Share2 size={13} />{copied ? "Link copied" : "Share gallery"}</button>
              <button onClick={() => setFavoritesOnly(!favoritesOnly)} aria-pressed={favoritesOnly} className={`focus-ring inline-flex items-center gap-2 border px-4 py-3 text-[10px] uppercase tracking-[.13em] hover:bg-white/10 ${favoritesOnly ? "border-orange text-orange" : "border-white/35"}`}><Heart size={13} />{favoritesOnly ? "Show all" : `${favorites.length} favorites`}</button>
              {gallery.downloadsEnabled && !isDemo && <a href={`/api/gallery/${encodeURIComponent(slug)}/download-all`} className="focus-ring inline-flex items-center gap-2 border border-white/35 px-4 py-3 text-[10px] uppercase tracking-[.13em] hover:bg-white/10"><ArrowDownToLine size={13} />Download all</a>}
            </div>
          </div>
        </div>
      </section>
      {isDemo && <p className="mb-6 border border-orange/30 bg-orange/5 px-4 py-3 text-xs leading-5 text-ink/65"><strong className="text-orange">Preview gallery:</strong> This sample shows the client experience. Connect Supabase to create protected galleries for real clients.</p>}
      {error && <p role="alert" className="mb-4 text-sm text-orange">{error}</p>}
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
        {gallery.photos.map((photo, index) => ({ photo, index })).filter(({ photo }) => !favoritesOnly || favorites.includes(photo.id)).map(({ photo, index }) => (
          <article key={photo.id} className="group relative mb-4 break-inside-avoid">
            <button onClick={() => setActive(index)} className="focus-ring image-reveal relative block aspect-[.9/1] w-full cursor-zoom-in text-left sm:aspect-[.8/1]">
              <Image src={photo.url} alt={photo.alt} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
              <span className="absolute inset-0 bg-black/0 transition group-hover:bg-black/15" />
            </button>
            <div className="absolute bottom-3 right-3 flex gap-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              <button aria-label={favorites.includes(photo.id) ? "Remove from favorites" : "Add to favorites"} onClick={() => toggleFavorite(photo.id)} className={`grid h-10 w-10 place-items-center rounded-full shadow ${favorites.includes(photo.id) ? "bg-orange text-white" : "bg-paper text-ink"}`}><Heart size={15} fill={favorites.includes(photo.id) ? "currentColor" : "none"} /></button>
              {gallery.downloadsEnabled && <button aria-label="Download photograph" onClick={() => download(photo)} className="grid h-10 w-10 place-items-center rounded-full bg-paper text-ink shadow"><ArrowDownToLine size={15} /></button>}
            </div>
            {favoritesOnly && favorites.length === 0 && <p className="border border-black/10 p-8 text-center text-sm text-ink/55">Tap a heart on any photograph to start your favorites list.</p>}
          </article>
        ))}
      </div>
      <div id="favorites" className="mt-12 flex items-center gap-3 border-t border-black/15 pt-5"><Heart size={15} className="text-orange" /><p className="text-sm">{favorites.length ? `${favorites.length} favorite${favorites.length === 1 ? "" : "s"} saved on this device` : "Tap the heart to save your favorites."}</p><span className="eyebrow ml-auto text-ink/40">Your picks stay private</span></div>

      <AnimatePresence>
        {active !== null && gallery.photos[active] && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-[#111]/95 p-4 text-white md:p-10" role="dialog" aria-modal="true" aria-label="Gallery photograph" onClick={() => setActive(null)}>
          <button onClick={() => setActive(null)} aria-label="Close photo" className="focus-ring absolute right-5 top-5 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/30"><X size={20} /></button>
          <button onClick={(event) => { event.stopPropagation(); navigate(-1); }} aria-label="Previous photo" className="focus-ring absolute left-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30"><ArrowLeft size={18} /></button>
          <div className="relative h-[78vh] w-full max-w-[1200px]" onClick={(event) => event.stopPropagation()}><Image src={gallery.photos[active].url} alt={gallery.photos[active].alt} fill sizes="100vw" className="object-contain" priority /><div className="absolute -bottom-12 left-0 right-0 flex justify-center gap-3"><span className="eyebrow text-white/65">{active + 1} / {gallery.photos.length}</span><button onClick={() => toggleFavorite(gallery.photos[active].id)} className="inline-flex items-center gap-2 text-xs"><Heart size={14} fill={favorites.includes(gallery.photos[active].id) ? "currentColor" : "none"} />{favorites.includes(gallery.photos[active].id) ? "Saved" : "Save favorite"}</button></div></div>
          <button onClick={(event) => { event.stopPropagation(); navigate(1); }} aria-label="Next photo" className="focus-ring absolute right-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30"><ArrowRight size={18} /></button>
        </motion.div>}
      </AnimatePresence>
      <p className="eyebrow mt-16 text-center text-ink/40"><Check size={12} className="mr-2 inline text-orange" />Made just for you, with love</p>
    </main>
  );
}
