import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { UNTITLED } from "@/lib/picture";
import { createServerSupabase } from "@/lib/supabase/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type StudioSection = {
  id: string;
  type: string;
  enabled: boolean;
  eyebrow?: string;
  title?: string;
  /** The picture inside the camera, and where its subject is. */
  pictureId?: string;
  focus?: { x: number; y: number };
  body?: string;
  imagePath?: string;
  ctaLabel?: string;
};

export type StudioSite = {
  id: string;
  name: string;
  slug: string;
  isDraft: boolean;
  /** Today's date where the studio works, as YYYY-MM-DD. */
  today: string;
  settings: {
    brandName: string;
    tagline: string;
    contactEmail: string;
    logoUrl: string;
    accentColor: string;
    backgroundColor: string;
    textColor: string;
    headingFont: string;
    bodyFont: string;
    navigation: Array<{ label: string; href: string }>;
    homepageSections: StudioSection[];
    portfolioLayout: "masonry" | "grid" | "editorial";
    seoTitle: string;
    seoDescription: string;
  };
  categories: Array<{ id: string; name: string; slug: string }>;
  services: Array<{ id: string; title: string; description: string; imageUrl: string }>;
  packages: Array<{ id: string; title: string; description: string; priceCents: number | null; currency: string; duration: string; features: string[] }>;
  unavailableDays: string[];
  portfolio: Array<{ id: string; title: string; description: string; imageUrl: string; comparisonUrl: string; altText: string; category: string; featured: boolean; width: number; height: number }>;
  testimonials: Array<{ id: string; clientName: string; quote: string; attribution: string }>;
};

/** Used until a picture's real size is known. */
export const FALLBACK_SIZE = { width: 1500, height: 1000 };

export function todayIn(timeZone: string) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export type StudioResolution = { slug: string; basePath: string };

export function createPublicSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function publicAssetUrl(supabase: ReturnType<typeof createPublicSupabase>, path: string | null | undefined) {
  if (!path || !supabase) return "";
  return supabase.storage.from("studio-public-assets").getPublicUrl(path).data.publicUrl;
}

function parseStudioSections(value: unknown): StudioSection[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item): StudioSection[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const section = item as Record<string, unknown>;
    if (typeof section.id !== "string" || typeof section.type !== "string") return [];

    return [{
      id: section.id,
      type: section.type,
      enabled: section.enabled !== false,
      ...(typeof section.eyebrow === "string" ? { eyebrow: section.eyebrow } : {}),
      ...(typeof section.pictureId === "string" ? { pictureId: section.pictureId } : {}),
      ...(typeof section.focusX === "number" && typeof section.focusY === "number" ? { focus: { x: section.focusX, y: section.focusY } } : {}),
      ...(typeof section.title === "string" ? { title: section.title } : {}),
      ...(typeof section.body === "string" ? { body: section.body } : {}),
      ...(typeof section.imagePath === "string" ? { imagePath: section.imagePath } : {}),
      ...(typeof section.ctaLabel === "string" ? { ctaLabel: section.ctaLabel } : {}),
    }];
  });
}

function parseNavigation(value: unknown): Array<{ label: string; href: string }> {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item): Array<{ label: string; href: string }> => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const link = item as Record<string, unknown>;
    return typeof link.label === "string" && typeof link.href === "string"
      ? [{ label: link.label, href: link.href }]
      : [];
  });
}

function parseStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function relatedName(value: unknown): string {
  const relation = Array.isArray(value) ? value[0] : value;
  if (!relation || typeof relation !== "object" || !("name" in relation)) return "";
  return typeof relation.name === "string" ? relation.name : "";
}

