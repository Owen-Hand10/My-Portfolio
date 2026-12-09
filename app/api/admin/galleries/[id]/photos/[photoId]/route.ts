import { NextResponse } from "next/server";
import { hasStudioAccess } from "@/lib/admin-auth";
import { createServerSupabase } from "@/lib/supabase/server";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; photoId: string }> }) {
  if (!(await hasStudioAccess())) return NextResponse.json({ error: "Studio access is required." }, { status: 403 });
  const { id: galleryId, photoId } = await params;
  try {
    const supabase = await createServerSupabase();
    const { data: photo, error: photoError } = await supabase
      .from("photos")
      .select("id, storage_path, preview_path")
      .eq("id", photoId)
      .eq("gallery_id", galleryId)
      .maybeSingle();
    if (photoError) throw new Error(`Photo lookup failed: ${photoError.message}`);
    if (!photo) return NextResponse.json({ error: "Photograph not found." }, { status: 404 });
    const { error: storageError } = await supabase.storage.from("gallery-images").remove([photo.storage_path, photo.preview_path]);
    if (storageError) throw new Error(`Photo files could not be removed: ${storageError.message}`);
    const { error } = await supabase.from("photos").delete().eq("id", photoId);
    if (error) throw new Error(`Photo record could not be removed: ${error.message}`);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Photo deletion failed:", error);
    return NextResponse.json({ error: "We couldn't remove that photograph." }, { status: 500 });
  }
}
