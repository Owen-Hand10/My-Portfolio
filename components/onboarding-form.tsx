"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const fieldClass = "mt-2 w-full border-b border-black/20 bg-transparent py-3 text-sm outline-none focus:border-orange";

export function OnboardingForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [slug, setSlug] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/studios/provision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          slug: formData.get("slug"),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Your studio could not be created.");
      router.replace("/dashboard");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your studio could not be created.");
      setPending(false);
    }
  }

  function updateSlug(event: ChangeEvent<HTMLInputElement>) {
    setSlug(event.currentTarget.value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 63));
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#e6e3da] px-5 py-14">
      <section className="w-full max-w-[520px] bg-paper p-8 shadow-xl md:p-12">
        <p className="eyebrow text-orange">STILLSIDE / YOUR STUDIO</p>
        <h1 className="serif mt-4 text-4xl tracking-[-.04em]">Make it yours.</h1>
        <p className="mt-4 text-sm leading-6 text-ink/60">Set up your photography studio. You can add your brand, portfolio, team, and client galleries next.</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="eyebrow block text-ink/55">
            Studio name
            <input required minLength={2} maxLength={100} name="name" onChange={updateSlug} className={fieldClass} placeholder="Northlight Studio" />
          </label>
          <label className="eyebrow block text-ink/55">
            Studio URL
            <span className="mt-2 flex items-center border-b border-black/20 text-sm focus-within:border-orange">
              <span className="py-3 text-ink/45">/s/</span>
              <input required minLength={3} maxLength={63} name="slug" value={slug} onChange={(event) => setSlug(event.currentTarget.value)} pattern="[a-z0-9][a-z0-9\-]{1,61}[a-z0-9]" className="w-full bg-transparent py-3 outline-none" placeholder="northlight-studio" />
            </span>
          </label>
          {error && <p role="alert" className="text-sm text-orange">{error}</p>}
          <button disabled={pending} className="w-full bg-ink px-5 py-4 text-[10px] font-semibold uppercase tracking-[.15em] text-paper transition hover:bg-orange disabled:opacity-60">
            {pending ? "Creating your studio..." : "Create studio"}
          </button>
        </form>
        <p className="mt-6 text-xs text-ink/50">Already have your studio? <Link href="/dashboard" className="underline underline-offset-4">Go to dashboard</Link></p>
      </section>
    </main>
  );
}
