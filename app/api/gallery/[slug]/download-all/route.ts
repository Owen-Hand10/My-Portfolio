import { Readable, PassThrough } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import { ZipFile } from "yazl";
import { fileName, splitParts, ZIP_PART } from "@/lib/download-parts";
import { verifyGalleryTicket } from "@/lib/gallery-access";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 300;

/** The gallery's originals as ZIP files: `?part=2` is the second one. Most galleries fit in one. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const supabase = createAdminSupabase();
    const { data: gallery, error: galleryError } = await supabase
      .from("galleries")
      .select("id, gallery_name, downloads_enabled")
      .eq("share_slug", slug)
      .maybeSingle();
    if (galleryError) throw new Error(`Gallery lookup failed: ${galleryError.message}`);
    if (!gallery || !verifyGalleryTicket(request.cookies.get("gallery_access")?.value, gallery.id)) {
      return NextResponse.json({ error: "Open the gallery with its password before downloading." }, { status: 401 });
    }
    if (!gallery.downloads_enabled) return NextResponse.json({ error: "Downloads are disabled for this gallery." }, { status: 403 });

    const { data: photos, error: photosError } = await supabase
      .from("photos")
      .select("id, storage_path, file_size")
      .eq("gallery_id", gallery.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });
    if (photosError) throw new Error(`Gallery photo list could not be loaded: ${photosError.message}`);
    if (!photos?.length) return NextResponse.json({ error: "This gallery has no downloadable photographs yet." }, { status: 404 });
    const parts = splitParts(photos.map((photo, index) => ({ ...photo, number: index + 1, size: Number(photo.file_size) || 0 })), ZIP_PART);
    const wanted = Number(request.nextUrl.searchParams.get("part") ?? 1);
    const part = parts[wanted - 1];
    if (!part) return NextResponse.json({ error: "This gallery has no such part." }, { status: 404 });

    const stream = new PassThrough();
    const archive = new ZipFile();
    archive.outputStream.on("error", (error: Error) => stream.destroy(error));
    archive.outputStream.pipe(stream);

    void (async () => {
      for (const photo of part) {
        const { data, error } = await supabase.storage.from("gallery-images").download(photo.storage_path);
        if (error) throw new Error(`Photo download failed: ${error.message}`);
        const extension = photo.storage_path.split(".").pop()?.replace(/[^a-z0-9]/gi, "").slice(0, 5) || "jpg";
        archive.addBuffer(Buffer.from(await data.arrayBuffer()), `${String(photo.number).padStart(3, "0")}.${extension}`, { compress: false });
        const { error: countError } = await supabase.rpc("record_photo_download", { photo_id_input: photo.id, gallery_input: gallery.id });
        if (countError) throw new Error(`Download count could not be recorded: ${countError.message}`);
      }
      archive.end();
    })().catch((error: unknown) => {
      console.error("Gallery ZIP generation failed:", error);
      stream.destroy(error instanceof Error ? error : new Error("Gallery ZIP generation failed."));
    });

    const safeName = `${fileName(gallery.gallery_name, "photographs")}${parts.length > 1 ? `-${wanted}-of-${parts.length}` : ""}`;
    return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${safeName}.zip"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Gallery ZIP request failed:", error);
    return NextResponse.json({ error: "We couldn't prepare this gallery download." }, { status: 500 });
  }
}
