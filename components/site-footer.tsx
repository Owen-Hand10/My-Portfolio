import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-paper">
      <div className="mx-auto max-w-[1600px] px-5 py-14 md:px-10 md:py-20">
        <div className="grid gap-12 border-b border-white/20 pb-14 md:grid-cols-[1.4fr_.6fr_.6fr]">
          <div>
            <p className="eyebrow text-white/50">Have a good one in mind?</p>
            <Link href="/book" className="serif mt-5 inline-flex items-end gap-3 text-5xl leading-[.95] tracking-[-.05em] md:text-7xl">Let&apos;s talk<span className="mb-1 text-orange"><ArrowUpRight size={30} /></span></Link>
          </div>
          <div className="eyebrow flex flex-col gap-4 text-white/65">
            <span className="mb-1 text-white/40">EXPLORE</span>
            <Link href="/work" className="hover:text-white">Selected work</Link>
            <Link href="/book" className="hover:text-white">Book a session</Link>
            <Link href="/gallery/sample" className="hover:text-white">Client galleries</Link>
          </div>
          <div className="eyebrow flex flex-col gap-4 text-white/65">
            <span className="mb-1 text-white/40">SAY HELLO</span>
            <a href="mailto:hello@northlight.studio" className="hover:text-white">hello@northlight.studio</a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">Instagram <ArrowUpRight size={12} /></a>
            <span>Portland · Available everywhere</span>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-3 pt-6 text-[9px] uppercase tracking-[.15em] text-white/45 sm:flex-row">
          <span>© {new Date().getFullYear()} Northlight Photo Studio</span>
          <span>Made slowly. Remembered forever.</span>
        </div>
      </div>
    </footer>
  );
}
