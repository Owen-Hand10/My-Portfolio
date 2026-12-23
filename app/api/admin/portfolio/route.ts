import { answer, EDIT_SITE, isUuid, nextPosition, RequestError, requireRole, saveOrder, text } from "@/lib/studio-member";
import { readPictureDetails, deletePictures, resolveCategory } from "@/lib/portfolio";
import { UNTITLED } from "@/lib/picture";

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

function chosenIds(value: unknown): string[] {
  if (!Array.isArray(value) || !value.length || value.length > 500 || !value.every(isUuid)) throw new RequestError("Choose some pictures first.", 400);
  return value;
}

/** Changes only what is sent, for every chosen picture at once. */
export async function PATCH(request: Request) {
  return answer(request, async (body) => {
    const supabase = await requireRole(body.studioId, EDIT_SITE);
    const studioId = body.studioId as string;
    const changes = {
      ...(typeof body.title === "string" ? { title: text(body.title, 120) || UNTITLED } : {}),
      ...(typeof body.category === "string" ? { category_id: await resolveCategory(supabase, studioId, text(body.category, 40)) } : {}),
      ...(typeof body.featured === "boolean" ? { featured: body.featured } : {}),
      ...(typeof body.visible === "boolean" ? { status: body.visible ? "published" : "draft" } : {}),
    };
    if (!Object.keys(changes).length) throw new RequestError("There was nothing to change.", 400);
    const { error } = await supabase.from("portfolio_items").update(changes).eq("studio_id", studioId).in("id", chosenIds(body.ids));
    if (error) throw new Error(`Pictures could not be changed: ${error.message}`);
    return { saved: true };
  });
}

/** Deletes the chosen pictures and their files for good. */
export async function DELETE(request: Request) {
  const query = new URL(request.url).searchParams;
  return answer(request, async () => {
    const supabase = await requireRole(query.get("studioId"), EDIT_SITE);
    await deletePictures(supabase, query.get("studioId")!, chosenIds(query.get("ids")?.split(",")));
    return { deleted: true };
  });
}
