import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import { getPublicStudioSite, type StudioSection } from "@/lib/tenant";
import { StudioHeader } from "@/components/studio-header";

type ThemeStyle = CSSProperties & {
  "--studio-accent": string;
  "--studio-paper": string;
  "--studio-ink": string;
  "--studio-heading": string;
  "--studio-body": string;
  "--font-display": string;
  "--font-inter": string;
};

const fontOptions: Record<string, string> = {
  Inter: "var(--face-inter), Arial, sans-serif",
  "Playfair Display": "var(--face-playfair), Georgia, serif",
  Georgia: "Georgia, serif",
  Arial: "Arial, sans-serif",
  "System Sans": "system-ui, sans-serif",
};

function font(value: string) {
  return fontOptions[value] ?? fontOptions.Inter;
}

function ContentSection({ section, site, basePath }: { section: StudioSection; site: NonNullable<Awaited<ReturnType<typeof getPublicStudioSite>>>; basePath: string }) {
  const image = section.imagePath;
  if (section.type === "hero") {
    return (
      <section className="relative grid min-h-[72svh] overflow-hidden bg-[#222] text-white md:min-h-[82svh] md:grid-cols-[1.05fr_.95fr]">
        <div className="relative order-2 min-h-[320px] md:order-1 md:min-h-full">
          {image && <Image src={image} alt="" fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover opacity-85" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <span className="eyebrow absolute bottom-6 left-6 text-white/65">{site.settings.brandName}</span>
        </div>
        <div className="relative order-1 flex flex-col justify-center px-6 py-16 md:order-2 md:px-12 lg:px-20">
          <p className="eyebrow mb-5 text-white/55">{section.eyebrow}</p>
          <h1 className="serif max-w-[680px] text-[clamp(3.6rem,8vw,7.8rem)] leading-[.84] tracking-[-.065em]">{section.title}</h1>
          <p className="mt-7 max-w-[420px] text-sm leading-7 text-white/70">{section.body}</p>
          {section.ctaLabel && <Link href={`${basePath}/book`} className="mt-8 inline-flex w-fit items-center gap-3 border-b border-white/40 pb-3 text-[10px] font-semibold uppercase tracking-[.15em]">{section.ctaLabel}<ArrowUpRight size={14} /></Link>}
        </div>
      </section>
    );
  }

  if (section.type === "featured") {
    const items = site.portfolio.filter((item) => item.featured).slice(0, 4);
    if (!items.length) return null;
    return <section className="mx-auto max-w-[1500px] px-5 py-20 md:px-10 md:py-28">
      <SectionHeading section={section} />
      <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map((item) => <Link key={item.id} href={`${basePath}/work`} className="group">
        <div className="relative aspect-[.82/1] overflow-hidden bg-black/10">{item.imageUrl && <Image src={item.imageUrl} alt={item.altText} fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover transition duration-700 group-hover:scale-105" />}</div>
        <p className="serif mt-3 text-xl">{item.title}</p><p className="eyebrow mt-1 text-black/45">{item.category}</p>
      </Link>)}</div>
    </section>;
  }

  if (section.type === "about" || section.type === "story") {
    return <section className="mx-auto grid max-w-[1500px] gap-10 px-5 py-20 md:grid-cols-[.8fr_1.2fr] md:items-center md:px-10 md:py-28">
      {image && <div className="relative aspect-[.9/1] max-h-[660px] overflow-hidden bg-black/10"><Image src={image} alt={section.title ?? ""} fill sizes="(max-width: 768px) 100vw, 45vw" className="object-cover" /></div>}
      <div className="max-w-[740px]"><p className="eyebrow mb-5 text-[var(--studio-accent)]">{section.eyebrow}</p><h2 className="serif text-[clamp(2.7rem,5vw,5.4rem)] leading-[.95] tracking-[-.055em]">{section.title}</h2><p className="mt-7 whitespace-pre-line text-sm leading-7 opacity-70">{section.body}</p></div>
    </section>;
  }

  if (section.type === "services") {
    if (!site.services.length) return null;
    return <section className="bg-black/[.035] px-5 py-20 md:px-10 md:py-28"><div className="mx-auto max-w-[1500px]"><SectionHeading section={section} /><div className="mt-9 grid gap-5 md:grid-cols-3">{site.services.map((service) => <article key={service.id} className="border-t border-black/15 pt-4">{service.imageUrl && <div className="relative mb-5 aspect-[1.4/1] overflow-hidden"><Image src={service.imageUrl} alt="" fill sizes="33vw" className="object-cover" /></div>}<h3 className="serif text-2xl">{service.title}</h3><p className="mt-2 text-sm leading-6 opacity-65">{service.description}</p></article>)}</div></div></section>;
  }

  if (section.type === "pricing") {
    if (!site.packages.length) return null;
    return <section className="mx-auto max-w-[1500px] px-5 py-20 md:px-10 md:py-28"><SectionHeading section={section} /><div className="mt-9 grid gap-4 md:grid-cols-3">{site.packages.map((item) => <article key={item.id} className="border border-black/15 p-5 md:p-7"><h3 className="serif text-2xl">{item.title}</h3><p className="mt-2 min-h-12 text-sm opacity-65">{item.description}</p><p className="serif mt-6 text-3xl">{item.priceCents === null ? "Ask for details" : new Intl.NumberFormat(undefined, { style: "currency", currency: item.currency }).format(item.priceCents / 100)}</p><ul className="mt-5 space-y-2 border-t border-black/10 pt-4">{item.features.map((feature) => <li key={feature} className="text-xs opacity-70">{feature}</li>)}</ul></article>)}</div></section>;
  }

  if (section.type === "categories") {
    if (!site.categories.length) return null;
    return <section className="bg-ink px-5 py-16 text-paper md:px-10 md:py-20"><div className="mx-auto max-w-[1500px]"><SectionHeading section={section} /><div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4">{site.categories.map((category, index) => <Link key={category.id} href={`${basePath}/work?category=${encodeURIComponent(category.slug)}`} className="flex items-center justify-between border-t border-white/20 py-5"><span className="eyebrow mr-4 text-[var(--studio-accent)]">{String(index + 1).padStart(2, "0")}</span><span className="serif flex-1 text-2xl">{category.name}</span><ArrowUpRight size={15} /></Link>)}</div></div></section>;
  }

  if (section.type === "testimonials") {
    if (!site.testimonials.length) return null;
    const quote = site.testimonials[0];
    return <section className="bg-black/[.035] px-5 py-20 text-center md:px-10 md:py-28"><div className="mx-auto max-w-[1000px]"><p className="eyebrow mb-5 text-[var(--studio-accent)]">{section.eyebrow}</p><blockquote className="serif text-[clamp(2rem,4.7vw,4.4rem)] leading-[1.1] tracking-[-.045em]">“{quote.quote}”</blockquote><p className="eyebrow mt-7 opacity-60">{quote.clientName}{quote.attribution ? ` / ${quote.attribution}` : ""}</p></div></section>;
  }

  if (section.type === "contact" || section.type === "cta") {
    return <section className="bg-[var(--studio-accent)] px-5 py-16 text-white md:px-10 md:py-20"><div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-7 md:flex-row md:items-end"><div><p className="eyebrow text-white/70">{section.eyebrow}</p><h2 className="serif mt-4 max-w-[800px] text-[clamp(3rem,7vw,6.8rem)] leading-[.88] tracking-[-.06em]">{section.title}</h2><p className="mt-5 max-w-[520px] text-sm leading-6 text-white/80">{section.body}</p></div><Link href={`${basePath}/book`} className="inline-flex w-fit items-center gap-3 border-b border-white/50 pb-3 text-[10px] font-semibold uppercase tracking-[.14em]">{section.ctaLabel || "Start a conversation"}<ArrowUpRight size={14} /></Link></div></section>;
  }

  return null;
}

function SectionHeading({ section }: { section: StudioSection }) {
  return <div><p className="eyebrow text-[var(--studio-accent)]">{section.eyebrow}</p><h2 className="serif mt-2 text-4xl tracking-[-.05em] md:text-5xl">{section.title}</h2><p className="mt-3 max-w-[580px] text-sm leading-6 opacity-60">{section.body}</p></div>;
}

export async function StudioPublicSite({ slug, basePath }: { slug: string; basePath: string }) {
  const site = await getPublicStudioSite(slug);
  if (!site) return <main className="grid min-h-[70vh] place-items-center px-5 text-center"><div><p className="eyebrow text-orange">Studio site</p><h1 className="serif mt-4 text-4xl">This photographer hasn&apos;t published a site yet.</h1></div></main>;
  const style: ThemeStyle = {
    "--studio-accent": site.settings.accentColor,
    "--studio-paper": site.settings.backgroundColor,
    "--studio-ink": site.settings.textColor,
    "--studio-heading": font(site.settings.headingFont),
    "--studio-body": font(site.settings.bodyFont),
    "--font-display": font(site.settings.headingFont),
    "--font-inter": font(site.settings.bodyFont),
    backgroundColor: "var(--studio-paper)",
    color: "var(--studio-ink)",
    fontFamily: "var(--studio-body)",
  };
  const sections = site.settings.homepageSections.filter((section) => section.enabled);
  return <div style={style} className="min-h-screen">
    <StudioHeader site={site} basePath={basePath} />
    <main>{sections.map((section) => <ContentSection key={section.id} section={section} site={site} basePath={basePath} />)}</main>
    <footer className="flex flex-col justify-between gap-3 border-t border-black/15 px-5 py-6 text-[10px] sm:flex-row md:px-10"><span>{site.settings.brandName}</span>{site.settings.contactEmail && <a href={`mailto:${site.settings.contactEmail}`} className="hover:text-[var(--studio-accent)]">{site.settings.contactEmail}</a>}<span className="opacity-50">Powered by Stillside</span></footer>
  </div>;
}
