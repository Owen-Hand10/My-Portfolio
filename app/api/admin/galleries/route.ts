import { hash } from "bcryptjs";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { hasAdminAccess } from "@/lib/admin-auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

type CreateGalleryInput = {
  galleryName?: unknown;
  clientName?: unknown;
  clientEmail?: unknown;
  password?: unknown;
  downloadsEnabled?: unknown;
};

function trimmed(value: unknown, limit: number) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export async function POST(request: Request) {
  if (!(await hasAdminAccess())) return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
  let input: CreateGalleryInput;
  try {
    input = await request.json() as CreateGalleryInput;
  } catch {
    return NextResponse.json({ error: "Send valid gallery details." }, { status: 400 });
  }

  const galleryName = trimmed(input.galleryName, 140);
  const clientName = trimmed(input.clientName, 120);
  const clientEmail = trimmed(input.clientEmail, 254).toLowerCase();
  const password = trimmed(input.password, 200);
  if (!galleryName || !clientName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail) || (password && password.length < 8)) {
    return NextResponse.json({ error: "Enter a gallery name, client name, valid email, and a password of at least 8 characters if using one." }, { status: 400 });
  }

  try {
    const supabase = createAdminSupabase();
    const { data: client, error: clientError } = await supabase
      .from("clients")
      .upsert({ name: clientName, email: clientEmail }, { onConflict: "email" })
      .select("id")
      .single();
    if (clientError) throw new Error(`Client record could not be created: ${clientError.message}`);

    const slug = randomUUID().replaceAll("-", "").slice(0, 20);
    const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
    const shareLink = `${baseUrl}/gallery/${slug}`;
    const { data: gallery, error } = await supabase
      .from("galleries")
      .insert({
        client_id: client.id,
        gallery_name: galleryName,
        share_slug: slug,
        share_link: shareLink,
        qr_code: shareLink,
        password_hash: password ? await hash(password, 12) : null,
        downloads_enabled: input.downloadsEnabled === true,
      })
      .select("id, gallery_name, share_slug, share_link, qr_code, downloads_enabled, created_at")
      .single();
    if (error) throw new Error(`Gallery could not be created: ${error.message}`);

    return NextResponse.json({ gallery: { ...gallery, client_name: clientName, share_url: shareLink } }, { status: 201 });
  } catch (error) {
    console.error("Gallery creation failed:", error);
    return NextResponse.json({ error: "We couldn't create the gallery. Please try again." }, { status: 500 });
  }
}
