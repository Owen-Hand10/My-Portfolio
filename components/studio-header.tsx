import Image from "next/image";
import Link from "next/link";
import type { StudioSite } from "@/lib/tenant";

export function StudioHeader({ site, basePath }: { site: StudioSite; basePath: string }) {
  return (
    <header className="border-b border-black/10">
      {site.isDraft && <p role="status" className="bg-ink px-5 py-2 text-center text-xs text-paper">Draft preview. Only your team can see this until you publish.</p>}
      <div className="mx-auto flex min-h-[76px] max-w-[1500px] items-center justify-between gap-6 px-5 md:px-10">
        <Link href={basePath || "/"} className="flex items-center gap-3">
          {site.settings.logoUrl
            ? <Image src={site.settings.logoUrl} alt={site.settings.brandName} width={120} height={48} className="h-10 w-auto object-contain" />
            : <span className="text-xs font-semibold tracking-[.17em]">{site.settings.brandName}</span>}
        </Link>
        <nav className="flex items-center gap-5">
          {site.settings.navigation.map((item) => (
            <Link key={`${item.label}-${item.href}`} href={item.href.startsWith("/") ? `${basePath}${item.href}` : item.href} className="eyebrow text-black/65 hover:text-[var(--studio-accent)]">{item.label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
