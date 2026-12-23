import { answer, EDIT_SITE, requireRoleForRow } from "@/lib/studio-member";
import { readSession } from "@/lib/sessions";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  return answer(request, async (body) => {
    const { id, supabase } = await requireRoleForRow("pricing_packages", (await params).id, EDIT_SITE);
    const { error } = await supabase.from("pricing_packages").update(readSession(body)).eq("id", id);
    if (error) throw new Error(`Session could not be saved: ${error.message}`);
    return { saved: true };
  });
}

export async function DELETE(request: Request, { params }: Context) {
  return answer(request, async () => {
    const { id, supabase } = await requireRoleForRow("pricing_packages", (await params).id, EDIT_SITE);
    const { error } = await supabase.from("pricing_packages").delete().eq("id", id);
    if (error) throw new Error(`Session could not be deleted: ${error.message}`);
    return { deleted: true };
  });
}
