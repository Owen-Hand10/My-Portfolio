import { answer, RequestError, requireRole } from "@/lib/studio-member";

/** Closes a day for booking requests, or opens it again. Opening also reopens a day that a confirmed shoot had closed. */
export async function PUT(request: Request) {
  return answer(request, async (body) => {
    const supabase = await requireRole(body.studioId, ["owner", "admin"]);
    const { date, closed } = body;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || typeof closed !== "boolean") {
      throw new RequestError("That day could not be read.", 400);
    }
    const cleared = await supabase.from("availability_exceptions").delete()
      .eq("studio_id", body.studioId as string).eq("exception_date", date).is("start_time", null);
    if (cleared.error) throw new Error(`Day could not be cleared: ${cleared.error.message}`);
    const { error } = await supabase.from("availability_exceptions").insert({ studio_id: body.studioId, exception_date: date, is_blocked: closed });
    if (error) throw new Error(`Day could not be saved: ${error.message}`);
    return { saved: true };
  });
}
