import { NextResponse } from "next/server";
import { hasStudioAccess } from "@/lib/admin-auth";
import { createServerSupabase } from "@/lib/supabase/server";

const statuses = ["pending", "confirmed", "completed", "cancelled"] as const;
type BookingStatus = (typeof statuses)[number];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasStudioAccess())) return NextResponse.json({ error: "Studio access is required." }, { status: 403 });
  const { id } = await params;
  let status: BookingStatus;
  try {
    const body = await request.json() as { status?: unknown };
    if (typeof body.status !== "string" || !statuses.includes(body.status as BookingStatus)) {
      return NextResponse.json({ error: "Choose a valid booking status." }, { status: 400 });
    }
    status = body.status as BookingStatus;
  } catch {
    return NextResponse.json({ error: "Send a valid booking status." }, { status: 400 });
  }
  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.from("bookings").update({ status }).eq("id", id).select("id, status").maybeSingle();
    if (error) throw new Error(`Booking status could not be updated: ${error.message}`);
    if (!data) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    return NextResponse.json({ booking: data });
  } catch (error) {
    console.error("Booking status update failed:", error);
    return NextResponse.json({ error: "We couldn't update that booking." }, { status: 500 });
  }
}
