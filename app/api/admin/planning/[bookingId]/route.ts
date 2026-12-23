import { answer, MANAGE_BOOKINGS, RequestError, requireRoleForRow } from "@/lib/studio-member";
import { parseCards } from "@/lib/planning";

export async function PUT(request: Request, { params }: { params: Promise<{ bookingId: string }> }) {
  return answer(request, async (body) => {
    const cards = parseCards(body.cards);
    if (!cards) throw new RequestError("This board has too many cards to save.", 400);
    const { id, studioId, supabase } = await requireRoleForRow("bookings", (await params).bookingId, MANAGE_BOOKINGS);
    const { error } = await supabase.from("planning_boards").upsert({ booking_id: id, studio_id: studioId, cards });
    if (error?.code === "23514") throw new RequestError("This board is full. Shorten or remove a card to save it.", 400);
    if (error) throw new Error(`Planning board could not be saved: ${error.message}`);
    return { saved: true };
  });
}
