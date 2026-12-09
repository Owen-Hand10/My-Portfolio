import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PortfolioGrid } from "@/components/portfolio-grid";
import { BeforeAfter } from "@/components/before-after";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  title: "Selected work",
  description: "Portrait, wedding, graduation, couple, event, sports and commercial photography.",
};

export default function WorkPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1600px] px-5 pb-24 pt-16 md:px-10 md:pt-24">
        <div className="mb-12 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <Reveal><p className="eyebrow mb-5 text-ink/55">The proof is in the feeling / 2018—26</p><h1 className="serif text-[clamp(3.6rem,9vw,8.5rem)] leading-[.85] tracking-[-.07em]">A life in<br /><em>good frames.</em></h1></Reveal>
          <Reveal delay={0.1}><p className="max-w-[260px] text-sm leading-6 text-ink/60">A collection of days, faces, and fleeting things I&apos;m glad we didn&apos;t let pass by.</p></Reveal>
        </div>
        <PortfolioGrid />
        <BeforeAfter />
      </main>
      <SiteFooter />
    </>
  );
}
