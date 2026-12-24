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

const inputClass = "mt-2 w-full border-b border-[color:var(--line)] bg-transparent px-0 py-3 text-sm outline-none focus:border-[var(--strong)]";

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
        <section id="galleries" data-surface className="mt-8 overflow-hidden rounded-[var(--radius)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[color:var(--line)] p-5 md:p-6"><div><h2 className="serif text-3xl tracking-[-.04em]">Client galleries</h2></div><button onClick={() => { setError(""); setModal("gallery"); }} className="inline-flex items-center gap-2 text-[15px] font-semibold hover:text-[var(--strong)]"><Plus size={15} />Create a gallery</button></div>
          <div className="divide-y divide-[color:var(--line)]">
            {galleries.map((gallery) => {
              return <article key={gallery.id} className="grid gap-5 p-5 md:grid-cols-[1fr_auto_auto] md:items-center md:px-6">
                <div className="flex items-center gap-4"><div className="grid h-12 w-12 place-items-center bg-[var(--tint-more)] text-[var(--quiet)]"><Users size={18} /></div><div><h3 className="serif text-xl">{gallery.gallery_name}</h3><Link href={`/gallery/${gallery.share_slug}`} target="_blank" className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--quiet)] hover:text-[var(--strong)]">/gallery/{gallery.share_slug} <ArrowUpRight size={11} /></Link></div></div>
                <div className="flex gap-6 text-xs text-[var(--quiet)]"><span><ImagePlus size={13} className="mr-1 inline" />{gallery.photos.length} images</span><span><Eye size={13} className="mr-1 inline" />{gallery.view_count} views</span></div>
                <div className="flex gap-2">
                  <button onClick={() => { setSelectedGallery(gallery.id); setError(""); setModal("manage"); }} className="focus-ring rounded-full border border-[color:var(--line)] px-4 py-2 text-[14px] hover:border-[var(--strong)] disabled:opacity-40">Manage</button>
                  <button onClick={() => { setSelectedGallery(gallery.id); setMarked(null); setAdded(""); setError(""); setModal("upload"); }} className="focus-ring rounded-full border border-[color:var(--line)] px-4 py-2 text-[14px] hover:border-[var(--strong)] disabled:opacity-40">Add photos</button>
                  <button onClick={async () => { const shareUrl = `${window.location.origin}/gallery/${gallery.share_slug}`; const data = await QRCode.toDataURL(shareUrl, { width: 420, margin: 2, color: { dark: "#171715", light: "#f2f0e9" } }); setCreated({ id: gallery.id, gallery_name: gallery.gallery_name, share_slug: gallery.share_slug, share_url: shareUrl }); setQrData(data); }} aria-label={`Generate QR code for ${gallery.gallery_name}`} className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-[color:var(--line)] hover:border-[var(--strong)] hover:text-[var(--strong)]"><QrCode size={15} /></button>
                </div>
              </article>;
            })}
            {!galleries.length && <p className="p-6 text-sm text-[var(--quiet)]">Send a client their finished photographs here, behind a password.</p>}
          </div>
        </section>

      {(modal || created) && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true">
        <div data-surface className="my-auto w-full max-w-[520px] rounded-[var(--radius)] p-6 shadow-2xl md:p-9">
          <div className="mb-6 flex items-start justify-between"><div><p className="eyebrow text-[var(--strong)]">{created ? "One more thing" : modal === "gallery" ? "A new collection" : modal === "manage" ? "Gallery settings" : "Add to a collection"}</p><h2 className="serif mt-2 text-3xl tracking-[-.04em]">{created ? "Your gallery is ready." : modal === "gallery" ? "Create a gallery" : modal === "manage" ? "Manage gallery" : "Upload photographs"}</h2></div><button onClick={() => { setCreated(null); setModal(null); }} aria-label="Close dialog" className="grid h-9 w-9 place-items-center rounded-full border border-[color:var(--line)]"><X size={17} /></button></div>
          {error && modal && <p role="alert" className={`${workspace.status} ${workspace.error}`}>{error}</p>}
          {created ? <div className="text-center">
            {qrData && <Image src={qrData} alt={`QR code for ${created.gallery_name}`} width={224} height={224} unoptimized className="mx-auto mb-4 border border-[color:var(--line)] p-2" />}
            <p className="text-sm text-[var(--quiet)]">Share this private link with your client.</p><Link href={`/gallery/${created.share_slug}`} target="_blank" className="mt-3 block break-all text-sm underline underline-offset-4">{created.share_url}</Link>
            <a href={qrData} download={`${created.share_slug}-qr.png`} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--fg)] px-5 py-3 text-[15px] font-semibold text-[var(--bg)]"><ArrowDownToLine size={14} />Download QR code</a>
            <p className="mt-5 text-xs text-[var(--quiet)]"><Check size={13} className="mr-1 inline text-[var(--strong)]" />Print it, share it, or add it to a thank-you card.</p>
          </div> : modal === "gallery" ? <form onSubmit={createGallery} className="space-y-4">
            <label className="eyebrow block text-[var(--quiet)]">Gallery title<input required name="galleryName" placeholder="The moment, the people, the place" className={inputClass} /></label>
            <div className="grid gap-4 sm:grid-cols-2"><label className="eyebrow block text-[var(--quiet)]">Client name<input required name="clientName" className={inputClass} /></label><label className="eyebrow block text-[var(--quiet)]">Client email<input required type="email" name="clientEmail" className={inputClass} /></label></div>
            <label className="eyebrow block text-[var(--quiet)]">Optional gallery password<input name="password" type="password" minLength={8} placeholder="At least 8 characters" className={inputClass} /></label>
            <label className="flex items-center gap-3 py-2 text-sm"><input type="checkbox" name="downloadsEnabled" className="accent-[var(--accent)]" />Allow original downloads</label>
            <p className="text-xs leading-5 text-[var(--quiet)]">A unique private URL and QR code will be created. You can add photos right after.</p>
            <button disabled={busy} className="w-full rounded-full bg-[var(--fg)] px-5 py-4 text-[15px] font-semibold text-[var(--bg)] hover:bg-[var(--accent)] hover:text-[var(--on-accent)] disabled:opacity-50">{busy ? "Creating..." : "Create private gallery"}</button>
          </form> : modal === "manage" ? (() => {
            const gallery = galleries.find((item) => item.id === selectedGallery);
            return gallery ? <div>
              <form onSubmit={updateGallery} className="space-y-4">
                <label className="eyebrow block text-[var(--quiet)]">Gallery title<input required name="galleryName" defaultValue={gallery.gallery_name} className={inputClass} /></label>
                <label className="flex items-center gap-3 py-2 text-sm"><input type="checkbox" name="downloadsEnabled" defaultChecked={gallery.downloads_enabled} className="accent-[var(--accent)]" />Allow original downloads</label>
                <button disabled={busy} className="w-full rounded-full bg-[var(--fg)] px-5 py-4 text-[15px] font-semibold text-[var(--bg)] hover:bg-[var(--accent)] hover:text-[var(--on-accent)] disabled:opacity-50">{busy ? "Saving..." : "Save gallery settings"}</button>
              </form>
              <div className="mt-7 border-t border-[color:var(--line)] pt-5"><p className="eyebrow mb-3 text-[var(--quiet)]">Photographs / {gallery.photos.length}</p>
                <div className="max-h-48 divide-y divide-[color:var(--line)] overflow-y-auto">
                  {gallery.photos.map((photo, index) => <div key={photo.id} className="flex items-center justify-between gap-3 py-3"><span className="truncate text-xs">{photo.alt_text || `Photograph ${index + 1}`} <span className="text-[var(--quiet)]">· {photo.favorite_count} favorites · {photo.download_count} downloads</span></span><button onClick={() => void removePhoto(gallery, photo.id)} aria-label={`Remove ${photo.alt_text || `photograph ${index + 1}`}`} className="shrink-0 text-[14px] text-[var(--strong)]">Remove</button></div>)}
                  {!gallery.photos.length && <p className="py-4 text-xs text-[var(--quiet)]">No photographs uploaded yet.</p>}
                </div>
              </div>
              <button onClick={() => void removeGallery(gallery)} className="mt-6 border border-[var(--line)] px-4 py-3 text-[15px] font-semibold text-[var(--strong)] hover:bg-[var(--accent)] hover:text-[var(--on-accent)]">Delete gallery and all files</button>
            </div> : <p className="text-sm text-[var(--quiet)]">Choose a gallery to manage.</p>;
          })() : <div className="space-y-5">
            <label className="eyebrow block text-[var(--quiet)]">Client gallery<select required disabled={busy} value={selectedGallery} onChange={(event) => { setSelectedGallery(event.target.value); setMarked(null); setAdded(""); setError(""); }} className={inputClass}><option value="">Choose a gallery</option>{galleries.map((gallery) => <option key={gallery.id} value={gallery.id}>{gallery.gallery_name}</option>)}</select></label>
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
