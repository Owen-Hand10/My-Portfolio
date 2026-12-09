import { createServerSupabase } from "@/lib/supabase/server";

export async function hasAdminAccess() {
  const supabase = await createServerSupabase();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return false;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Could not verify staff access: ${error.message}`);
  return profile?.role === "admin";
}
