import type { Metadata } from "next";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BookingForm } from "@/components/booking-form";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  title: "Start a conversation",
  description: "Tell Northlight about your photography session, wedding, event, or brand story.",
};
export default function BookingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-ink px-5 pb-16 pt-16 text-paper md:px-10 md:pb-24 md:pt-24">
          <div className="mx-auto grid max-w-[1600px] gap-10 md:grid-cols-[1fr_.55fr] md:items-end">
            <div><p className="eyebrow mb-5 text-white/55">The beginning of something good</p><h1 className="serif text-[clamp(4rem,10vw,9rem)] leading-[.8] tracking-[-.07em]">Tell me<br /><em>what you see.</em></h1></div>
            <p className="max-w-[360px] text-sm leading-7 text-white/65">The best sessions start with a conversation. Tell me what you&apos;re thinking, even if it&apos;s still just a feeling — I&apos;ll take it from there.</p>
          </div>
        </section>
        <section className="mx-auto grid max-w-[1600px] gap-14 px-5 py-16 md:grid-cols-[.65fr_1.35fr] md:gap-24 md:px-10 md:py-24">
          <Reveal>
            <p className="eyebrow mb-5 flex items-center gap-2"><ArrowDown size={13} className="text-orange" /> Your first step</p>
            <h2 className="serif text-4xl leading-[1.05] tracking-[-.04em]">A few details.<br />Then we dream.</h2>
            <p className="mt-6 max-w-[280px] text-sm leading-6 text-ink/55">I usually get back to you within two working days, with availability and a few questions of my own.</p>
            <div className="mt-12 border-t border-black/15 pt-5">
              <p className="eyebrow text-ink/45">Prefer a human voice?</p><a href="mailto:hello@northlight.studio" className="mt-2 inline-flex items-center gap-2 text-sm">hello@northlight.studio <ArrowUpRight size={13} className="text-orange" /></a>
            </div>
          </Reveal>
          <Reveal delay={0.1}><BookingForm /></Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
