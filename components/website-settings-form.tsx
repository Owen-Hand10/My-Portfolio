"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";

type StudioInfo = { id: string; name: string; slug: string; status: string };
type WebsiteSettings = {
  brandName: string;
  tagline: string;
  contactEmail: string;
  accentColor: string;
  backgroundColor: string;
  heroEyebrow: string;
  heroTitle: string;
  heroBody: string;
};

const fieldClass = "mt-2 w-full border-b border-black/20 bg-transparent py-3 text-sm outline-none focus:border-orange";

export function WebsiteSettingsForm({ studio, settings, canPublish }: { studio: StudioInfo; settings: WebsiteSettings; canPublish: boolean }) {
  const [isPublished, setIsPublished] = useState(studio.status === "published");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(formData: FormData, publish: boolean) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/studios/site", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studioId: studio.id,
          brandName: formData.get("brandName"),
          tagline: formData.get("tagline"),
          contactEmail: formData.get("contactEmail"),
          accentColor: formData.get("accentColor"),
          backgroundColor: formData.get("backgroundColor"),
          heroEyebrow: formData.get("heroEyebrow"),
          heroTitle: formData.get("heroTitle"),
          heroBody: formData.get("heroBody"),
          publish,
        }),
      });
      const result = await response.json() as { error?: string; published?: boolean };
      if (!response.ok) throw new Error(result.error ?? "Website settings could not be saved.");
      if (result.published) setIsPublished(true);
      setMessage(result.published ? "Website saved and published." : "Website settings saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Website settings could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f6f2]">
      <header className="border-b border-black/10 bg-paper px-5 py-5 md:px-10">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs text-ink/60 hover:text-orange"><ArrowLeft size={14} />Dashboard</Link>
          <Link href={`/s/${studio.slug}`} target="_blank" className="inline-flex items-center gap-2 text-xs text-ink/60 hover:text-orange">Preview site<ArrowUpRight size={13} /></Link>
        </div>
      </header>
      <div className="mx-auto max-w-[1100px] px-5 py-10 md:px-10 md:py-16">
        <p className="eyebrow text-orange">YOUR WEBSITE / {studio.name}</p>
        <h1 className="serif mt-3 text-5xl tracking-[-.055em] md:text-6xl">Set the scene.</h1>
        <p className="mt-4 max-w-[620px] text-sm leading-6 text-ink/60">Shape the first impression with your studio identity, color, and homepage introduction.</p>

        <form onSubmit={(event) => { event.preventDefault(); void save(new FormData(event.currentTarget), false); }} className="mt-10 grid gap-10 lg:grid-cols-[1fr_.7fr]">
          <section className="space-y-7 border border-black/10 bg-paper p-6 md:p-8">
            <div><p className="eyebrow text-ink/45">STUDIO IDENTITY</p>
              <label className="eyebrow mt-6 block text-ink/55">Brand name<input required maxLength={100} name="brandName" defaultValue={settings.brandName} className={fieldClass} /></label>
              <label className="eyebrow mt-6 block text-ink/55">Tagline<textarea maxLength={300} name="tagline" defaultValue={settings.tagline} rows={2} className={`${fieldClass} resize-y`} /></label>
              <label className="eyebrow mt-6 block text-ink/55">Contact email<input type="email" maxLength={254} name="contactEmail" defaultValue={settings.contactEmail} className={fieldClass} /></label>
            </div>
            <div className="border-t border-black/10 pt-6"><p className="eyebrow text-ink/45">COLOR PALETTE</p>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <label className="eyebrow text-ink/55">Accent color<input type="color" name="accentColor" defaultValue={settings.accentColor} className="mt-3 h-12 w-full cursor-pointer border border-black/10 bg-transparent p-1" /></label>
                <label className="eyebrow text-ink/55">Page background<input type="color" name="backgroundColor" defaultValue={settings.backgroundColor} className="mt-3 h-12 w-full cursor-pointer border border-black/10 bg-transparent p-1" /></label>
              </div>
            </div>
            <button disabled={busy} className="bg-ink px-5 py-4 text-[10px] font-semibold uppercase tracking-[.14em] text-paper hover:bg-orange disabled:opacity-60">{busy ? "Saving..." : "Save changes"}</button>
          </section>

          <section className="space-y-6 border border-black/10 bg-paper p-6 md:p-8">
            <div><p className="eyebrow text-ink/45">HOMEPAGE INTRODUCTION</p>
              <label className="eyebrow mt-6 block text-ink/55">Eyebrow<input maxLength={100} name="heroEyebrow" defaultValue={settings.heroEyebrow} className={fieldClass} placeholder="Portraits, honestly told" /></label>
              <label className="eyebrow mt-6 block text-ink/55">Headline<input required maxLength={160} name="heroTitle" defaultValue={settings.heroTitle} className={fieldClass} placeholder="Your story, in its own light." /></label>
              <label className="eyebrow mt-6 block text-ink/55">Introduction<textarea maxLength={800} name="heroBody" defaultValue={settings.heroBody} rows={5} className={`${fieldClass} resize-y`} placeholder="Tell visitors what makes your work yours." /></label>
            </div>
            {message && <p role="status" className="flex items-center gap-2 text-sm text-olive"><Check size={15} />{message}</p>}
            {error && <p role="alert" className="text-sm text-orange">{error}</p>}
            {canPublish && !isPublished && <button type="button" disabled={busy} onClick={(event) => {
              const form = event.currentTarget.form;
              if (form) void save(new FormData(form), true);
            }} className="border border-orange px-5 py-4 text-[10px] font-semibold uppercase tracking-[.14em] text-orange hover:bg-orange hover:text-white disabled:opacity-60">{busy ? "Publishing..." : "Save and publish website"}</button>}
          </section>
        </form>
      </div>
    </main>
  );
}
