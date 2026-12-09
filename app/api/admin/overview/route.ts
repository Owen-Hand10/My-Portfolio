import { NextResponse } from "next/server";
import { hasAdminAccess } from "@/lib/admin-auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function GET() {
  try {
    if (!(await hasAdminAccess())) return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
    const supabase = createAdminSupabase();
    const [bookingsResult, galleriesResult] = await Promise.all([
      supabase.from("bookings").select("id, client_name, client_email, session_type, booking_date, preferred_time, location, status, notes, created_at").order("booking_date", { ascending: true }),
      supabase.from("galleries").select("id, gallery_name, share_slug, downloads_enabled, view_count, created_at, photos(id, download_count, favorite_count, alt_text)").order("created_at", { ascending: false }),
    ]);
    if (bookingsResult.error) throw new Error(`Bookings could not be loaded: ${bookingsResult.error.message}`);
    if (galleriesResult.error) throw new Error(`Galleries could not be loaded: ${galleriesResult.error.message}`);
    return NextResponse.json({ bookings: bookingsResult.data, galleries: galleriesResult.data });
  } catch (error) {
    console.error("Admin overview failed:", error);
    return NextResponse.json({ error: "We couldn't load the studio overview." }, { status: 500 });
  }
}
