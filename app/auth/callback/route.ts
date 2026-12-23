import { NextResponse, type NextRequest } from "next/server";
import { requestOrigin } from "@/lib/request-origin";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const requestedPath = request.nextUrl.searchParams.get("next");
  const nextPath = requestedPath === "/onboarding" || requestedPath?.startsWith("/dashboard")
    ? requestedPath
    : "/dashboard";

  if (code) {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("Email confirmation failed:", error.message);
      return NextResponse.redirect(new URL("/sign-in?error=confirmation", requestOrigin(request)));
    }
  }

  return NextResponse.redirect(new URL(nextPath, requestOrigin(request)));
}
