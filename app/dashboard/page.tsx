import { redirect } from "next/navigation";
import { Dashboard } from "@/components/dashboard";

export default async function DashboardPage() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const { hasStudioAccess } = await import("@/lib/admin-auth");
    if (!(await hasStudioAccess())) redirect("/onboarding");
  }
  return <Dashboard />;
}
