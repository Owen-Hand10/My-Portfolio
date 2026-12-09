"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

const links = [
  ["Work", "/work"],
  ["The approach", "/#about"],
  ["Client access", "/gallery/sample"],
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="relative z-30 border-b border-black/10 bg-paper">
      <div className="mx-auto flex h-[76px] max-w-[1600px] items-center justify-between px-5 md:px-10">
        <Link href="/" className="focus-ring flex items-center gap-3" aria-label="Northlight home">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-[12px] font-semibold tracking-[-.08em] text-paper">N.</span>
          <span className="text-[11px] font-semibold tracking-[.2em]">NORTHLIGHT<span className="ml-1 text-orange">®</span></span>
        </Link>

        <nav className="hidden items-center gap-9 md:flex" aria-label="Main navigation">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="focus-ring text-[11px] font-medium text-ink/70 transition hover:text-orange">{label}</Link>
          ))}
          <Link href="/book" className="focus-ring group flex items-center gap-2 border border-ink px-4 py-3 text-[10px] font-semibold uppercase tracking-[.12em] transition hover:bg-ink hover:text-paper">
            Let&apos;s make something <ArrowUpRight size={13} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </nav>
        <button className="focus-ring grid h-10 w-10 place-items-center md:hidden" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <nav id="mobile-navigation" className="absolute left-0 right-0 top-full border-b border-black/10 bg-paper px-5 pb-6 pt-2 md:hidden" aria-label="Mobile navigation">
          {links.map(([label, href]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="block border-t border-black/10 py-4 text-sm">{label}</Link>)}
          <Link href="/book" onClick={() => setOpen(false)} className="mt-4 inline-flex items-center gap-2 bg-ink px-4 py-3 text-xs text-paper">Enquire about a shoot <ArrowUpRight size={14} /></Link>
        </nav>
      )}
    </header>
  );
}
