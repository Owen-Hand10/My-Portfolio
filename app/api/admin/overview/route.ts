import { NextResponse } from "next/server";
import { hasStudioAccess } from "@/lib/admin-auth";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    if (!(await hasStudioAccess())) return NextResponse.json({ error: "Studio access is required." }, { status: 403 });
    const supabase = await createServerSupabase();
    const { data: memberships, error: membershipsError } = await supabase
      .from("studio_memberships")
      .select("studio_id, studios(id, name, slug, timezone)")
      .order("created_at", { ascending: true });
    if (membershipsError) throw new Error(`Studio memberships could not be loaded: ${membershipsError.message}`);

    const studios = (memberships ?? []).flatMap((membership) => {
      const studio = Array.isArray(membership.studios) ? membership.studios[0] : membership.studios;
      return studio ? [{ id: studio.id, name: studio.name, slug: studio.slug, timezone: studio.timezone }] : [];
    });
    if (!studios.length) return NextResponse.json({ error: "Create a studio before opening the dashboard." }, { status: 409 });

    const requestedStudioId = new URL(request.url).searchParams.get("studioId");
    const activeStudio = requestedStudioId
      ? studios.find((studio) => studio.id === requestedStudioId)
      : studios[0];
    if (!activeStudio) return NextResponse.json({ error: "You don't have access to that studio." }, { status: 403 });

    const [bookingsResult, galleriesResult] = await Promise.all([
      supabase.from("bookings").select("id, client_name, client_email, session_type, booking_date, preferred_time, location, status, notes, created_at").eq("studio_id", activeStudio.id).order("booking_date", { ascending: true }),
      supabase.from("galleries").select("id, gallery_name, share_slug, downloads_enabled, view_count, created_at, photos!photos_gallery_studio_fkey(id, download_count, favorite_count, alt_text)").eq("studio_id", activeStudio.id).order("created_at", { ascending: false }),
    ]);
    if (bookingsResult.error) throw new Error(`Bookings could not be loaded: ${bookingsResult.error.message}`);
    if (galleriesResult.error) throw new Error(`Galleries could not be loaded: ${galleriesResult.error.message}`);
    return NextResponse.json({ studios, activeStudioId: activeStudio.id, bookings: bookingsResult.data, galleries: galleriesResult.data });
  } catch (error) {
    console.error("Admin overview failed:", error);
    return NextResponse.json({ error: "We couldn't load the studio overview." }, { status: 500 });
  }
}
