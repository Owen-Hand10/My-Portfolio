import { canEmailClients, sendEmail } from "@/lib/email";
import { formatDay } from "@/lib/dates";
import { answer, MANAGE_BOOKINGS, RequestError, requireRoleForRow } from "@/lib/studio-member";

const STATUSES = ["pending", "confirmed", "completed", "cancelled"];

/** Changes a request's status. Confirming one tells the client, when the site has its own email address. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer(request, async (body) => {
    const { id, studioId, supabase } = await requireRoleForRow("bookings", (await params).id, MANAGE_BOOKINGS);
    if (typeof body.status !== "string" || !STATUSES.includes(body.status)) throw new RequestError("Choose a valid booking status.", 400);

    const { data: before, error: readError } = await supabase.from("bookings")
      .select("status, client_name, client_email, session_type, booking_date, preferred_time").eq("id", id).single();
    if (readError) throw new Error(`Booking could not be read: ${readError.message}`);
    const { error } = await supabase.from("bookings").update({ status: body.status }).eq("id", id);
    if (error) throw new Error(`Booking status could not be updated: ${error.message}`);

    if (body.status !== "confirmed" || before.status === "confirmed" || !canEmailClients()) return { saved: true, emailed: false };
    const { data: settings } = await supabase.from("studio_settings").select("brand_name, contact_email").eq("studio_id", studioId).single();
    const studio = settings?.brand_name ?? "Your photographer";
    const emailed = await sendEmail({
      to: before.client_email,
      fromName: studio,
      replyTo: settings?.contact_email ?? undefined,
      subject: `You're booked: ${formatDay(before.booking_date)}`,
      text: `Hi ${before.client_name},\n\nYour ${before.session_type.toLowerCase()} with ${studio} is confirmed for ${formatDay(before.booking_date)}, ${before.preferred_time.toLowerCase()}.\n\n${settings?.contact_email ? "Reply to this email if anything changes.\n\n" : ""}${studio}`,
    });
    return { saved: true, emailed };
  });
}
