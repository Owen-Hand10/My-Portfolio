import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { createGalleryTicket, visitorKey } from "@/lib/gallery-access";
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
    if (gallery.password_hash) {
      if (!password) return NextResponse.json({ error: "Enter the gallery password to continue." }, { status: 401 });
      const visitor = visitorKey(request.headers);
      const { data: wait, error: limitError } = await supabase.rpc("start_gallery_password_try", { gallery_id_input: gallery.id, visitor_input: visitor });
      if (limitError) throw new Error(`Password tries could not be counted: ${limitError.message}`);
      if (wait > 0) {
        const minutes = Math.ceil(wait / 60);
        return NextResponse.json(
          { error: `Too many wrong passwords. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` },
          { status: 429, headers: { "Retry-After": String(wait) } },
        );
      }
      if (!(await compare(password, gallery.password_hash))) {
        return NextResponse.json({ error: "That password doesn't match. Try again." }, { status: 401 });
      }
      // The right password wipes this visitor's count, so a client who opens the gallery often is never stopped.
      const { error: clearError } = await supabase.from("gallery_password_tries").delete().eq("gallery_id", gallery.id).eq("visitor", visitor);
      if (clearError) console.error("Password tries could not be cleared:", clearError.message);
    }

    const { error: viewError } = await supabase.rpc("record_gallery_view", { gallery_id_input: gallery.id });
    if (viewError) throw new Error(`Gallery view could not be recorded: ${viewError.message}`);
    const { data: photos, error: photosError } = await supabase
      .from("photos")
      .select("id, alt_text, metadata, file_size")
      .eq("gallery_id", gallery.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });
    if (photosError) throw new Error(`Gallery photos could not be loaded: ${photosError.message}`);

    const photoResults = (photos ?? []).map((photo, index) => {
      const path = `/api/gallery/${encodeURIComponent(slug)}/photos/${encodeURIComponent(photo.id)}`;
      return {
        id: photo.id,
        url: `${path}/view`,
        downloadUrl: `${path}/download`,
        alt: photo.alt_text || `Picture ${index + 1}`,
        size: Number(photo.file_size) || 0,
        // Missing for photos added before sizes were kept.
        width: Number(photo.metadata?.width) || null,
        height: Number(photo.metadata?.height) || null,
      };
    });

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
