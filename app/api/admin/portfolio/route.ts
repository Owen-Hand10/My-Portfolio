import { answer, EDIT_SITE, nextPosition, RequestError, requireRole, saveOrder } from "@/lib/studio-member";
import { readPictureDetails, resolveCategory } from "@/lib/portfolio";

/** Adds a picture whose file the browser has already placed in the studio's own storage folder. */
export async function POST(request: Request) {
  return answer(request, async (body) => {
    const supabase = await requireRole(body.studioId, EDIT_SITE);
    const studioId = body.studioId as string;
    const path = typeof body.path === "string" ? body.path : "";
    const [folder, section, file, ...rest] = path.split("/");
    if (folder !== studioId || section !== "portfolio" || rest.length || !/^[0-9a-f-]{36}\.jpg$/.test(file ?? "")) {
      throw new RequestError("That picture could not be found after the upload.", 400);
    }
    const size = (value: unknown) => Number.isInteger(value) && (value as number) > 0 && (value as number) <= 20000 ? value as number : null;
    const { category, ...details } = readPictureDetails(body);
    const { data, error } = await supabase.from("portfolio_items").insert({
      ...details,
      studio_id: studioId,
      category_id: await resolveCategory(supabase, studioId, category),
      image_path: path,
      image_width: size(body.width),
      image_height: size(body.height),
      sort_order: await nextPosition(supabase, "portfolio_items", studioId),
    }).select("id").single();
    if (error) throw new Error(`Picture could not be saved: ${error.message}`);
    return { id: data.id };
  });
}

export async function PUT(request: Request) {
  return answer(request, async (body) => {
    const supabase = await requireRole(body.studioId, EDIT_SITE);
    await saveOrder(supabase, "portfolio_items", body.studioId as string, body.ids);
    return { saved: true };
  });
}
