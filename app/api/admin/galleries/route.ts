import { hash } from "bcryptjs";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { hasStudioAccess } from "@/lib/admin-auth";
import { createServerSupabase } from "@/lib/supabase/server";

type CreateGalleryInput = {
  galleryName?: unknown;
  clientName?: unknown;
  clientEmail?: unknown;
  password?: unknown;
  downloadsEnabled?: unknown;
  studioId?: unknown;
};

function trimmed(value: unknown, limit: number) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export async function POST(request: Request) {
  if (!(await hasStudioAccess())) return NextResponse.json({ error: "Studio access is required." }, { status: 403 });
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
    const supabase = await createServerSupabase();
    let membershipsQuery = supabase
      .from("studio_memberships")
      .select("studio_id")
      .order("created_at", { ascending: true });
    if (typeof input.studioId === "string" && input.studioId) {
      membershipsQuery = membershipsQuery.eq("studio_id", input.studioId);
    }
    const { data: memberships, error: membershipError } = await membershipsQuery.limit(1);
    if (membershipError) throw new Error(`Studio membership could not be loaded: ${membershipError.message}`);
    const membership = memberships?.[0];
    if (!membership && typeof input.studioId === "string" && input.studioId) {
      return NextResponse.json({ error: "You don't have access to that studio." }, { status: 403 });
    }
    if (!membership) return NextResponse.json({ error: "Create a studio before adding a gallery." }, { status: 409 });

    const { data: client, error: clientError } = await supabase
      .from("clients")
      .upsert({ studio_id: membership.studio_id, name: clientName, email: clientEmail }, { onConflict: "studio_id,email" })
      .select("id")
      .single();
    if (clientError) throw new Error(`Client record could not be created: ${clientError.message}`);

    const slug = randomUUID().replaceAll("-", "").slice(0, 20);
    const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
    const shareLink = `${baseUrl}/gallery/${slug}`;
    const { data: gallery, error } = await supabase
      .from("galleries")
      .insert({
        studio_id: membership.studio_id,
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
