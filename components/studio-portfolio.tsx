"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import type { StudioSite } from "@/lib/tenant";

type WorkItem = StudioSite["portfolio"][number];

export function StudioPortfolio({
  items,
  categories,
  layout,
}: {
  items: WorkItem[];
  categories: StudioSite["categories"];
  layout: StudioSite["settings"]["portfolioLayout"];
}) {
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(12);
  const [active, setActive] = useState<number | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const filtered = useMemo(() => items.filter((item) => {
    const categoryMatches = category === "all" || categories.some((option) => option.slug === category && option.name === item.category);
    const searchMatches = `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(search.toLowerCase());
    return categoryMatches && searchMatches;
  }), [category, categories, items, search]);

  const move = useCallback((direction: number) => {
    setActive((current) => current === null ? null : (current + direction + filtered.length) % filtered.length);
  }, [filtered.length]);

  useEffect(() => {
    if (active === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [active, move]);

  useEffect(() => {
    const element = sentinel.current;
    if (!element || shown >= filtered.length) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setShown((count) => Math.min(count + 12, filtered.length));
    }, { rootMargin: "400px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [filtered.length, shown]);

  return <>
    <div className="sticky top-0 z-20 -mx-5 mb-8 border-y border-black/10 bg-paper/95 px-5 py-3 backdrop-blur md:-mx-10 md:px-10">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">{[{ id: "all", name: "All work" }, ...categories].map((item) => <button key={item.id} onClick={() => { setCategory(item.id); setShown(12); }} aria-pressed={category === item.id} className={`focus-ring shrink-0 px-4 py-3 text-[10px] font-semibold uppercase tracking-[.12em] ${category === item.id ? "bg-ink text-paper" : "text-black/55 hover:bg-black/5"}`}>{item.name}</button>)}</div>
        <label className="flex items-center gap-2 border-b border-black/20 py-2"><Search size={14} className="text-black/40" /><input value={search} onChange={(event) => { setSearch(event.target.value); setShown(12); }} type="search" placeholder="Search stories" aria-label="Search portfolio" className="w-full bg-transparent text-xs outline-none md:w-40" /></label>
      </div>
    </div>
    <div className={layout === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : layout === "editorial" ? "grid gap-5 md:grid-cols-2" : "columns-1 gap-5 sm:columns-2 lg:columns-3"}>
      <AnimatePresence mode="popLayout">
        {filtered.slice(0, shown).map((item, index) => <motion.button key={item.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onClick={() => setActive(index)} className={`focus-ring group mb-5 block w-full break-inside-avoid text-left ${layout === "grid" ? "" : ""}`}>
          <div className="image-reveal relative aspect-[.82/1] overflow-hidden bg-black/10">{item.imageUrl && <Image src={item.imageUrl} alt={item.altText} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition duration-700 group-hover:scale-105" />}<span className="absolute inset-0 bg-black/0 transition group-hover:bg-black/10" /></div>
          <div className="flex items-baseline justify-between gap-3 border-b border-black/15 py-3"><span className="serif text-xl">{item.title}</span><span className="eyebrow text-black/45">{item.category}</span></div>
        </motion.button>)}
      </AnimatePresence>
    </div>
    {!filtered.length && <p className="py-24 text-center text-sm text-black/55">No published work matches this search.</p>}
    {shown < filtered.length && <div ref={sentinel} className="h-12" aria-hidden="true" />}
    <AnimatePresence>
      {active !== null && filtered[active] && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 text-white md:p-10" role="dialog" aria-modal="true" aria-label="Portfolio photograph" onClick={() => setActive(null)}>
        <button onClick={() => setActive(null)} aria-label="Close image" className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full border border-white/30"><X size={20} /></button>
        <button onClick={(event) => { event.stopPropagation(); move(-1); }} aria-label="Previous image" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30"><ArrowLeft size={18} /></button>
        <div className="relative h-[78vh] w-full max-w-[1200px]" onClick={(event) => event.stopPropagation()}>{filtered[active].imageUrl && <Image src={filtered[active].imageUrl} alt={filtered[active].altText} fill sizes="100vw" className="object-contain" priority />}<p className="absolute -bottom-10 left-0 right-0 text-center"><span className="serif text-xl">{filtered[active].title}</span><span className="eyebrow ml-4 text-white/55">{active + 1} / {filtered.length}</span></p></div>
        <button onClick={(event) => { event.stopPropagation(); move(1); }} aria-label="Next image" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30"><ArrowRight size={18} /></button>
      </motion.div>}
    </AnimatePresence>
  </>;
}
