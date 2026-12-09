import { createServerSupabase } from "@/lib/supabase/server";

export async function hasStudioAccess() {
  const supabase = await createServerSupabase();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return false;

  const { data, error } = await supabase
    .from("studio_memberships")
    .select("studio_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not verify studio access: ${error.message}`);
  return Boolean(data);
}
