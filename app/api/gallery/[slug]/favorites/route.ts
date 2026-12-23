import { NextRequest, NextResponse } from "next/server";
import { verifyGalleryTicket } from "@/lib/gallery-access";
import { createAdminSupabase } from "@/lib/supabase/admin";

type FavoriteRequest = { photoId?: unknown; visitorId?: unknown; favorite?: unknown };

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let input: FavoriteRequest;
  try {
    input = await request.json() as FavoriteRequest;
  } catch {
    return NextResponse.json({ error: "Send a valid favorite update." }, { status: 400 });
  }
  if (typeof input.photoId !== "string" || typeof input.visitorId !== "string"
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.visitorId)
    || typeof input.favorite !== "boolean") {
    return NextResponse.json({ error: "Choose a photograph and favorite state." }, { status: 400 });
  }

  try {
    const supabase = createAdminSupabase();
    const { data: gallery, error: galleryError } = await supabase.from("galleries").select("id, studio_id").eq("share_slug", slug).maybeSingle();
    if (galleryError) throw new Error(`Gallery lookup failed: ${galleryError.message}`);
    if (!gallery || !verifyGalleryTicket(request.cookies.get("gallery_access")?.value, gallery.id)) {
      return NextResponse.json({ error: "Open the gallery with its password before saving favorites." }, { status: 401 });
    }
    const { data: photo, error: photoError } = await supabase.from("photos").select("id").eq("id", input.photoId).eq("gallery_id", gallery.id).maybeSingle();
    if (photoError) throw new Error(`Photo lookup failed: ${photoError.message}`);
    if (!photo) return NextResponse.json({ error: "That photograph is not part of this gallery." }, { status: 404 });

    if (input.favorite) {
      const { error } = await supabase.from("gallery_favorites").upsert(
        { studio_id: gallery.studio_id, gallery_id: gallery.id, photo_id: photo.id, visitor_id: input.visitorId },
        { onConflict: "photo_id,visitor_id", ignoreDuplicates: true },
      );
      if (error) throw new Error(`Favorite could not be saved: ${error.message}`);
    } else {
      const { error } = await supabase.from("gallery_favorites").delete().eq("photo_id", photo.id).eq("visitor_id", input.visitorId);
      if (error) throw new Error(`Favorite could not be removed: ${error.message}`);
    }
    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Gallery favorite update failed:", error);
    return NextResponse.json({ error: "We couldn't save that favorite." }, { status: 500 });
  }
}
