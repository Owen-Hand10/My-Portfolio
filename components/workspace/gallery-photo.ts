import { createBrowserClient } from "@supabase/ssr";
import { preparePicture, titleFromFile } from "@/components/workspace/prepare-picture";
import { send } from "@/components/workspace/use-save";
import { GALLERY_BUCKET, GALLERY_FILE_TYPES, MAX_GALLERY_FILE, UNTITLED } from "@/lib/picture";

/** Long edge of the copy clients see in the gallery. The original is kept for downloads. */
const PREVIEW_EDGE = 2048;

type NewGalleryPhoto = {
  studioId: string;
  galleryId: string;
  file: File;
  /** Left out: taken from the file name when it says something. */
  altText?: string;
  /** Written across the preview. The original is never marked. */
  watermark?: string;
};

/**
 * Adds one photo to a client gallery. The files go from the browser straight to private storage,
 * because the web host refuses requests as large as a camera file.
 */
export async function addGalleryPhoto({ studioId, galleryId, file, altText, watermark }: NewGalleryPhoto) {
  const extension = GALLERY_FILE_TYPES[file.type];
  if (!extension) throw new Error(`${file.name} is not a JPG, PNG or WebP. Export it as a JPG and try again.`);
  if (file.size > MAX_GALLERY_FILE) throw new Error(`${file.name} is larger than 25 MB. Export a smaller copy and try again.`);
  const preview = await preparePicture(file, { longEdge: PREVIEW_EDGE, quality: .88, watermark });

  const photoId = crypto.randomUUID();
  const folder = `${studioId}/${galleryId}/${photoId}`;
  const originalPath = `${folder}-original.${extension}`;
  const previewPath = `${folder}-preview.jpg`;
  const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const storage = supabase.storage.from(GALLERY_BUCKET);
  try {
    const uploads = await Promise.all([
      storage.upload(originalPath, file, { contentType: file.type }),
      storage.upload(previewPath, preview.blob, { contentType: "image/jpeg" }),
    ]);
    const failed = uploads.find((upload) => upload.error);
    if (failed) {
      console.error("Gallery upload failed:", failed.error);
      throw new Error(`${file.name} could not be uploaded. Please try again.`);
    }
    const name = titleFromFile(file.name);
    await send(`/api/admin/galleries/${galleryId}/photos`, "POST", { photoId, originalPath, previewPath, altText: altText ?? (name === UNTITLED ? "" : name) });
  } catch (reason) {
    await storage.remove([originalPath, previewPath]);
    throw reason;
  }
}
