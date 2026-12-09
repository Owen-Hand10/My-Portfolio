"use client";

import { FormEvent, useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { sessionTypes } from "@/lib/data";

const fieldClass = "w-full border-0 border-b border-black/20 bg-transparent px-0 py-3 text-sm outline-none transition placeholder:text-ink/35 focus:border-orange";

export function BookingForm({ studioSlug = "" }: { studioSlug?: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = { ...Object.fromEntries(formData.entries()), studioSlug };
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "We couldn't send your request.");
      setStatus("sent");
      setMessage(result.message ?? "Your note is on its way. I’ll be in touch soon.");
      form.reset();
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-8">
      {status === "sent" && <div role="status" className="flex items-center gap-3 border border-green-800/20 bg-green-900/5 p-4 text-sm"><Check size={17} />{message}</div>}
      {status === "error" && <p role="alert" className="border border-orange/30 bg-orange/5 p-4 text-sm text-orange">{message}</p>}
      <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
        <label className="eyebrow text-ink/55">Your name<input required name="name" autoComplete="name" placeholder="How should I call you?" className={`${fieldClass} mt-2 normal-case tracking-normal text-ink`} /></label>
        <label className="eyebrow text-ink/55">Email address<input required type="email" name="email" autoComplete="email" placeholder="you@example.com" className={`${fieldClass} mt-2 normal-case tracking-normal text-ink`} /></label>
        <label className="eyebrow text-ink/55">Phone number <span className="normal-case tracking-normal text-ink/35">(optional)</span><input type="tel" name="phone" autoComplete="tel" placeholder="+1 (555) 000-0000" className={`${fieldClass} mt-2 normal-case tracking-normal text-ink`} /></label>
        <label className="eyebrow text-ink/55">What are we making?<select required name="sessionType" defaultValue="" className={`${fieldClass} mt-2 cursor-pointer normal-case tracking-normal text-ink`}><option value="" disabled>Choose your kind of story</option>{sessionTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
        <label className="eyebrow text-ink/55">Date you have in mind<input required type="date" name="date" className={`${fieldClass} mt-2 normal-case tracking-normal text-ink`} /></label>
        <label className="eyebrow text-ink/55">A good time<select required name="preferredTime" defaultValue="" className={`${fieldClass} mt-2 cursor-pointer normal-case tracking-normal text-ink`}><option value="" disabled>Pick a time of day</option><option>Morning</option><option>Midday</option><option>Afternoon</option><option>Golden hour</option><option>Evening</option><option>Flexible</option></select></label>
        <label className="eyebrow text-ink/55 sm:col-span-2">Where should we meet?<input required name="location" placeholder="A place, a neighborhood, or somewhere new" className={`${fieldClass} mt-2 normal-case tracking-normal text-ink`} /></label>
        <label className="eyebrow text-ink/55 sm:col-span-2">Anything else I should know?<textarea name="notes" rows={3} maxLength={1500} placeholder="Tell me the little things. The big things. Whatever feels right." className={`${fieldClass} mt-2 resize-y normal-case tracking-normal text-ink`} /></label>
      </div>
      <div className="flex flex-col gap-5 border-t border-black/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[360px] text-xs leading-5 text-ink/50">No pressure, no commitment. Just a note to start a conversation.</p>
        <button disabled={status === "sending"} className="focus-ring group inline-flex items-center justify-center gap-3 bg-ink px-6 py-4 text-[10px] font-semibold uppercase tracking-[.15em] text-paper transition hover:bg-orange disabled:cursor-wait disabled:opacity-60">
          {status === "sending" ? "Sending your note..." : "Send the first note"} <ArrowUpRight size={14} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
        </button>
      </div>
    </form>
  );
}
