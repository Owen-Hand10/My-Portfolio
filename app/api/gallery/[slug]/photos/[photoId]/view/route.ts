import { NextRequest } from "next/server";
import { verifyGalleryTicket } from "@/lib/gallery-access";
import { GALLERY_BUCKET, PICTURE_WIDTHS } from "@/lib/picture";
import { pictureAt } from "@/lib/sharpen";
import { isUuid } from "@/lib/studio-member";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** A gallery photo's preview at one size, only for someone who has opened the gallery. Kept in their browser, never in a shared cache. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string; photoId: string }> }) {
  const { slug, photoId } = await params;
  const width = Number(request.nextUrl.searchParams.get("w"));
  if (!isUuid(photoId) || !PICTURE_WIDTHS.includes(width)) return new Response("Not found", { status: 404 });

  try {
    const supabase = createAdminSupabase();
    const { data: gallery, error: galleryError } = await supabase.from("galleries").select("id").eq("share_slug", slug).maybeSingle();
    if (galleryError) throw new Error(`Gallery lookup failed: ${galleryError.message}`);
    if (!gallery || !verifyGalleryTicket(request.cookies.get("gallery_access")?.value, gallery.id)) return new Response("Open the gallery first", { status: 401 });

    const { data: photo, error: photoError } = await supabase.from("photos").select("preview_path").eq("id", photoId).eq("gallery_id", gallery.id).maybeSingle();
    if (photoError) throw new Error(`Photo lookup failed: ${photoError.message}`);
    if (!photo) return new Response("Not found", { status: 404 });

    const { data: stored, error: storedError } = await supabase.storage.from(GALLERY_BUCKET).download(photo.preview_path);
    if (storedError) throw new Error(`Preview could not be read: ${storedError.message}`);
    return new Response(await pictureAt(await stored.arrayBuffer(), width), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=86400, immutable" },
    });
  } catch (error) {
    console.error("Gallery picture could not be prepared:", error);
    return new Response("Picture could not be prepared", { status: 500 });
  }
}
