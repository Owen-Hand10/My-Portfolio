import { notFound } from "next/navigation";
import { getPublicStudioSite } from "@/lib/tenant";
import { StudioHeader } from "@/components/studio-header";
import { BookingForm } from "@/components/booking-form";

export async function StudioBookingPage({ slug, basePath }: { slug: string; basePath: string }) {
  const site = await getPublicStudioSite(slug);
  if (!site) notFound();
  return <div style={{ backgroundColor: site.settings.backgroundColor, color: site.settings.textColor, fontFamily: site.settings.bodyFont }}>
    <StudioHeader site={site} basePath={basePath} />
    <main>
      <section className="bg-ink px-5 py-16 text-paper md:px-10 md:py-24"><div className="mx-auto grid max-w-[1200px] gap-8 md:grid-cols-[1fr_.55fr] md:items-end"><div><p className="eyebrow mb-5 text-white/55">{site.settings.brandName} / enquire</p><h1 className="serif text-[clamp(3.8rem,9vw,8rem)] leading-[.8] tracking-[-.065em]">Let&apos;s make<br /><em>something real.</em></h1></div><p className="max-w-[360px] text-sm leading-7 text-white/65">{site.settings.tagline}</p></div></section>
      <section className="mx-auto grid max-w-[1200px] gap-12 px-5 py-16 md:grid-cols-[.65fr_1.35fr] md:gap-20 md:px-10 md:py-24"><div><p className="eyebrow text-black/45">Start with a note</p><h2 className="serif mt-3 text-4xl">A few details.<br />Then a conversation.</h2>{site.settings.contactEmail && <a className="mt-7 block text-sm underline underline-offset-4" href={`mailto:${site.settings.contactEmail}`}>{site.settings.contactEmail}</a>}</div><BookingForm studioSlug={site.slug} /></section>
    </main>
    <footer className="border-t border-black/15 px-5 py-6 text-[10px] md:px-10">{site.settings.brandName} <span className="float-right opacity-50">Powered by Stillside</span></footer>
  </div>;
}
