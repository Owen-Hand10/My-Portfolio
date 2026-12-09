import { redirect } from "next/navigation";
import { WebsiteSettingsForm } from "@/components/website-settings-form";
import { createServerSupabase } from "@/lib/supabase/server";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonRecord : {};
}

export default async function WebsiteSettingsPage({ searchParams }: { searchParams: Promise<{ studioId?: string }> }) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/sign-in");
  const supabase = await createServerSupabase();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw new Error(`Could not load your account: ${userError.message}`);
  if (!user) redirect("/sign-in?next=/dashboard/website");

  const { data: memberships, error: membershipError } = await supabase
    .from("studio_memberships")
    .select("studio_id, role")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  if (membershipError) throw new Error(`Could not load your studio: ${membershipError.message}`);
  if (!memberships?.length) redirect("/onboarding");
  const { studioId } = await searchParams;
  const membership = studioId
    ? memberships.find((candidate) => candidate.studio_id === studioId)
    : memberships[0];
  if (!membership) redirect("/dashboard");

  const [{ data: studio, error: studioError }, { data: settings, error: settingsError }] = await Promise.all([
    supabase.from("studios").select("id, name, slug, status").eq("id", membership.studio_id).maybeSingle(),
    supabase.from("studio_settings").select("brand_name, tagline, contact_email, accent_color, background_color, homepage_sections").eq("studio_id", membership.studio_id).maybeSingle(),
  ]);
  if (studioError) throw new Error(`Could not load studio details: ${studioError.message}`);
  if (settingsError) throw new Error(`Could not load website settings: ${settingsError.message}`);
  if (!studio || !settings) throw new Error("Studio website settings are missing.");

  const sections = Array.isArray(settings.homepage_sections) ? settings.homepage_sections : [];
  const hero = asRecord(sections.find((section: unknown) => asRecord(section).type === "hero"));

  return <WebsiteSettingsForm
    studio={{ id: studio.id, name: studio.name, slug: studio.slug, status: studio.status }}
    settings={{
      brandName: settings.brand_name,
      tagline: settings.tagline ?? "",
      contactEmail: settings.contact_email ?? "",
      accentColor: settings.accent_color,
      backgroundColor: settings.background_color,
      heroEyebrow: typeof hero.eyebrow === "string" ? hero.eyebrow : "",
      heroTitle: typeof hero.title === "string" ? hero.title : "",
      heroBody: typeof hero.body === "string" ? hero.body : "",
    }}
    canPublish={membership.role === "owner"}
  />;
}
