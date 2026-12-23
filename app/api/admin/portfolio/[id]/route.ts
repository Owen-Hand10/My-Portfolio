import { answer, EDIT_SITE, requireRoleForRow } from "@/lib/studio-member";
import { deletePictures, readPictureDetails, resolveCategory } from "@/lib/portfolio";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  return answer(request, async (body) => {
    const { id, studioId, supabase } = await requireRoleForRow("portfolio_items", (await params).id, EDIT_SITE);
    const { category, ...details } = readPictureDetails(body);
    const { error } = await supabase.from("portfolio_items")
      .update({ ...details, category_id: await resolveCategory(supabase, studioId, category) })
      .eq("id", id);
    if (error) throw new Error(`Picture could not be saved: ${error.message}`);
    return { saved: true };
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return answer(request, async () => {
    const { id, studioId, supabase } = await requireRoleForRow("portfolio_items", (await params).id, EDIT_SITE);
    await deletePictures(supabase, studioId, [id]);
    return { deleted: true };
  });
}
