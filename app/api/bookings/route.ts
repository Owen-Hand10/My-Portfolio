import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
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
  const parsedDate = new Date(`${date}T00:00:00.000Z`);

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !sessionTypes.includes(sessionType)
    || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime())
    || parsedDate.toISOString().slice(0, 10) !== date || !preferredTime || !location) {
    return NextResponse.json({ error: "Please check the required booking details and try again." }, { status: 400 });
  }
  if (parsedDate.getTime() < new Date(new Date().toISOString().slice(0, 10)).getTime()) {
    return NextResponse.json({ error: "Please choose a future date." }, { status: 400 });
  }

  try {
    const supabase = await createServerSupabase();
    const { error } = await supabase.from("bookings").insert({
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
    const status = message.includes("not configured") ? 503 : 500;
    return NextResponse.json({ error: status === 503 ? "Booking requests are not connected yet. Please email hello@northlight.studio." : "We couldn't save your request. Please try again or email hello@northlight.studio." }, { status });
  }
}
