import { answer, EDIT_SITE, nextPosition, requireRole, saveOrder } from "@/lib/studio-member";
import { readSession } from "@/lib/sessions";

export async function POST(request: Request) {
  return answer(request, async (body) => {
    const supabase = await requireRole(body.studioId, EDIT_SITE);
    const studioId = body.studioId as string;
    const { data, error } = await supabase.from("pricing_packages").insert({
      ...readSession(body),
      studio_id: studioId,
      sort_order: await nextPosition(supabase, "pricing_packages", studioId),
    }).select("id").single();
    if (error) throw new Error(`Session could not be saved: ${error.message}`);
    return { id: data.id };
  });
}

export async function PUT(request: Request) {
  return answer(request, async (body) => {
    const supabase = await requireRole(body.studioId, EDIT_SITE);
    await saveOrder(supabase, "pricing_packages", body.studioId as string, body.ids);
    return { saved: true };
  });
}
