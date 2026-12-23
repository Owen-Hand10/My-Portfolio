import { NextRequest, NextResponse } from "next/server";
import { fileName } from "@/lib/download-parts";
import { verifyGalleryTicket } from "@/lib/gallery-access";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; photoId: string }> },
) {
  try {
    const { slug, photoId } = await params;
    const supabase = createAdminSupabase();
    const { data: gallery, error: galleryError } = await supabase
      .from("galleries")
      .select("id, downloads_enabled")
      .eq("share_slug", slug)
      .maybeSingle();
    if (galleryError) throw new Error(`Gallery lookup failed: ${galleryError.message}`);
    if (!gallery || !verifyGalleryTicket(request.cookies.get("gallery_access")?.value, gallery.id)) {
      return NextResponse.json({ error: "Open the gallery with its password before downloading." }, { status: 401 });
    }
    if (!gallery.downloads_enabled) return NextResponse.json({ error: "Downloads are disabled for this gallery." }, { status: 403 });

    const { data: photo, error: photoError } = await supabase
      .from("photos")
      .select("id, gallery_id, storage_path, alt_text")
      .eq("id", photoId)
      .eq("gallery_id", gallery.id)
      .maybeSingle();
    if (photoError) throw new Error(`Photo lookup failed: ${photoError.message}`);
    if (!photo) return NextResponse.json({ error: "That photograph could not be found." }, { status: 404 });

    const { data: signedDownload, error: signError } = await supabase.storage
      .from("gallery-images")
      .createSignedUrl(photo.storage_path, 60, { download: `${fileName(photo.alt_text ?? "", "picture")}.${photo.storage_path.split(".").pop()}` });
    if (signError) throw new Error(`Download could not be prepared: ${signError.message}`);
    const { error: countError } = await supabase.rpc("record_photo_download", { photo_id_input: photo.id, gallery_input: gallery.id });
    if (countError) throw new Error(`Download count could not be recorded: ${countError.message}`);
    return NextResponse.redirect(signedDownload.signedUrl);
  } catch (error) {
    console.error("Secure photo download failed:", error);
    return NextResponse.json({ error: "We couldn't prepare that download. Please try again." }, { status: 500 });
  }
}
