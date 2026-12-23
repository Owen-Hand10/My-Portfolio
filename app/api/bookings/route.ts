import { NextResponse } from "next/server";
import { createPublicSupabase } from "@/lib/tenant";
import { BOOKING_TIMES, GENERAL_ENQUIRY, MAX_MONTHS_AHEAD, NO_LOCATION } from "@/lib/booking";
import { addMonths } from "@/lib/dates";

type BookingRequest = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  sessionType?: unknown;
  date?: unknown;
  preferredTime?: unknown;
  location?: unknown;
  notes?: unknown;
  reference?: unknown;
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
  const location = text(body.location, 240) || NO_LOCATION;
  const notes = text(body.notes, 1500);
  const reference = text(body.reference, 500);
  const studioSlug = text(body.studioSlug, 63).toLowerCase();
  const parsedDate = new Date(`${date}T00:00:00.000Z`);

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !sessionType
    || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(studioSlug)
    || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime())
    || parsedDate.toISOString().slice(0, 10) !== date || !BOOKING_TIMES.some((time) => time === preferredTime)
    || (reference && !/^https?:\/\/\S+$/.test(reference))) {
    return NextResponse.json({ error: "Please check the required booking details and try again." }, { status: 400 });
  }
  const today = new Date().toISOString().slice(0, 10);
  if (date < today || date.slice(0, 7) > addMonths(today.slice(0, 7), MAX_MONTHS_AHEAD + 1)) {
    return NextResponse.json({ error: "Please choose a date within the next year." }, { status: 400 });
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

    const { data: packages, error: packagesError } = await supabase
      .from("pricing_packages")
      .select("title")
      .eq("studio_id", studio.id)
      .eq("status", "published");
    if (packagesError) throw new Error(`Session lookup failed: ${packagesError.message}`);
    const offered = packages.length ? packages.map((item) => item.title) : [GENERAL_ENQUIRY];
    if (!offered.includes(sessionType)) {
      return NextResponse.json({ error: "That session is no longer offered. Please reload the page and pick another." }, { status: 409 });
    }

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
      reference_url: reference || null,
      status: "pending",
    });
    if (error) throw new Error(`Booking request could not be saved: ${error.message}`);
    return NextResponse.json({ message: "Your request was sent." }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Booking service is unavailable.";
    console.error("Public booking request failed:", message);
    return NextResponse.json({ error: "We couldn't save your request. Please try again or contact the studio directly." }, { status: 500 });
  }
}
