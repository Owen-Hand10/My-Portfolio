import { notFound } from "next/navigation";
import { getPublicStudioSite } from "@/lib/tenant";
import { StudioHeader } from "@/components/studio-header";
import { StudioPortfolio } from "@/components/studio-portfolio";

export async function StudioWorkPage({ slug, basePath }: { slug: string; basePath: string }) {
  const site = await getPublicStudioSite(slug);
  if (!site) notFound();
  return <div style={{ backgroundColor: site.settings.backgroundColor, color: site.settings.textColor, fontFamily: site.settings.bodyFont }}>
    <StudioHeader site={site} basePath={basePath} />
    <main className="mx-auto max-w-[1500px] px-5 pb-24 pt-16 md:px-10 md:pt-24">
      <div className="mb-12 grid gap-6 md:grid-cols-[1fr_auto] md:items-end"><div><p className="eyebrow mb-5 text-black/50">{site.settings.brandName} / portfolio</p><h1 className="serif text-[clamp(3.6rem,9vw,8rem)] leading-[.85] tracking-[-.07em]">Selected<br /><em>work.</em></h1></div><p className="max-w-[280px] text-sm leading-6 text-black/60">{site.settings.tagline}</p></div>
      <StudioPortfolio items={site.portfolio} categories={site.categories} layout={site.settings.portfolioLayout} />
    </main>
    <footer className="border-t border-black/15 px-5 py-6 text-[10px] md:px-10">{site.settings.brandName} <span className="float-right opacity-50">Powered by Stillside</span></footer>
  </div>;
}
