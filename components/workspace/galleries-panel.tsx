"use client";

import Link from "next/link";
import Image from "next/image";
import QRCode from "qrcode";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowUpRight, Check, Eye, ImagePlus, Plus, QrCode, Users, X } from "lucide-react";
import { addGalleryPhoto } from "./gallery-photo";
import workspace from "./workspace.module.css";

export type Gallery = {
  id: string;
  gallery_name: string;
  share_slug: string;
  downloads_enabled: boolean;
  view_count: number;
  created_at: string;
  photos: { id: string; download_count: number; favorite_count: number; alt_text: string | null }[];
};
type NewGallery = { id: string; gallery_name: string; share_slug: string; share_url: string };

const inputClass = "mt-2 w-full border-b border-black/20 bg-transparent px-0 py-3 text-sm outline-none focus:border-[#2433ff]";

/** Private galleries for finished work: create one, add photographs, share the link or QR code. */
export function GalleriesPanel({ studioId, studioName, galleries }: { studioId: string; studioName: string; galleries: Gallery[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"gallery" | "upload" | "manage" | null>(null);
  const [created, setCreated] = useState<NewGallery | null>(null);
  const [qrData, setQrData] = useState("");
  const [selectedGallery, setSelectedGallery] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [added, setAdded] = useState("");
  const [dragging, setDragging] = useState(false);
  // Until the photographer chooses, previews are marked only in galleries that don't allow downloads.
  const [marked, setMarked] = useState<boolean | null>(null);
  const watermarked = marked ?? !galleries.find((gallery) => gallery.id === selectedGallery)?.downloads_enabled;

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
      studioId,
    };
    try {
      const response = await fetch("/api/admin/galleries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json() as { gallery?: NewGallery; error?: string };
      if (!response.ok || !result.gallery) throw new Error(result.error ?? "Gallery could not be created.");
      setCreated(result.gallery);
      setQrData(await QRCode.toDataURL(result.gallery.share_url, { width: 420, margin: 2, color: { dark: "#171715", light: "#f2f0e9" } }));
      setModal(null);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gallery could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhotos(files: File[], watermark: string) {
    if (!files.length || !selectedGallery || busy) return;
    setBusy(true);
    setError("");
    setAdded("");
    const failed: string[] = [];
    for (const [index, file] of files.entries()) {
      setProgress(files.length > 1 ? `Adding ${index + 1} of ${files.length}` : "Adding your photo");
      try {
        await addGalleryPhoto({ studioId, galleryId: selectedGallery, file, watermark });
      } catch (reason) {
        failed.push(reason instanceof Error ? reason.message : `${file.name} could not be added.`);
      }
    }
    const count = files.length - failed.length;
    setProgress("");
    setAdded(count ? `${count === 1 ? "Photo" : `${count} photos`} added.` : "");
    setError(failed.join(" "));
    setBusy(false);
    if (count) router.refresh();
  }

  async function updateGallery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const gallery = galleries.find((item) => item.id === selectedGallery);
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
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gallery could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  async function removeGallery(gallery: Gallery) {
    if (!window.confirm(`Permanently delete “${gallery.gallery_name}” and its photos?`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/galleries/${encodeURIComponent(gallery.id)}`, { method: "DELETE" });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Gallery could not be deleted.");
      setModal(null);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gallery could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto(gallery: Gallery, photoId: string) {
    if (!window.confirm("Remove this photograph and both stored files?")) return;
    setError("");
    try {
      const response = await fetch(`/api/admin/galleries/${encodeURIComponent(gallery.id)}/photos/${encodeURIComponent(photoId)}`, { method: "DELETE" });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Photograph could not be removed.");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Photograph could not be removed.");
    }
  }

  return (
    <>
      {error && !modal && <p role="alert" className={`${workspace.status} ${workspace.error}`}>{error}</p>}
        <section id="galleries" className="mt-8 overflow-hidden rounded-[24px] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 p-5 md:p-6"><div><h2 className="serif text-3xl tracking-[-.04em]">Client galleries</h2></div><button onClick={() => { setError(""); setModal("gallery"); }} className="inline-flex items-center gap-2 text-[15px] font-semibold hover:text-[#2433ff]"><Plus size={15} />Create a gallery</button></div>
          <div className="divide-y divide-black/10">
            {galleries.map((gallery) => {
              return <article key={gallery.id} className="grid gap-5 p-5 md:grid-cols-[1fr_auto_auto] md:items-center md:px-6">
                <div className="flex items-center gap-4"><div className="grid h-12 w-12 place-items-center bg-[#e4e4ea] text-[#50505c]"><Users size={18} /></div><div><h3 className="serif text-xl">{gallery.gallery_name}</h3><Link href={`/gallery/${gallery.share_slug}`} target="_blank" className="mt-1 inline-flex items-center gap-1 text-xs text-[#50505c] hover:text-[#2433ff]">/gallery/{gallery.share_slug} <ArrowUpRight size={11} /></Link></div></div>
                <div className="flex gap-6 text-xs text-[#50505c]"><span><ImagePlus size={13} className="mr-1 inline" />{gallery.photos.length} images</span><span><Eye size={13} className="mr-1 inline" />{gallery.view_count} views</span></div>
                <div className="flex gap-2">
                  <button onClick={() => { setSelectedGallery(gallery.id); setError(""); setModal("manage"); }} className="focus-ring rounded-full border border-black/15 px-4 py-2 text-[14px] hover:border-[#2433ff] disabled:opacity-40">Manage</button>
                  <button onClick={() => { setSelectedGallery(gallery.id); setMarked(null); setAdded(""); setError(""); setModal("upload"); }} className="focus-ring rounded-full border border-black/15 px-4 py-2 text-[14px] hover:border-[#2433ff] disabled:opacity-40">Add photos</button>
                  <button onClick={async () => { const shareUrl = `${window.location.origin}/gallery/${gallery.share_slug}`; const data = await QRCode.toDataURL(shareUrl, { width: 420, margin: 2, color: { dark: "#171715", light: "#f2f0e9" } }); setCreated({ id: gallery.id, gallery_name: gallery.gallery_name, share_slug: gallery.share_slug, share_url: shareUrl }); setQrData(data); }} aria-label={`Generate QR code for ${gallery.gallery_name}`} className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-black/15 hover:border-[#2433ff] hover:text-[#2433ff]"><QrCode size={15} /></button>
                </div>
              </article>;
            })}
            {!galleries.length && <p className="p-6 text-sm text-[#50505c]">Send a client their finished photographs here, behind a password.</p>}
          </div>
        </section>

      {(modal || created) && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0a0a0c]/60 p-4" role="dialog" aria-modal="true">
        <div className="my-auto w-full max-w-[520px] rounded-[24px] bg-white p-6 shadow-2xl md:p-9">
          <div className="mb-6 flex items-start justify-between"><div><p className="eyebrow text-[#2433ff]">{created ? "One more thing" : modal === "gallery" ? "A new collection" : modal === "manage" ? "Gallery settings" : "Add to a collection"}</p><h2 className="serif mt-2 text-3xl tracking-[-.04em]">{created ? "Your gallery is ready." : modal === "gallery" ? "Create a gallery" : modal === "manage" ? "Manage gallery" : "Upload photographs"}</h2></div><button onClick={() => { setCreated(null); setModal(null); }} aria-label="Close dialog" className="grid h-9 w-9 place-items-center rounded-full border border-black/15"><X size={17} /></button></div>
          {error && modal && <p role="alert" className={`${workspace.status} ${workspace.error}`}>{error}</p>}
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
            <p className="text-xs leading-5 text-[#50505c]">A unique private URL and QR code will be created. You can add photos right after.</p>
            <button disabled={busy} className="w-full rounded-full bg-[#0a0a0c] px-5 py-4 text-[15px] font-semibold text-white hover:bg-[#2433ff] disabled:opacity-50">{busy ? "Creating..." : "Create private gallery"}</button>
          </form> : modal === "manage" ? (() => {
            const gallery = galleries.find((item) => item.id === selectedGallery);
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
          })() : <div className="space-y-5">
            <label className="eyebrow block text-[#50505c]">Client gallery<select required disabled={busy} value={selectedGallery} onChange={(event) => { setSelectedGallery(event.target.value); setMarked(null); setAdded(""); setError(""); }} className={inputClass}><option value="">Choose a gallery</option>{galleries.map((gallery) => <option key={gallery.id} value={gallery.id}>{gallery.gallery_name}</option>)}</select></label>
            <label className={workspace.check}><input type="checkbox" checked={watermarked} disabled={busy} onChange={(event) => setMarked(event.target.checked)} /><span>Write “{studioName}” across the photos clients see. Downloads stay clean.</span></label>
            <label
              className={`${workspace.drop} ${dragging ? workspace.dropActive : ""}`}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => { event.preventDefault(); setDragging(false); void uploadPhotos([...event.dataTransfer.files], watermarked ? studioName : ""); }}
            >
              <input className={workspace.fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy || !selectedGallery} onChange={(event) => { void uploadPhotos([...event.target.files ?? []], watermarked ? studioName : ""); event.target.value = ""; }} />
              <b>{progress || "Drop photos here, or choose files"}</b>
              <span>JPG, PNG or WebP, up to 25 MB each. Originals are kept at full size.</span>
            </label>
            <p className={workspace.status} role="status">{added}</p>
          </div>}
        </div>
      </div>}
    </>
  );
}
