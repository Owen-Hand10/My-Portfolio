import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Aperture, CalendarDays, Cloud, Globe2, Images, LayoutDashboard, ShieldCheck } from "lucide-react";

const modules = [
  { number: "01", title: "A website that feels like yours", detail: "Make the brand, stories, colors, and pages your own. No code, no one-size-fits-all template.", icon: Globe2 },
  { number: "02", title: "Every client, one clear home", detail: "Projects, bookings, galleries, favorites, and delivery—connected from first hello to final frame.", icon: Images },
  { number: "03", title: "The business, in focus", detail: "See what is booked, what is waiting, and what your clients are loving.", icon: CalendarDays },
];

export function PlatformHome() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      <header className="border-b border-black/10">
        <div className="mx-auto flex h-[76px] max-w-[1500px] items-center justify-between px-5 md:px-10">
          <Link href="/" className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-paper"><Aperture size={17} /></span><span className="text-[11px] font-semibold tracking-[.19em]">STILLSIDE<span className="ml-1 text-orange">®</span></span></Link>
          <nav className="hidden items-center gap-8 md:flex"><a href="#platform" className="text-xs text-ink/60 hover:text-ink">The platform</a><a href="#workflow" className="text-xs text-ink/60 hover:text-ink">How it works</a><Link href="/sign-in" className="text-xs text-ink/60 hover:text-ink">Sign in</Link><Link href="/sign-up" className="inline-flex items-center gap-2 bg-ink px-4 py-3 text-[10px] font-semibold uppercase tracking-[.12em] text-paper hover:bg-orange">Build your studio <ArrowUpRight size={13} /></Link></nav>
          <Link href="/sign-in" className="text-xs text-ink/60 md:hidden">Sign in</Link>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#1d1d1a] text-paper">
        <div className="absolute -right-32 top-[-15rem] h-[46rem] w-[46rem] rounded-full border border-white/10 md:right-[-5rem]"><div className="absolute inset-12 rounded-full border border-white/10"><div className="absolute inset-14 rounded-full border border-white/10" /></div></div>
        <div className="relative mx-auto grid min-h-[76svh] max-w-[1500px] items-end gap-12 px-5 pb-12 pt-20 md:grid-cols-[1.4fr_.6fr] md:px-10 md:pb-16">
          <div>
            <p className="eyebrow mb-7 text-white/55">A workspace for the way you see</p>
            <h1 className="serif max-w-[980px] text-[clamp(4.4rem,11.3vw,10rem)] leading-[.78] tracking-[-.075em]">Your studio.<br /><em className="ml-[.15em] text-[#ded2b9]">Your whole story.</em></h1>
            <div className="mt-9 flex flex-wrap items-center gap-6"><Link href="/sign-up" className="group inline-flex items-center gap-4 bg-orange px-5 py-4 text-[10px] font-semibold uppercase tracking-[.14em] text-white">Create your studio <ArrowUpRight size={15} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" /></Link><a href="#platform" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.14em] text-white/65 hover:text-white">Take a look <ArrowDown size={13} /></a></div>
          </div>
          <div className="max-w-[300px] border-l border-white/20 pl-5 md:mb-2"><p className="serif text-2xl leading-tight">Less time holding it all together. More time behind the lens.</p><p className="eyebrow mt-5 text-white/45">One considered home for the whole business</p></div>
        </div>
        <div className="border-t border-white/15"><div className="mx-auto flex max-w-[1500px] justify-between px-5 py-4 eyebrow text-white/45 md:px-10"><span>BUILT FOR PHOTOGRAPHERS</span><span>WEBSITE · CLIENTS · GALLERIES · BOOKINGS</span><span className="hidden sm:inline">01 — 04 / THE STUDIO</span></div></div>
      </section>

      <section id="platform" className="mx-auto max-w-[1500px] px-5 py-20 md:px-10 md:py-32">
        <div className="grid gap-12 md:grid-cols-[.8fr_1.2fr] md:gap-24">
          <div><p className="eyebrow mb-5 flex items-center gap-3"><span className="h-px w-8 bg-orange" /> The work behind the work</p><h2 className="serif text-5xl leading-[.95] tracking-[-.06em] md:text-7xl">Your craft deserves a better system.</h2></div>
          <div className="grid gap-0 border-t border-black/15 sm:grid-cols-3 sm:border-t-0">
            {modules.map(({ number, title, detail, icon: Icon }) => <article key={number} className="border-b border-black/15 py-6 sm:border-l sm:border-t sm:px-5 sm:first:border-l-0 sm:first:pl-0"><span className="eyebrow text-orange">{number} / THE PRACTICE</span><Icon size={20} className="mt-8 text-ink/50" /><h3 className="serif mt-5 text-2xl leading-tight">{title}</h3><p className="mt-3 text-sm leading-6 text-ink/60">{detail}</p></article>)}
          </div>
        </div>
      </section>

      <section id="workflow" className="bg-[#e6e3da] px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto grid max-w-[1500px] gap-12 md:grid-cols-[1fr_.7fr] md:items-end">
          <div><p className="eyebrow mb-5 text-ink/50">One thoughtful flow / from inquiry to image</p><h2 className="serif max-w-[760px] text-[clamp(3.2rem,7vw,7rem)] leading-[.88] tracking-[-.065em]">The whole process,<br /><em>in one frame.</em></h2></div>
          <div className="space-y-5 border-t border-black/15 pt-5">
            {[
              ["01", "Make it yours", "Set your identity, theme, pages, work, services, and pricing."],
              ["02", "Welcome the inquiry", "A request becomes a client, a project, and a date on your calendar."],
              ["03", "Deliver the feeling", "Curate albums, share a private gallery, and keep client selections together."],
            ].map(([num, title, description]) => <div key={num} className="grid grid-cols-[42px_1fr] gap-3"><span className="eyebrow pt-1 text-orange">{num}</span><div><h3 className="serif text-2xl">{title}</h3><p className="mt-1 max-w-[340px] text-sm leading-6 text-ink/60">{description}</p></div></div>)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: LayoutDashboard, label: "A calmer dashboard", text: "Clients, projects, editing, and analytics organized around your actual day." },
            { icon: ShieldCheck, label: "Private by design", text: "Separate studio workspaces, member roles, protected galleries, and scoped data access." },
            { icon: Cloud, label: "Room to grow", text: "Custom domains, team seats, subscriptions, and an integration-ready data model." },
          ].map(({ icon: Icon, label, text }, index) => <article key={label} className={`border-t border-black/20 py-5 ${index ? "md:pl-6 md:border-l" : ""}`}><Icon size={19} className="text-orange" /><h3 className="serif mt-6 text-2xl">{label}</h3><p className="mt-2 text-sm leading-6 text-ink/60">{text}</p></article>)}
        </div>
      </section>

      <section className="bg-orange px-5 py-16 text-white md:px-10 md:py-20">
        <div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-8 md:flex-row md:items-end"><div><p className="eyebrow text-white/70">A workspace that bends to your way</p><h2 className="serif mt-4 text-[clamp(3.5rem,8vw,7.5rem)] leading-[.82] tracking-[-.07em]">Make room<br /><em>for the work.</em></h2></div><Link href="/sign-up" className="inline-flex w-fit items-center gap-3 border-b border-white/60 pb-3 text-[10px] font-semibold uppercase tracking-[.15em]">Start your studio <ArrowRight size={14} /></Link></div>
      </section>
      <footer className="flex flex-col justify-between gap-3 bg-ink px-5 py-6 text-[9px] uppercase tracking-[.15em] text-white/45 sm:flex-row md:px-10"><span>© {new Date().getFullYear()} Stillside</span><span>Made for the people behind the camera</span><Link href="/sign-in" className="hover:text-white">Studio sign in <ArrowUpRight size={11} className="ml-1 inline" /></Link></footer>
    </main>
  );
}
