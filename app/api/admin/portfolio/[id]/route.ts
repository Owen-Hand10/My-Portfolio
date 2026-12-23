import { answer, EDIT_SITE, requireRoleForRow } from "@/lib/studio-member";
import { readPictureDetails, resolveCategory } from "@/lib/portfolio";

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
    const { id, supabase } = await requireRoleForRow("portfolio_items", (await params).id, EDIT_SITE);
    const { data, error } = await supabase.from("portfolio_items").delete().eq("id", id).select("image_path, comparison_path").single();
    if (error) throw new Error(`Picture could not be deleted: ${error.message}`);
    const files = [data.image_path, data.comparison_path].filter((path): path is string => Boolean(path));
    const removed = await supabase.storage.from("studio-public-assets").remove(files);
    if (removed.error) console.error("Picture record was deleted but its file was not:", removed.error.message);
    return { deleted: true };
  });
}
