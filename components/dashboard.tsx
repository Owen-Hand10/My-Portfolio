"use client";

import Link from "next/link";
import Image from "next/image";
import QRCode from "qrcode";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowUpRight, CalendarDays, Camera, Check, Clock3, Eye, FolderPlus, Globe2, ImagePlus, LogOut, Plus, QrCode, Upload, Users, X } from "lucide-react";
import type { EventInput } from "@fullcalendar/core";
import { BookingCalendar } from "@/components/booking-calendar";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";
import workspace from "@/components/workspace/workspace.module.css";

type Booking = {
  id: string;
  client_name: string;
  client_email: string;
  session_type: string;
  booking_date: string;
  preferred_time: string;
  location: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
};
type Studio = { id: string; name: string; slug: string; timezone: string };
type Gallery = {
  id: string;
  gallery_name: string;
  share_slug: string;
  downloads_enabled: boolean;
  view_count: number;
  created_at: string;
  photos: { id: string; download_count: number; favorite_count: number; alt_text: string | null }[];
};
type Overview = { studios: Studio[]; activeStudioId: string; bookings: Booking[]; galleries: Gallery[] };
type NewGallery = { id: string; gallery_name: string; share_slug: string; share_url: string };

const demoData: Overview = {
  studios: [],
  activeStudioId: "",
  bookings: [
    { id: "demo-1", client_name: "Maya Chen", client_email: "maya@example.com", session_type: "Wedding", booking_date: "2026-12-15", preferred_time: "Afternoon", location: "Orcas Island, WA", status: "confirmed" },
    { id: "demo-2", client_name: "Jordan Lee", client_email: "jordan@example.com", session_type: "Portrait session", booking_date: "2026-12-18", preferred_time: "Golden hour", location: "Portland, OR", status: "pending" },
    { id: "demo-3", client_name: "Avery & Sam", client_email: "avery@example.com", session_type: "Couples", booking_date: "2026-12-21", preferred_time: "Morning", location: "Columbia Gorge, OR", status: "pending" },
  ],
  galleries: [
    { id: "demo-gallery", gallery_name: "Maya & Julian — the wedding", share_slug: "sample", downloads_enabled: true, view_count: 84, created_at: "2026-12-01", photos: Array.from({ length: 28 }, (_, index) => ({ id: `p-${index}`, download_count: index % 4, favorite_count: index % 3, alt_text: null })) },
  ],
};

const inputClass = "mt-2 w-full border-b border-black/20 bg-transparent px-0 py-3 text-sm outline-none focus:border-[#2433ff]";

