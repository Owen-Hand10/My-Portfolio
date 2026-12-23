import { Readable, PassThrough } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import { ZipFile } from "yazl";
import { verifyGalleryTicket } from "@/lib/gallery-access";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const runtime = "nodejs";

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
      .limit(100);
    if (photosError) throw new Error(`Gallery photo list could not be loaded: ${photosError.message}`);
    if (!photos?.length) return NextResponse.json({ error: "This gallery has no downloadable photographs yet." }, { status: 404 });
    const archiveSize = photos.reduce((total, photo) => total + Number(photo.file_size || 0), 0);
    if (archiveSize > 500 * 1024 * 1024) {
      return NextResponse.json({ error: "This gallery is too large for one ZIP. Download photographs individually." }, { status: 413 });
    }

    const stream = new PassThrough();
    const archive = new ZipFile();
    archive.outputStream.on("error", (error: Error) => stream.destroy(error));
    archive.outputStream.pipe(stream);

    void (async () => {
      for (const [index, photo] of photos.entries()) {
        const { data, error } = await supabase.storage.from("gallery-images").download(photo.storage_path);
        if (error) throw new Error(`Photo download failed: ${error.message}`);
        const extension = photo.storage_path.split(".").pop()?.replace(/[^a-z0-9]/gi, "").slice(0, 5) || "jpg";
        archive.addBuffer(Buffer.from(await data.arrayBuffer()), `${String(index + 1).padStart(3, "0")}.${extension}`);
        const { error: countError } = await supabase.rpc("record_photo_download", { photo_id_input: photo.id, gallery_input: gallery.id });
        if (countError) throw new Error(`Download count could not be recorded: ${countError.message}`);
      }
      archive.end();
    })().catch((error: unknown) => {
      console.error("Gallery ZIP generation failed:", error);
      stream.destroy(error instanceof Error ? error : new Error("Gallery ZIP generation failed."));
    });

    const safeName = gallery.gallery_name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "photographs";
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
