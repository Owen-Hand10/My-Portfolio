"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { categories, photoUrl, portfolio } from "@/lib/data";

export function PortfolioGrid() {
  const [category, setCategory] = useState("All work");
  const [active, setActive] = useState<number | null>(null);
  const [shownCount, setShownCount] = useState(8);
  const sentinel = useRef<HTMLDivElement>(null);
  const visible = useMemo(() => category === "All work" ? portfolio : portfolio.filter((photo) => photo.category === category), [category]);
  const rendered = visible.slice(0, shownCount);

  const changePhoto = useCallback((direction: number) => {
    setActive((current) => current === null ? null : (current + direction + visible.length) % visible.length);
  }, [visible.length]);

  useEffect(() => {
    if (active === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
      if (event.key === "ArrowRight") changePhoto(1);
      if (event.key === "ArrowLeft") changePhoto(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [active, changePhoto]);

  useEffect(() => {
    const target = sentinel.current;
    if (!target || shownCount >= visible.length) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShownCount((count) => Math.min(count + 6, visible.length));
      }
    }, { rootMargin: "360px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [shownCount, visible.length]);

  return (
    <>
      <div className="sticky top-0 z-20 -mx-5 mb-8 border-y border-black/10 bg-paper/95 px-5 py-3 backdrop-blur md:-mx-10 md:px-10">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {categories.map((item, index) => (
            <button key={item} onClick={() => { setCategory(item); setShownCount(8); setActive(null); }} className={`focus-ring shrink-0 px-4 py-3 text-[10px] font-semibold uppercase tracking-[.12em] transition ${category === item ? "bg-ink text-paper" : "text-ink/55 hover:bg-black/5 hover:text-ink"}`} aria-pressed={category === item}>
              <span className="mr-2 text-orange">{String(index).padStart(2, "0")}</span>{item}
            </button>
          ))}
        </div>
      </div>
      <motion.div layout className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        <AnimatePresence mode="popLayout">
          {rendered.map((photo, index) => (
            <motion.button
              key={photo.id}
              layout
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35 }}
              onClick={() => setActive(index)}
              className="focus-ring group mb-5 block w-full break-inside-avoid text-left"
            >
              <div className={`image-reveal relative ${photo.ratio === "portrait" ? "aspect-[.78/1]" : photo.ratio === "square" ? "aspect-square" : "aspect-[1.28/1]"}`}>
                <Image src={photoUrl(photo.image, 1200)} alt={`${photo.title} — ${photo.category}, ${photo.location}`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" loading={index < 3 ? "eager" : "lazy"} />
                <span className="absolute inset-0 bg-black/0 transition group-hover:bg-black/10" />
                <span className="absolute right-4 top-4 grid h-10 w-10 translate-y-2 place-items-center rounded-full bg-paper opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"><ArrowUpRight size={15} /></span>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-b border-black/15 py-3">
                <span className="serif text-lg">{photo.title}</span><span className="eyebrow shrink-0 text-ink/45">{photo.location}</span>
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </motion.div>
      {visible.length === 0 && <p className="py-24 text-center text-sm text-ink/60">More stories are on the way.</p>}
      {shownCount < visible.length && <div ref={sentinel} aria-hidden="true" className="h-10" />}

      <AnimatePresence>
        {active !== null && visible[active] && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-[#111]/95 p-4 text-white md:p-10" role="dialog" aria-modal="true" aria-label="Photograph viewer" onClick={() => setActive(null)}>
            <button className="focus-ring absolute right-5 top-5 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/30" onClick={() => setActive(null)} aria-label="Close viewer"><X size={20} /></button>
            <button className="focus-ring absolute left-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 md:left-8" onClick={(event) => { event.stopPropagation(); changePhoto(-1); }} aria-label="Previous photograph"><ArrowLeft size={18} /></button>
            <div className="relative h-[78vh] w-full max-w-[1200px]" onClick={(event) => event.stopPropagation()}>
              <Image src={photoUrl(visible[active].image, 2000)} alt={visible[active].title} fill sizes="100vw" className="object-contain" priority />
              <p className="absolute -bottom-10 left-0 right-0 text-center"><span className="serif text-xl">{visible[active].title}</span><span className="eyebrow ml-4 text-white/55">{visible[active].category} · {active + 1} / {visible.length}</span></p>
            </div>
            <button className="focus-ring absolute right-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 md:right-8" onClick={(event) => { event.stopPropagation(); changePhoto(1); }} aria-label="Next photograph"><ArrowRight size={18} /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
