import { answer, isUuid, MANAGE_BOOKINGS, RequestError, requireRoleForRow, text } from "@/lib/studio-member";
import { GALLERY_BUCKET, GALLERY_FILE_TYPES } from "@/lib/picture";

/** Records a photo whose two files the browser has already placed in the gallery's private storage folder. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return answer(request, async (body) => {
    const { id: galleryId, studioId, supabase } = await requireRoleForRow("galleries", (await params).id, MANAGE_BOOKINGS);
    const { photoId, originalPath, previewPath } = body;
    const folder = `${studioId}/${galleryId}/${photoId}`;
    const originals = Object.values(GALLERY_FILE_TYPES).map((extension) => `${folder}-original.${extension}`);
    if (!isUuid(photoId) || typeof originalPath !== "string" || !originals.includes(originalPath) || previewPath !== `${folder}-preview.jpg`) {
      throw new RequestError("That photo could not be found after the upload.", 400);
    }
    const storage = supabase.storage.from(GALLERY_BUCKET);
    const [original, preview] = await Promise.all([storage.info(originalPath), storage.info(`${folder}-preview.jpg`)]);
    if (original.error || preview.error) throw new RequestError("That photo could not be found after the upload.", 400);

    const { data, error } = await supabase.from("photos").insert({
      id: photoId,
      gallery_id: galleryId,
      studio_id: studioId,
      storage_path: originalPath,
      preview_path: previewPath,
      alt_text: text(body.altText, 300) || null,
      file_size: original.data.size ?? 0,
    }).select("id").single();
    if (error) throw new Error(`Photo record could not be created: ${error.message}`);
    return { id: data.id };
  });
}
