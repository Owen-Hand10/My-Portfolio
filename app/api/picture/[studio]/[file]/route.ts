import sharp from "sharp";
import { PICTURE_WIDTHS } from "@/lib/picture";
import { createPublicSupabase } from "@/lib/tenant";

const STUDIO = /^[0-9a-f-]{36}$/;
const FILE = /^[0-9a-f-]{36}\.jpg$/;

/**
 * A studio's photograph at one size, resized once from the stored file and then sharpened for the screen,
 * the way a photo editor does on export. Files never change under the same name, so the answer is kept for good.
 */
export async function GET(request: Request, { params }: { params: Promise<{ studio: string; file: string }> }) {
  const { studio, file } = await params;
  const width = Number(new URL(request.url).searchParams.get("w"));
  const supabase = createPublicSupabase();
  if (!supabase || !STUDIO.test(studio) || !FILE.test(file) || !PICTURE_WIDTHS.includes(width)) return new Response("Not found", { status: 404 });

  const { data } = supabase.storage.from("studio-public-assets").getPublicUrl(`${studio}/portfolio/${file}`);
  const stored = await fetch(data.publicUrl, { cache: "no-store" });
  if (!stored.ok) return new Response("Not found", { status: 404 });

  try {
    const picture = await sharp(await stored.arrayBuffer())
      .resize({ width, withoutEnlargement: true, kernel: "lanczos3" })
      .sharpen({ sigma: 0.5, m1: 0.6, m2: 2 })
      .webp({ quality: 90, smartSubsample: true, effort: 3 })
      .toBuffer();
    return new Response(new Uint8Array(picture), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" },
    });
  } catch (error) {
    console.error("Picture could not be prepared:", error);
    return new Response("Picture could not be prepared", { status: 500 });
  }
}
