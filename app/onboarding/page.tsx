import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/onboarding-form";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function OnboardingPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/sign-in");
  const supabase = await createServerSupabase();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw new Error(`Could not load your account: ${userError.message}`);
  if (!user) redirect("/sign-in?next=/onboarding");

  const { data: membership, error } = await supabase
    .from("studio_memberships")
    .select("studio_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not load your studio memberships: ${error.message}`);
  if (membership) redirect("/dashboard");

  return <OnboardingForm />;
}
