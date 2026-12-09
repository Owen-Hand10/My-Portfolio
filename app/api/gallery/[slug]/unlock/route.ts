import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { createGalleryTicket } from "@/lib/gallery-access";
import { createAdminSupabase } from "@/lib/supabase/admin";

type UnlockRequest = { password?: unknown };

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let body: UnlockRequest;
  try {
    body = await request.json() as UnlockRequest;
  } catch {
    return NextResponse.json({ error: "Enter the gallery password to continue." }, { status: 400 });
  }
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length > 200) return NextResponse.json({ error: "That password is too long." }, { status: 400 });

  try {
    const supabase = createAdminSupabase();
    const { data: gallery, error: galleryError } = await supabase
      .from("galleries")
      .select("id, gallery_name, password_hash, downloads_enabled")
      .eq("share_slug", slug)
      .maybeSingle();
    if (galleryError) throw new Error(`Gallery lookup failed: ${galleryError.message}`);
    if (!gallery) return NextResponse.json({ error: "This gallery could not be found." }, { status: 404 });
    if (gallery.password_hash && (!password || !(await compare(password, gallery.password_hash)))) {
      return NextResponse.json({ error: "That password doesn't match. Try again." }, { status: 401 });
    }

    const { error: viewError } = await supabase.rpc("record_gallery_view", { gallery_id_input: gallery.id });
    if (viewError) throw new Error(`Gallery view could not be recorded: ${viewError.message}`);
    const { data: photos, error: photosError } = await supabase
      .from("photos")
      .select("id, preview_path, alt_text")
      .eq("gallery_id", gallery.id)
      .order("created_at", { ascending: true });
    if (photosError) throw new Error(`Gallery photos could not be loaded: ${photosError.message}`);

    const photoResults = await Promise.all((photos ?? []).map(async (photo) => {
      const { data, error } = await supabase.storage
        .from("gallery-images")
        .createSignedUrl(photo.preview_path, 60 * 60);
      if (error) throw new Error(`A gallery preview could not be prepared: ${error.message}`);
      return {
        id: photo.id,
        url: data.signedUrl,
        downloadUrl: `/api/gallery/${encodeURIComponent(slug)}/photos/${encodeURIComponent(photo.id)}/download`,
        alt: photo.alt_text ?? "Photograph from your private gallery",
      };
    }));

    const ticket = createGalleryTicket(gallery.id);
    const response = NextResponse.json({
      name: gallery.gallery_name,
      downloadsEnabled: gallery.downloads_enabled,
      photos: photoResults,
    });
    response.cookies.set("gallery_access", ticket.value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: `/api/gallery/${slug}`,
      maxAge: ticket.maxAge,
    });
    return response;
  } catch (error) {
    console.error("Gallery unlock failed:", error);
    return NextResponse.json({ error: "We couldn't open this gallery right now. Please try again." }, { status: 500 });
  }
}
