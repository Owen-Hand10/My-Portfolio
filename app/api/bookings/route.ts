import { NextResponse } from "next/server";
import { createPublicSupabase } from "@/lib/tenant";
import { sessionTypes } from "@/lib/data";

type BookingRequest = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  sessionType?: unknown;
  date?: unknown;
  preferredTime?: unknown;
  location?: unknown;
  notes?: unknown;
  studioSlug?: unknown;
};

function text(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export async function POST(request: Request) {
  let body: BookingRequest;
  try {
    body = await request.json() as BookingRequest;
  } catch {
    return NextResponse.json({ error: "Please send a valid booking request." }, { status: 400 });
  }

  const name = text(body.name, 120);
  const email = text(body.email, 254).toLowerCase();
  const phone = text(body.phone, 40);
  const sessionType = text(body.sessionType, 80);
  const date = text(body.date, 10);
  const preferredTime = text(body.preferredTime, 40);
  const location = text(body.location, 240);
  const notes = text(body.notes, 1500);
  const studioSlug = text(body.studioSlug, 63).toLowerCase();
  const parsedDate = new Date(`${date}T00:00:00.000Z`);

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !sessionTypes.includes(sessionType)
    || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(studioSlug)
    || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime())
    || parsedDate.toISOString().slice(0, 10) !== date || !preferredTime || !location) {
    return NextResponse.json({ error: "Please check the required booking details and try again." }, { status: 400 });
  }
  if (parsedDate.getTime() < new Date(new Date().toISOString().slice(0, 10)).getTime()) {
    return NextResponse.json({ error: "Please choose a future date." }, { status: 400 });
  }

  try {
    const supabase = createPublicSupabase();
    if (!supabase) {
      return NextResponse.json({ error: "Booking requests are not connected yet. Please contact the studio directly." }, { status: 503 });
    }
    const { data: studio, error: studioError } = await supabase
      .from("studios")
      .select("id")
      .eq("slug", studioSlug)
      .eq("status", "published")
      .maybeSingle();
    if (studioError) throw new Error(`Studio lookup failed: ${studioError.message}`);
    if (!studio) return NextResponse.json({ error: "This studio is not currently accepting booking requests." }, { status: 404 });

    const { error } = await supabase.from("bookings").insert({
      studio_id: studio.id,
      client_name: name,
      client_email: email,
      client_phone: phone || null,
      session_type: sessionType,
      booking_date: date,
      preferred_time: preferredTime,
      location,
      notes: notes || null,
      status: "pending",
    });
    if (error) throw new Error(`Booking request could not be saved: ${error.message}`);
    return NextResponse.json({ message: "Your note is on its way. I’ll be in touch soon." }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Booking service is unavailable.";
    console.error("Public booking request failed:", message);
    return NextResponse.json({ error: "We couldn't save your request. Please try again or contact the studio directly." }, { status: 500 });
  }
}
