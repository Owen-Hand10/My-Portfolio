import { NextResponse } from "next/server";
import { isUuid } from "@/lib/studio-member";
import { createServerSupabase } from "@/lib/supabase/server";

type SiteUpdate = {
  studioId?: unknown;
  brandName?: unknown;
  tagline?: unknown;
  contactEmail?: unknown;
  accentColor?: unknown;
  backgroundColor?: unknown;
  heroEyebrow?: unknown;
  heroTitle?: unknown;
  heroBody?: unknown;
  pictureId?: unknown;
  focusX?: unknown;
  focusY?: unknown;
  publish?: unknown;
};

function text(value: unknown, limit: number) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function records(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    : [];
}

export async function PATCH(request: Request) {
  let input: SiteUpdate;
  try {
    input = await request.json() as SiteUpdate;
  } catch {
    return NextResponse.json({ error: "Send valid website settings." }, { status: 400 });
  }

  const studioId = text(input.studioId, 64);
  const brandName = text(input.brandName, 100);
  const tagline = text(input.tagline, 300);
  const contactEmail = text(input.contactEmail, 254).toLowerCase();
  const accentColor = text(input.accentColor, 7);
  const backgroundColor = text(input.backgroundColor, 7);
  const heroEyebrow = text(input.heroEyebrow, 100);
  const heroTitle = text(input.heroTitle, 160);
  const heroBody = text(input.heroBody, 800);
  const pictureId = text(input.pictureId, 36);
  const percent = (value: unknown) => Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
  const publish = input.publish === true;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studioId)
    || !brandName || !heroTitle || !/^#[0-9a-f]{6}$/i.test(accentColor) || !/^#[0-9a-f]{6}$/i.test(backgroundColor)
    || (pictureId && !isUuid(pictureId))
    || (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))) {
    return NextResponse.json({ error: "Check the studio identity, homepage headline, colors, and contact email." }, { status: 400 });
  }

  try {
    const supabase = await createServerSupabase();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError) throw new Error(`Account verification failed: ${userError.message}`);
    if (!user) return NextResponse.json({ error: "Sign in to update your website." }, { status: 401 });

    const { data: membership, error: membershipError } = await supabase
      .from("studio_memberships")
      .select("role")
      .eq("studio_id", studioId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (membershipError) throw new Error(`Studio access check failed: ${membershipError.message}`);
    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json({ error: "You need studio owner or admin access to edit this website." }, { status: 403 });
    }

    const { data: studio, error: studioError } = await supabase
      .from("studios")
      .select("owner_id")
      .eq("id", studioId)
      .maybeSingle();
    if (studioError) throw new Error(`Studio details could not be loaded: ${studioError.message}`);
    if (!studio) return NextResponse.json({ error: "Studio not found." }, { status: 404 });
    if (publish && studio.owner_id !== user.id) {
      return NextResponse.json({ error: "Only the studio owner can publish the website." }, { status: 403 });
    }

    const { data: current, error: settingsError } = await supabase
      .from("studio_settings")
      .select("homepage_sections")
      .eq("studio_id", studioId)
      .maybeSingle();
    if (settingsError) throw new Error(`Website settings could not be loaded: ${settingsError.message}`);
    if (!current) return NextResponse.json({ error: "Studio website settings were not found." }, { status: 404 });

    const sections = records(current.homepage_sections);
    const hero = {
      id: "hero",
      type: "hero",
      enabled: true,
      eyebrow: heroEyebrow,
      title: heroTitle,
      body: heroBody,
      ctaLabel: "Book a session",
      ...(pictureId ? { pictureId, focusX: percent(input.focusX), focusY: percent(input.focusY) } : {}),
    };
    const contact = {
      id: "contact",
      type: "contact",
      enabled: true,
      eyebrow: "A new story starts here",
      title: "Let's make something real.",
      body: tagline,
      ctaLabel: "Start a conversation",
    };
    const remaining = sections.filter((section) => section.type !== "hero" && section.type !== "contact");
    const homepageSections = [hero, ...remaining, contact];

    const { error: updateError } = await supabase
      .from("studio_settings")
      .update({
        brand_name: brandName,
        tagline: tagline || null,
        contact_email: contactEmail || null,
        accent_color: accentColor,
        background_color: backgroundColor,
        homepage_sections: homepageSections,
      })
      .eq("studio_id", studioId);
    if (updateError) throw new Error(`Website settings could not be saved: ${updateError.message}`);

    if (publish) {
      const { error: publishError } = await supabase
        .from("studios")
        .update({ status: "published" })
        .eq("id", studioId);
      if (publishError) throw new Error(`Website was saved, but could not be published: ${publishError.message}`);
    }

    return NextResponse.json({ saved: true, published: publish });
  } catch (error) {
    console.error("Studio website update failed:", error);
    return NextResponse.json({ error: "We couldn't save the website. Please try again." }, { status: 500 });
  }
}
