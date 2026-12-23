import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { RequestError, text } from "@/lib/studio-member";

export function readPictureDetails(body: Record<string, unknown>) {
  const title = text(body.title, 120);
  if (!title) throw new RequestError("Give the picture a name.", 400);
  return {
    title,
    description: text(body.description, 1000) || null,
    alt_text: text(body.altText, 300),
    featured: body.featured === true,
    status: body.visible === false ? "draft" : "published",
    category: text(body.category, 40),
  };
}

/** Types such as "Portraits" are created the first time they are used. */
export async function resolveCategory(supabase: SupabaseClient, studioId: string, name: string): Promise<string | null> {
  if (!name) return null;
  const slug = name.toLowerCase().replace(/\s+/g, "-");
  const existing = await supabase.from("portfolio_categories").select("id").eq("studio_id", studioId).eq("slug", slug).maybeSingle();
  if (existing.error) throw new Error(`Type lookup failed: ${existing.error.message}`);
  if (existing.data) return existing.data.id;
  const created = await supabase.from("portfolio_categories").insert({ studio_id: studioId, name, slug }).select("id").single();
  // Two pictures saved at the same moment can both try to create the type; the second one uses the first one's.
  if (created.error?.code === "23505") return resolveCategory(supabase, studioId, name);
  if (created.error) throw new Error(`Type could not be saved: ${created.error.message}`);
  return created.data.id;
}

export async function deletePictures(supabase: SupabaseClient, studioId: string, ids: string[]) {
  const { data, error } = await supabase.from("portfolio_items").delete().eq("studio_id", studioId).in("id", ids).select("image_path, comparison_path");
  if (error) throw new Error(`Pictures could not be deleted: ${error.message}`);
  const files = data.flatMap((row) => [row.image_path, row.comparison_path]).filter((path): path is string => Boolean(path));
  if (!files.length) return;
  const removed = await supabase.storage.from("studio-public-assets").remove(files);
  if (removed.error) console.error("Picture records were deleted but some files were not:", removed.error.message);
}