export function Dashboard() {
  const router = useRouter();
  const [overview, setOverview] = useState<Overview>(demoData);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [selectedStudioId, setSelectedStudioId] = useState("");
  const [demoMode, setDemoMode] = useState(!process.env.NEXT_PUBLIC_SUPABASE_URL);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"gallery" | "upload" | "manage" | null>(null);
  const [created, setCreated] = useState<NewGallery | null>(null);
  const [qrData, setQrData] = useState("");
  const [selectedGallery, setSelectedGallery] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    try {
      const query = selectedStudioId ? `?studioId=${encodeURIComponent(selectedStudioId)}` : "";
      const response = await fetch(`/api/admin/overview${query}`, { cache: "no-store" });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error ?? "Could not load studio data.");
      }
      const result = await response.json() as Overview;
      setOverview(result);
      setStudios(result.studios);
      setSelectedStudioId(result.activeStudioId);
      setDemoMode(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load studio data.");
    }
  }, [selectedStudioId]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const events = useMemo<EventInput[]>(() => overview.bookings
    .filter((booking) => booking.status !== "cancelled")
    .map((booking) => ({
      id: booking.id,
      title: `${booking.client_name} · ${booking.session_type}`,
      start: booking.booking_date,
      backgroundColor: booking.status === "confirmed" ? "#1c6b45" : "#2433ff",
      borderColor: "transparent",
      extendedProps: { time: booking.preferred_time },
    })), [overview.bookings]);

  const totalViews = overview.galleries.reduce((sum, gallery) => sum + Number(gallery.view_count || 0), 0);
  const totalDownloads = overview.galleries.reduce((sum, gallery) => sum + gallery.photos.reduce((count, photo) => count + Number(photo.download_count || 0), 0), 0);
  const pendingCount = overview.bookings.filter((booking) => booking.status === "pending").length;
  const activeStudio = studios.find((studio) => studio.id === selectedStudioId);

  async function createGallery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    const payload = {
      galleryName: formData.get("galleryName"),
      clientName: formData.get("clientName"),
      clientEmail: formData.get("clientEmail"),
      password: formData.get("password"),
      downloadsEnabled: formData.get("downloadsEnabled") === "on",
      studioId: selectedStudioId,
    };
    try {
      const response = await fetch("/api/admin/galleries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json() as { gallery?: NewGallery; error?: string };
      if (!response.ok || !result.gallery) throw new Error(result.error ?? "Gallery could not be created.");
      setCreated(result.gallery);
      setQrData(await QRCode.toDataURL(result.gallery.share_url, { width: 420, margin: 2, color: { dark: "#171715", light: "#f2f0e9" } }));
      setModal(null);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gallery could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhotos(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedGallery) return;
    setBusy(true);
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch(`/api/admin/galleries/${encodeURIComponent(selectedGallery)}/photos`, { method: "POST", body: form });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Photo upload failed.");
      formElement.reset();
      setModal(null);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Photo upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function updateBooking(id: string, status: Booking["status"]) {
    setError("");
    try {
      const response = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Booking could not be updated.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Booking could not be updated.");
    }
  }

  async function updateGallery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const gallery = overview.galleries.find((item) => item.id === selectedGallery);
    if (!gallery) return;
    setBusy(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/admin/galleries/${encodeURIComponent(gallery.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          galleryName: formData.get("galleryName"),
          downloadsEnabled: formData.get("downloadsEnabled") === "on",
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Gallery could not be updated.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gallery could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  async function removeGallery(gallery: Gallery) {
    if (gallery.id.startsWith("demo-") || !window.confirm(`Permanently delete “${gallery.gallery_name}” and its photos?`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/galleries/${encodeURIComponent(gallery.id)}`, { method: "DELETE" });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Gallery could not be deleted.");
      setModal(null);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gallery could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto(gallery: Gallery, photoId: string) {
    if (gallery.id.startsWith("demo-") || !window.confirm("Remove this photograph and both stored files?")) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/galleries/${encodeURIComponent(gallery.id)}/photos/${encodeURIComponent(photoId)}`, { method: "DELETE" });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Photograph could not be removed.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Photograph could not be removed.");
    }
  }

  async function signOut() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) await createBrowserClient(url, key).auth.signOut();
    router.replace("/");
  }

  return (
    <div className={workspace.page}>
      <WorkspaceNav studio={activeStudio} current="overview"><button type="button" onClick={signOut}>Sign out</button></WorkspaceNav>

      <main className="mx-auto max-w-[1600px] px-5 py-8 md:px-10 md:py-12">
        {demoMode && <div className="mb-6 flex items-start gap-3 border border-[#2433ff]/25 bg-[#2433ff]/5 p-4 text-xs leading-5 text-[#50505c]"><Camera size={16} className="mt-0.5 shrink-0 text-[#2433ff]" /><p><strong className="text-ink">Preview dashboard.</strong> Sample numbers and a sample gallery are shown. Connect Supabase and sign in as an admin to manage real clients, bookings, and uploads.</p></div>}
        {error && <div role="alert" className="mb-5 flex items-center justify-between border border-[#2433ff]/30 bg-[#2433ff]/5 px-4 py-3 text-sm text-[#2433ff]"><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={15} /></button></div>}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div><h1 className={workspace.title}>Overview</h1>{studios.length > 1 && <label className="eyebrow mt-4 flex max-w-sm items-center gap-3 text-[#50505c]">Studio<select aria-label="Select studio workspace" value={selectedStudioId} onChange={(event) => setSelectedStudioId(event.target.value)} className="min-w-0 flex-1 border-b border-black/20 bg-transparent py-2 text-sm normal-case tracking-normal text-ink">{studios.map((studio) => <option key={studio.id} value={studio.id}>{studio.name}</option>)}</select></label>}</div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => { setCreated(null); setModal("gallery"); }} className="focus-ring inline-flex items-center gap-2 rounded-full bg-[#0a0a0c] px-4 py-3 text-[15px] font-semibold text-white hover:bg-[#2433ff]"><FolderPlus size={14} />New gallery</button>
            <button onClick={() => { setSelectedGallery(overview.galleries[0]?.id ?? ""); setModal("upload"); }} className="focus-ring inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-3 text-[15px] font-semibold hover:border-[#2433ff] hover:text-[#2433ff]"><Upload size={14} />Upload photos</button>
          </div>
        </div>

        <section className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Pending requests", value: pendingCount, change: "Needs your attention", icon: Clock3, color: "text-[#2433ff]" },
            { label: "Upcoming sessions", value: overview.bookings.filter((booking) => booking.status === "confirmed").length, change: "Confirmed in your calendar", icon: CalendarDays, color: "text-[#1c6b45]" },
            { label: "Gallery views", value: totalViews, change: "Across all client galleries", icon: Eye, color: "text-ink" },
            { label: "Photo downloads", value: totalDownloads, change: "Client downloads to date", icon: ArrowDownToLine, color: "text-ink" },
          ].map(({ label, value, change, icon: Icon, color }) => <article key={label} className="border border-black/10 rounded-[24px] bg-white p-5"><div className="flex justify-between"><p className="eyebrow text-[#50505c]">{label}</p><Icon size={16} className={color} /></div><p className="serif mt-5 text-4xl">{value}</p><p className="mt-2 text-[14px] text-[#50505c]">{change}</p></article>)}
        </section>

        <div className="grid gap-8 xl:grid-cols-[1.4fr_.8fr]">
          <section className="border border-black/10 rounded-[24px] bg-white p-4 md:p-6">
            <div className="mb-5 flex items-center justify-between"><div><p className="eyebrow text-[#50505c]">Your availability, at a glance</p><h2 className="serif mt-1 text-3xl tracking-[-.04em]">Studio calendar</h2></div><span className="eyebrow text-[#50505c]">{activeStudio && `Time zone: ${activeStudio.timezone.replaceAll("_", " ")}`}</span></div>
            <BookingCalendar events={events} />
          </section>

          <section className="overflow-hidden rounded-[24px] bg-white">
            <div className="flex items-center justify-between border-b border-black/10 p-5"><div><p className="eyebrow text-[#50505c]">Coming up</p><h2 className="serif mt-1 text-3xl tracking-[-.04em]">The next few</h2></div><span className="grid h-9 w-9 place-items-center rounded-full bg-[#e4e4ea]"><CalendarDays size={16} /></span></div>
            <div className="divide-y divide-black/10">
              {overview.bookings.filter((booking) => booking.status !== "cancelled").slice(0, 4).map((booking) => <article key={booking.id} className="p-5">
                <div className="flex items-start justify-between gap-4"><div><p className="eyebrow text-[#2433ff]">{new Date(`${booking.booking_date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })} <span className="text-[#50505c]">·</span> {booking.preferred_time}</p><h3 className="serif mt-1 text-xl">{booking.client_name}</h3><p className="mt-1 text-xs text-[#50505c]">{booking.session_type} · {booking.location}</p></div><select aria-label={`Update ${booking.client_name} booking status`} value={booking.status} disabled={booking.id.startsWith("demo-")} onChange={(event) => void updateBooking(booking.id, event.target.value as Booking["status"])} className={`eyebrow border-0 bg-transparent text-right ${booking.status === "confirmed" ? "text-[#1c6b45]" : "text-[#2433ff]"}`}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div>
              </article>)}
              {!overview.bookings.length && <p className="p-6 text-sm text-[#50505c]">New requests will show up here.</p>}
            </div>
            <Link href={`/dashboard/planning${activeStudio ? `?studioId=${activeStudio.id}` : ""}`} className="block border-t border-black/10 px-5 py-4 font-semibold hover:text-[#2433ff]">Plan these shoots <ArrowUpRight size={13} className="ml-1 inline" /></Link>
          </section>
        </div>

        <section id="galleries" className="mt-8 overflow-hidden rounded-[24px] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 p-5 md:p-6"><div><p className="eyebrow text-[#50505c]">Delivered with care</p><h2 className="serif mt-1 text-3xl tracking-[-.04em]">Client galleries</h2></div><button onClick={() => setModal("gallery")} className="inline-flex items-center gap-2 text-[15px] font-semibold hover:text-[#2433ff]"><Plus size={15} />Create a gallery</button></div>
          <div className="divide-y divide-black/10">
            {overview.galleries.map((gallery) => {
              return <article key={gallery.id} className="grid gap-5 p-5 md:grid-cols-[1fr_auto_auto] md:items-center md:px-6">
                <div className="flex items-center gap-4"><div className="grid h-12 w-12 place-items-center bg-[#e4e4ea] text-[#50505c]"><Users size={18} /></div><div><h3 className="serif text-xl">{gallery.gallery_name}</h3><Link href={`/gallery/${gallery.share_slug}`} target="_blank" className="mt-1 inline-flex items-center gap-1 text-xs text-[#50505c] hover:text-[#2433ff]">/gallery/{gallery.share_slug} <ArrowUpRight size={11} /></Link></div></div>
                <div className="flex gap-6 text-xs text-[#50505c]"><span><ImagePlus size={13} className="mr-1 inline" />{gallery.photos.length} images</span><span><Eye size={13} className="mr-1 inline" />{gallery.view_count} views</span></div>
                <div className="flex gap-2">
                  <button disabled={gallery.id.startsWith("demo-")} onClick={() => { setSelectedGallery(gallery.id); setModal("manage"); }} className="focus-ring rounded-full border border-black/15 px-4 py-2 text-[14px] hover:border-[#2433ff] disabled:opacity-40">Manage</button>
                  <button disabled={gallery.id.startsWith("demo-")} onClick={() => { setSelectedGallery(gallery.id); setModal("upload"); }} className="focus-ring rounded-full border border-black/15 px-4 py-2 text-[14px] hover:border-[#2433ff] disabled:opacity-40">Add photos</button>
                  <button onClick={async () => { const shareUrl = `${window.location.origin}/gallery/${gallery.share_slug}`; const data = await QRCode.toDataURL(shareUrl, { width: 420, margin: 2, color: { dark: "#171715", light: "#f2f0e9" } }); setCreated({ id: gallery.id, gallery_name: gallery.gallery_name, share_slug: gallery.share_slug, share_url: shareUrl }); setQrData(data); }} aria-label={`Generate QR code for ${gallery.gallery_name}`} className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-black/15 hover:border-[#2433ff] hover:text-[#2433ff]"><QrCode size={15} /></button>
                </div>
              </article>;
            })}
            {!overview.galleries.length && <p className="p-6 text-sm text-[#50505c]">Your first gallery is one click away.</p>}
          </div>
        </section>
      </main>

      {(modal || created) && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0a0a0c]/60 p-4" role="dialog" aria-modal="true">
        <div className="my-auto w-full max-w-[520px] rounded-[24px] bg-white p-6 shadow-2xl md:p-9">
          <div className="mb-6 flex items-start justify-between"><div><p className="eyebrow text-[#2433ff]">{created ? "One more thing" : modal === "gallery" ? "A new collection" : modal === "manage" ? "Gallery settings" : "Add to a collection"}</p><h2 className="serif mt-2 text-3xl tracking-[-.04em]">{created ? "Your gallery is ready." : modal === "gallery" ? "Create a gallery" : modal === "manage" ? "Manage gallery" : "Upload photographs"}</h2></div><button onClick={() => { setCreated(null); setModal(null); }} aria-label="Close dialog" className="grid h-9 w-9 place-items-center rounded-full border border-black/15"><X size={17} /></button></div>
          {created ? <div className="text-center">
            {qrData && <Image src={qrData} alt={`QR code for ${created.gallery_name}`} width={224} height={224} unoptimized className="mx-auto mb-4 border border-black/10 p-2" />}
            <p className="text-sm text-[#50505c]">Share this private link with your client.</p><Link href={`/gallery/${created.share_slug}`} target="_blank" className="mt-3 block break-all text-sm underline underline-offset-4">{created.share_url}</Link>
            <a href={qrData} download={`${created.share_slug}-qr.png`} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0a0a0c] px-5 py-3 text-[15px] font-semibold text-white"><ArrowDownToLine size={14} />Download QR code</a>
            <p className="mt-5 text-xs text-[#50505c]"><Check size={13} className="mr-1 inline text-[#1c6b45]" />Print it, share it, or add it to a thank-you card.</p>
          </div> : modal === "gallery" ? <form onSubmit={createGallery} className="space-y-4">
            <label className="eyebrow block text-[#50505c]">Gallery title<input required name="galleryName" placeholder="The moment, the people, the place" className={inputClass} /></label>
            <div className="grid gap-4 sm:grid-cols-2"><label className="eyebrow block text-[#50505c]">Client name<input required name="clientName" className={inputClass} /></label><label className="eyebrow block text-[#50505c]">Client email<input required type="email" name="clientEmail" className={inputClass} /></label></div>
            <label className="eyebrow block text-[#50505c]">Optional gallery password<input name="password" type="password" minLength={8} placeholder="At least 8 characters" className={inputClass} /></label>
            <label className="flex items-center gap-3 py-2 text-sm"><input type="checkbox" name="downloadsEnabled" className="accent-[#2433ff]" />Allow original downloads</label>
            <p className="text-xs leading-5 text-[#50505c]">A unique private URL and QR code will be created. Upload a watermarked preview and original for each photograph.</p>
            <button disabled={busy || demoMode} className="w-full rounded-full bg-[#0a0a0c] px-5 py-4 text-[15px] font-semibold text-white hover:bg-[#2433ff] disabled:opacity-50">{demoMode ? "Connect Supabase to create galleries" : busy ? "Creating..." : "Create private gallery"}</button>
          </form> : modal === "manage" ? (() => {
            const gallery = overview.galleries.find((item) => item.id === selectedGallery);
            return gallery ? <div>
              <form onSubmit={updateGallery} className="space-y-4">
                <label className="eyebrow block text-[#50505c]">Gallery title<input required name="galleryName" defaultValue={gallery.gallery_name} className={inputClass} /></label>
                <label className="flex items-center gap-3 py-2 text-sm"><input type="checkbox" name="downloadsEnabled" defaultChecked={gallery.downloads_enabled} className="accent-[#2433ff]" />Allow original downloads</label>
                <button disabled={busy} className="w-full rounded-full bg-[#0a0a0c] px-5 py-4 text-[15px] font-semibold text-white hover:bg-[#2433ff] disabled:opacity-50">{busy ? "Saving..." : "Save gallery settings"}</button>
              </form>
              <div className="mt-7 border-t border-black/15 pt-5"><p className="eyebrow mb-3 text-[#50505c]">Photographs / {gallery.photos.length}</p>
                <div className="max-h-48 divide-y divide-black/10 overflow-y-auto">
                  {gallery.photos.map((photo, index) => <div key={photo.id} className="flex items-center justify-between gap-3 py-3"><span className="truncate text-xs">{photo.alt_text || `Photograph ${index + 1}`} <span className="text-[#50505c]">· {photo.favorite_count} favorites · {photo.download_count} downloads</span></span><button onClick={() => void removePhoto(gallery, photo.id)} aria-label={`Remove ${photo.alt_text || `photograph ${index + 1}`}`} className="shrink-0 text-[14px] text-[#2433ff]">Remove</button></div>)}
                  {!gallery.photos.length && <p className="py-4 text-xs text-[#50505c]">No photographs uploaded yet.</p>}
                </div>
              </div>
              <button onClick={() => void removeGallery(gallery)} className="mt-6 border border-[#2433ff]/40 px-4 py-3 text-[15px] font-semibold text-[#2433ff] hover:bg-[#2433ff] hover:text-white">Delete gallery and all files</button>
            </div> : <p className="text-sm text-[#50505c]">Choose a gallery to manage.</p>;
          })() : <form onSubmit={uploadPhotos} className="space-y-5">
            <label className="eyebrow block text-[#50505c]">Client gallery<select required value={selectedGallery} onChange={(event) => setSelectedGallery(event.target.value)} className={inputClass}><option value="">Choose a gallery</option>{overview.galleries.filter((gallery) => !gallery.id.startsWith("demo-")).map((gallery) => <option key={gallery.id} value={gallery.id}>{gallery.gallery_name}</option>)}</select></label>
            <label className="eyebrow block text-[#50505c]">Watermarked preview<input required type="file" name="preview" accept="image/jpeg,image/png,image/webp" className={`${inputClass} file:mr-3 file:border-0 file:bg-[#e4e4ea] file:px-3 file:py-2`} /></label>
            <label className="eyebrow block text-[#50505c]">Full-resolution original<input required type="file" name="original" accept="image/jpeg,image/png,image/webp" className={`${inputClass} file:mr-3 file:border-0 file:bg-[#e4e4ea] file:px-3 file:py-2`} /></label>
            <label className="eyebrow block text-[#50505c]">Alt text for accessibility<input name="altText" maxLength={300} placeholder="Describe the photograph" className={inputClass} /></label>
            <button disabled={busy || !selectedGallery || demoMode} className="w-full rounded-full bg-[#0a0a0c] px-5 py-4 text-[15px] font-semibold text-white hover:bg-[#2433ff] disabled:opacity-50">{busy ? "Uploading..." : "Add photograph"}</button>
          </form>}
        </div>
      </div>}
    </div>
  );
}
