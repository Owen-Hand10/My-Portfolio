import { NextResponse } from "next/server";
import { hasStudioAccess } from "@/lib/admin-auth";
import { createServerSupabase } from "@/lib/supabase/server";

type GalleryUpdate = { galleryName?: unknown; downloadsEnabled?: unknown };

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasStudioAccess())) return NextResponse.json({ error: "Studio access is required." }, { status: 403 });
  const { id } = await params;
  let input: GalleryUpdate;
  try {
    input = await request.json() as GalleryUpdate;
  } catch {
    return NextResponse.json({ error: "Send valid gallery changes." }, { status: 400 });
  }
  const updates: { gallery_name?: string; downloads_enabled?: boolean } = {};
  if (typeof input.galleryName === "string") {
    const name = input.galleryName.trim().slice(0, 140);
    if (!name) return NextResponse.json({ error: "Gallery name cannot be empty." }, { status: 400 });
    updates.gallery_name = name;
  }
  if (typeof input.downloadsEnabled === "boolean") updates.downloads_enabled = input.downloadsEnabled;
  if (!Object.keys(updates).length) return NextResponse.json({ error: "There are no valid gallery changes." }, { status: 400 });

  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.from("galleries").update(updates).eq("id", id).select("id, gallery_name, downloads_enabled").maybeSingle();
    if (error) throw new Error(`Gallery could not be updated: ${error.message}`);
    if (!data) return NextResponse.json({ error: "Gallery not found." }, { status: 404 });
    return NextResponse.json({ gallery: data });
  } catch (error) {
    console.error("Gallery update failed:", error);
    return NextResponse.json({ error: "We couldn't update that gallery." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasStudioAccess())) return NextResponse.json({ error: "Studio access is required." }, { status: 403 });
  const { id } = await params;
  try {
    const supabase = await createServerSupabase();
    const { data: photos, error: photosError } = await supabase.from("photos").select("storage_path, preview_path").eq("gallery_id", id);
    if (photosError) throw new Error(`Gallery photos could not be listed: ${photosError.message}`);
    const paths = (photos ?? []).flatMap((photo) => [photo.storage_path, photo.preview_path]);
    if (paths.length) {
      const { error: storageError } = await supabase.storage.from("gallery-images").remove(paths);
      if (storageError) throw new Error(`Gallery files could not be removed: ${storageError.message}`);
    }
    const { error } = await supabase.from("galleries").delete().eq("id", id);
    if (error) throw new Error(`Gallery could not be deleted: ${error.message}`);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Gallery deletion failed:", error);
    return NextResponse.json({ error: "We couldn't delete that gallery." }, { status: 500 });
  }
}
