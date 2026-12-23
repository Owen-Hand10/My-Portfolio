import { createBrowserClient } from "@supabase/ssr";
import { preparePicture, titleFromFile } from "@/components/workspace/prepare-picture";
import { send } from "@/components/workspace/use-save";

/** The one inside the camera and the three that drift past. */
const OPENING_PICTURES = 4;
const BUCKET = "studio-public-assets";

/** Resizes a photo, stores it and adds it to the site. `position` is how many pictures come before it. */
export async function addToWork(studioId: string, file: File, position: number) {
  const { blob, width, height } = await preparePicture(file);
  const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const path = `${studioId}/portfolio/${crypto.randomUUID()}.jpg`;
  const upload = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (upload.error) throw new Error(`${file.name} could not be uploaded. Please try again.`);
  try {
    await send("/api/admin/portfolio", "POST", { studioId, path, width, height, title: titleFromFile(file.name), featured: position < OPENING_PICTURES });
  } catch (reason) {
    await supabase.storage.from(BUCKET).remove([path]);
    throw reason;
  }
}
