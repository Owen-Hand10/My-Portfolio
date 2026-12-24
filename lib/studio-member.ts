import "server-only";

import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { parseLook, type SiteColors } from "@/lib/dashboard-look";
import { createServerSupabase } from "@/lib/supabase/server";

export type StudioRole = "owner" | "admin" | "photographer" | "editor";
type Supabase = Awaited<ReturnType<typeof createServerSupabase>>;

export const EDIT_SITE: StudioRole[] = ["owner", "admin", "editor"];
export const MANAGE_BOOKINGS: StudioRole[] = ["owner", "admin", "photographer"];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

export function text(value: unknown, limit: number) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export function refuse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/** An error whose message is safe to show to the person using the app. */
export class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Checks that the signed-in person has one of these roles in the studio. Database rules enforce the same limits again. */
export async function requireRole(studioId: unknown, roles: StudioRole[]): Promise<Supabase> {
  if (!isUuid(studioId)) throw new RequestError("Choose a studio first.", 400);
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new RequestError("Please sign in again.", 401);
  const { data, error } = await supabase
    .from("studio_memberships")
    .select("role")
    .eq("studio_id", studioId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Studio access check failed: ${error.message}`);
  if (!data || !roles.includes(data.role)) throw new RequestError("Your account can't change this studio.", 403);
  return supabase;
}

/** Finds which studio a row belongs to, then checks the person's role there. */
export async function requireRoleForRow(table: string, id: unknown, roles: StudioRole[]) {
  if (!isUuid(id)) throw new RequestError("That item could not be found.", 404);
  const { data, error } = await (await createServerSupabase()).from(table).select("studio_id").eq("id", id).maybeSingle();
  if (error) throw new Error(`Lookup in ${table} failed: ${error.message}`);
  if (!data) throw new RequestError("That item could not be found.", 404);
  return { id, studioId: data.studio_id as string, supabase: await requireRole(data.studio_id, roles) };
}

/** Reads the request body, runs the action, and turns failures into short messages. */
export async function answer(request: Request, action: (body: Record<string, unknown>) => Promise<unknown>) {
  try {
    let body: unknown = {};
    if (request.method !== "DELETE") {
      body = await request.json().catch(() => null);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new RequestError("That request could not be read.", 400);
    }
    return NextResponse.json(await action(body as Record<string, unknown>));
  } catch (error) {
    if (error instanceof RequestError) return refuse(error.message, error.status);
    console.error(`${request.method} ${new URL(request.url).pathname} failed:`, error);
    return refuse("That didn't save. Please try again.", 500);
  }
}

/** Saves a new order for rows of one studio: the first id comes first on the site. */
export async function saveOrder(supabase: Supabase, table: string, studioId: string, ids: unknown) {
  if (!Array.isArray(ids) || ids.length > 500 || !ids.every(isUuid)) throw new RequestError("That order could not be read.", 400);
  const results = await Promise.all(ids.map((id, index) => supabase.from(table).update({ sort_order: index }).eq("id", id).eq("studio_id", studioId)));
  const failed = results.find((result) => result.error);
  if (failed?.error) throw new Error(`Order of ${table} could not be saved: ${failed.error.message}`);
}

export async function nextPosition(supabase: Supabase, table: string, studioId: string) {
  const { data, error } = await supabase.from(table).select("sort_order").eq("studio_id", studioId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error(`Order of ${table} could not be read: ${error.message}`);
  return data ? data.sort_order + 1 : 0;
}

async function siteColors(supabase: Supabase, studioId: string): Promise<SiteColors | null> {
  const { data, error } = await supabase.from("studio_settings").select("accent_color, background_color, heading_font, body_font").eq("studio_id", studioId).maybeSingle();
  if (error) throw new Error(`Website colors could not be loaded: ${error.message}`);
  return data && { accent: data.accent_color, background: data.background_color, headingFont: data.heading_font, bodyFont: data.body_font };
}

/** For workspace pages: the studio in the address, or the person's first one. */
export async function getWorkspaceStudio(studioId: string | undefined, page = "") {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/sign-in");
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?next=/dashboard${page && `/${page}`}`);
  const { data: memberships, error } = await supabase
    .from("studio_memberships")
    .select("role, studios(id, name, slug, status, timezone)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Could not load your studio: ${error.message}`);
  const studios = memberships.flatMap(({ role, studios: related }) => {
    const studio = Array.isArray(related) ? related[0] : related;
    return studio ? [{ ...studio, role: role as StudioRole }] : [];
  });
  if (!studios.length) redirect("/onboarding");
  const studio = studioId ? studios.find((candidate) => candidate.id === studioId) : studios[0];
  if (!studio) redirect("/dashboard");
  const look = parseLook(user.user_metadata.dashboard_look);
  const site = look.mode === "site" || page === "look" ? await siteColors(supabase, studio.id) : null;
  return { supabase, studio, studios, look, site };
}