export const getPublicStudioSite = cache(async (slug: string): Promise<StudioSite | null> => {
  const publicSupabase = createPublicSupabase();
  if (!publicSupabase) return null;

  const published = await publicSupabase
    .from("studios")
    .select("id, name, slug, timezone")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (published.error) throw new Error(`Studio lookup failed: ${published.error.message}`);

  // Unpublished sites are visible only to signed-in studio members, enforced by RLS.
  const isDraft = !published.data;
  const supabase = isDraft ? await createServerSupabase() : publicSupabase;
  let studio = published.data;
  if (isDraft) {
    const draft = await supabase.from("studios").select("id, name, slug, timezone").eq("slug", slug).maybeSingle();
    if (draft.error) throw new Error(`Studio preview lookup failed: ${draft.error.message}`);
    studio = draft.data;
  }
  if (!studio) return null;

  const [settingsResult, categoriesResult, servicesResult, packagesResult, portfolioResult, testimonialsResult] = await Promise.all([
    supabase.from("studio_settings").select("*").eq("studio_id", studio.id).maybeSingle(),
    supabase.from("portfolio_categories").select("id, name, slug").eq("studio_id", studio.id).order("sort_order"),
    supabase.from("services").select("id, title, description, image_path").eq("studio_id", studio.id).eq("status", "published").order("sort_order"),
    supabase.from("pricing_packages").select("id, title, description, price_cents, currency, duration_label, features").eq("studio_id", studio.id).eq("status", "published").order("sort_order"),
    supabase.from("portfolio_items").select("id, title, description, image_path, comparison_path, image_width, image_height, alt_text, featured, category_id, portfolio_categories!portfolio_items_category_studio_fkey(name)").eq("studio_id", studio.id).eq("status", "published").order("sort_order"),
    supabase.from("testimonials").select("id, client_name, quote, attribution").eq("studio_id", studio.id).eq("status", "published").order("sort_order"),
  ]);
  const failed = [settingsResult, categoriesResult, servicesResult, packagesResult, portfolioResult, testimonialsResult].find((result) => result.error);
  if (failed?.error) throw new Error(`Studio content could not be loaded: ${failed.error.message}`);
  if (!settingsResult.data) return null;

  const settings = settingsResult.data;
  return {
    id: studio.id,
    name: studio.name,
    slug: studio.slug,
    isDraft,
    today: todayIn(studio.timezone),
    settings: {
      brandName: settings.brand_name,
      tagline: settings.tagline ?? "",
      contactEmail: settings.contact_email ?? "",
      logoUrl: publicAssetUrl(supabase, settings.logo_path),
      accentColor: settings.accent_color,
      backgroundColor: settings.background_color,
      textColor: settings.text_color,
      headingFont: settings.heading_font,
      bodyFont: settings.body_font,
      navigation: parseNavigation(settings.navigation),
      homepageSections: parseStudioSections(settings.homepage_sections).map((section) => ({
        ...section,
        imagePath: publicAssetUrl(supabase, section.imagePath),
      })),
      portfolioLayout: settings.portfolio_layout,
      seoTitle: settings.seo_title ?? settings.brand_name,
      seoDescription: settings.seo_description ?? settings.tagline ?? "",
    },
    categories: categoriesResult.data ?? [],
    services: (servicesResult.data ?? []).map((service) => ({
      id: service.id,
      title: service.title,
      description: service.description ?? "",
      imageUrl: publicAssetUrl(supabase, service.image_path),
    })),
    packages: (packagesResult.data ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description ?? "",
      priceCents: item.price_cents,
      currency: item.currency,
      duration: item.duration_label ?? "",
      features: parseStringList(item.features),
    })),
    unavailableDays: await getUnavailableDays(supabase, studio.id),
    portfolio: (portfolioResult.data ?? []).map((item, index) => ({
      id: item.id,
      title: item.title === UNTITLED ? "" : item.title,
      description: item.description ?? "",
      imageUrl: publicAssetUrl(supabase, item.image_path),
      comparisonUrl: publicAssetUrl(supabase, item.comparison_path),
      altText: item.alt_text || (item.title === UNTITLED ? `Photograph ${index + 1}` : item.title),
      category: relatedName(item.portfolio_categories),
      featured: item.featured,
      width: item.image_width && item.image_height ? item.image_width : FALLBACK_SIZE.width,
      height: item.image_width && item.image_height ? item.image_height : FALLBACK_SIZE.height,
    })),
    testimonials: (testimonialsResult.data ?? []).map((testimonial) => ({
      id: testimonial.id,
      clientName: testimonial.client_name,
      quote: testimonial.quote,
      attribution: testimonial.attribution ?? "",
    })),
  };
});

/** Whether the visitor belongs to this studio's team, so the site can show them a way back to their workspace. */
export async function isSignedInMember(studioId: string) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data, error } = await supabase
    .from("studio_memberships")
    .select("role")
    .eq("studio_id", studioId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Team lookup failed: ${error.message}`);
  return Boolean(data);
}

/** Days visitors can't ask for: closed by the studio, or already confirmed for someone. */
export async function getUnavailableDays(supabase: Pick<SupabaseClient, "rpc">, studioId: string): Promise<string[]> {
  const { data, error } = await supabase.rpc("unavailable_days", { studio_id_input: studioId });
  // PGRST202: the database is older than supabase/updates/003, so no day can be closed yet.
  if (error && error.code !== "PGRST202") throw new Error(`Closed days could not be loaded: ${error.message}`);
  return Array.isArray(data) ? data : [];
}

export async function resolveStudioForRequest(): Promise<StudioResolution | null> {
  const incoming = await headers();
  const rawHost = incoming.get("x-forwarded-host") ?? incoming.get("host") ?? "";
  const host = rawHost.split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  const localHost = host === "localhost" || host === "127.0.0.1";
  const defaultSlug = process.env.NEXT_PUBLIC_DEFAULT_STUDIO_SLUG;

  if (localHost && defaultSlug) return { slug: defaultSlug, basePath: `/s/${defaultSlug}` };
  const supabase = createPublicSupabase();
  if (!supabase || !host || localHost) return null;

  const { data: domain, error } = await supabase
    .from("studio_domains")
    .select("studio_id")
    .eq("domain", host)
    .not("verified_at", "is", null)
    .maybeSingle();
  if (error) throw new Error(`Studio domain lookup failed: ${error.message}`);
  if (!domain) return null;
  const { data: studio, error: studioError } = await supabase
    .from("studios")
    .select("slug")
    .eq("id", domain.studio_id)
    .eq("status", "published")
    .maybeSingle();
  if (studioError) throw new Error(`Domain studio lookup failed: ${studioError.message}`);
  return studio ? { slug: studio.slug, basePath: "" } : null;
}
