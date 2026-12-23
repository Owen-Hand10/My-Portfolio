import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

type ProvisionInput = { name?: unknown; slug?: unknown; timeZone?: unknown };

function isTimeZone(value: unknown): value is string {
  try {
    return typeof value === "string" && Boolean(new Intl.DateTimeFormat("en-US", { timeZone: value }));
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let input: ProvisionInput;
  try {
    input = await request.json() as ProvisionInput;
  } catch {
    return NextResponse.json({ error: "Send valid studio details." }, { status: 400 });
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase() : "";
  if (name.length < 2 || name.length > 100 || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(slug)) {
    return NextResponse.json({ error: "Enter a studio name and a valid studio URL." }, { status: 400 });
  }

  try {
    const supabase = await createServerSupabase();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError) throw new Error(`Could not verify account: ${userError.message}`);
    if (!user) return NextResponse.json({ error: "Sign in before creating a studio." }, { status: 401 });

    const { data: existingMembership, error: membershipError } = await supabase
      .from("studio_memberships")
      .select("studio_id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();
    if (membershipError) throw new Error(`Could not verify studio membership: ${membershipError.message}`);
    if (existingMembership) return NextResponse.json({ error: "Your account already belongs to a studio." }, { status: 409 });

    const { data: studioId, error } = await supabase.rpc("provision_studio_for_user", {
      studio_name_input: name,
      studio_slug_input: slug,
    });
    if (error) {
      if (error.code === "23505") return NextResponse.json({ error: "That studio URL is already taken." }, { status: 409 });
      throw new Error(`Studio provisioning failed: ${error.message}`);
    }
    if (isTimeZone(input.timeZone)) {
      const { error: timeZoneError } = await supabase.from("studios").update({ timezone: input.timeZone }).eq("id", studioId);
      if (timeZoneError) console.error("The new studio kept the default time zone:", timeZoneError.message);
    }
    return NextResponse.json({ studioId }, { status: 201 });
  } catch (error) {
    console.error("Studio provisioning failed:", error);
    return NextResponse.json({ error: "We couldn't create your studio. Please try again." }, { status: 500 });
  }
}
