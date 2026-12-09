import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { hasStudioAccess } from "@/lib/admin-auth";
import { createServerSupabase } from "@/lib/supabase/server";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxSize = 25 * 1024 * 1024;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasStudioAccess())) return NextResponse.json({ error: "Studio access is required." }, { status: 403 });
  const { id: galleryId } = await params;
  const form = await request.formData();
  const preview = form.get("preview");
  const original = form.get("original");
  const altText = form.get("altText");
  if (!(preview instanceof File) || !(original instanceof File) || typeof altText !== "string") {
    return NextResponse.json({ error: "Choose both a watermarked preview and the full-resolution original." }, { status: 400 });
  }
  if (![preview, original].every((file) => allowedTypes.has(file.type) && file.size > 0 && file.size <= maxSize)) {
    return NextResponse.json({ error: "Images must be JPG, PNG, or WebP files under 25 MB." }, { status: 400 });
  }

  const photoId = randomUUID();
  const safeExtension = (file: File) => file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";

  try {
    const supabase = await createServerSupabase();
    const { data: gallery, error: galleryError } = await supabase.from("galleries").select("id, studio_id").eq("id", galleryId).maybeSingle();
    if (galleryError) throw new Error(`Gallery lookup failed: ${galleryError.message}`);
    if (!gallery) return NextResponse.json({ error: "Gallery not found." }, { status: 404 });

    const originalPath = `${gallery.studio_id}/${galleryId}/${photoId}-original.${safeExtension(original)}`;
    const previewPath = `${gallery.studio_id}/${galleryId}/${photoId}-preview.${safeExtension(preview)}`;
    const [previewUpload, originalUpload] = await Promise.all([
      supabase.storage.from("gallery-images").upload(previewPath, await preview.arrayBuffer(), { contentType: preview.type, upsert: false }),
      supabase.storage.from("gallery-images").upload(originalPath, await original.arrayBuffer(), { contentType: original.type, upsert: false }),
    ]);
    if (previewUpload.error || originalUpload.error) {
      const failures = [previewUpload.error?.message, originalUpload.error?.message].filter(Boolean).join("; ");
      await supabase.storage.from("gallery-images").remove([previewPath, originalPath]);
      throw new Error(`Image upload failed: ${failures}`);
    }

    const { data: photo, error } = await supabase.from("photos").insert({
      gallery_id: galleryId,
      studio_id: gallery.studio_id,
      storage_path: originalPath,
      preview_path: previewPath,
      alt_text: altText.trim().slice(0, 300) || null,
      file_size: original.size,
    }).select("id, alt_text").single();
    if (error) {
      await supabase.storage.from("gallery-images").remove([previewPath, originalPath]);
      throw new Error(`Photo record could not be created: ${error.message}`);
    }
    return NextResponse.json({ photo }, { status: 201 });
  } catch (error) {
    console.error("Photo upload failed:", error);
    return NextResponse.json({ error: "We couldn't add that photograph. Please try again." }, { status: 500 });
  }
}
